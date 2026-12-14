import crypto from 'node:crypto'
import fs from 'node:fs'
import { capture, api, WEB } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

// A per-run row: the stack reuses a finished upload of identical bytes instead of storing them again
const CSV = `sample,value\nA,1.5\nB,2.25\nrecorded,${Date.now()}\n`
const md5 = crypto.createHash('md5').update(CSV).digest('hex')

await capture(
  {
    slug: 'upload-a-file',
    order: 70,
    title: 'Upload a file to a folder in the web client',
    summary: 'A contributor creates a folder in the web client and uploads a CSV through its upload dialog; the browser sends it straight to LocalStack S3, where boto3 finds the object with the MD5 the file page shows.',
    proves: ['Sage-Bionetworks/Synapse-Repository-Services#5950', 'Sage-Bionetworks/SynapseWebClient#6125'],
    role: 'contributor',
  },
  async ({ page, step, terminal, user }) => {
    const project = await api('POST', '/repo/v1/entity', {
      token: user.accessToken,
      body: { concreteType: 'org.sagebionetworks.repo.model.Project', name: `Upload capture ${Date.now()}` },
    })
    const work = fs.mkdtempSync('/tmp/upload-a-file-')
    fs.writeFileSync(`${work}/measurements.csv`, CSV)
    const s3Puts = []
    page.on('request', r => r.method() === 'PUT' && r.url().includes(':4566/') && s3Puts.push(new URL(r.url()).host))

    await step(`The new project ${project.id}, its Files tab empty`, async () => {
      await page.goto(`${WEB}/Synapse:${project.id}/files/`)
      await page.getByText('There is currently no content here.').waitFor({ timeout: 120000 })
      await page.getByRole('button', { name: 'New Folder' }).waitFor()
    })
    await step('"New Folder" opens a dialog; the folder is named "Raw data"', async () => {
      await page.getByRole('button', { name: 'New Folder' }).click()
      await page.getByPlaceholder('Enter a folder name...').fill('Raw data')
    })
    await step('Saved: the Files tab lists the folder "Raw data"', async () => {
      await page.getByRole('button', { name: 'Save', exact: true }).click()
      await page.getByRole('link', { name: 'Raw data' }).first().waitFor({ timeout: 60000 })
    })
    await step('Inside the folder, "Upload/Link File" opens the upload dialog', async () => {
      await page.getByRole('link', { name: 'Raw data' }).first().click()
      await page.getByRole('heading', { name: 'Raw data' }).waitFor({ timeout: 60000 })
      await page.getByRole('button', { name: 'Upload/Link File' }).click()
      await page.getByText('Click to upload').waitFor()
    })
    await step('measurements.csv chosen and uploaded from the browser to LocalStack S3', async () => {
      await page.getByText('Click to upload').click()
      const chooser = page.waitForEvent('filechooser')
      await page.getByRole('menuitem', { name: 'Files' }).click()
      await (await chooser).setFiles(`${work}/measurements.csv`)
      await page.getByText('Uploaded 1 Item').waitFor({ timeout: 60000 })
      if (!s3Puts.length) throw new Error('the browser sent no PUT to LocalStack S3 (:4566)')
    })
    await step('"Finish": the folder lists measurements.csv', async () => {
      await page.getByRole('button', { name: 'Finish' }).click()
      await page.getByRole('link', { name: 'measurements.csv' }).first().waitFor({ timeout: 60000 })
    })
    await step(`The file's page: measurements.csv, ${CSV.length} Bytes, MD5 ${md5}`, async () => {
      await page.getByRole('link', { name: 'measurements.csv' }).first().click()
      await page.getByRole('heading', { name: 'measurements.csv' }).waitFor({ timeout: 60000 })
      await page.locator('dd').getByText(`${CSV.length} Bytes`, { exact: true }).waitFor({ timeout: 60000 })
      await page.locator('dd').getByText(md5, { exact: true }).waitFor()
    })
    const entityId = page.url().match(/Synapse:(syn\d+)/)[1]
    await terminal(
      'boto3 reads the object from LocalStack S3: same bytes, same MD5',
      `python3 ${import.meta.dirname}/upload-a-file.py ${entityId}`,
      { expect: new RegExp(`MD5 ${md5}[\\s\\S]*MD5 matches the file handle`) },
    )
  },
)
