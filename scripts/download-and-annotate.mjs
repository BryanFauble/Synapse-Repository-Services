import crypto from 'node:crypto'
import fs from 'node:fs'
import { capture, api, WEB } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

// A per-run row: the stack reuses a finished upload of identical bytes instead of storing them again
const CSV = `gene,count\nTP53,12\nBRCA1,7\nrecorded,${Date.now()}\n`
const md5 = crypto.createHash('md5').update(CSV).digest('hex')
const ANNOTATIONS = [['assay', 'rnaSeq'], ['tissue', 'cortex']]

// Stores a file entity through the REST API's multipart upload, which puts its bytes in LocalStack S3
async function createFile(token, parentId, name, content) {
  const { uploadId } = await api('POST', '/file/v1/file/multipart', {
    token,
    body: {
      concreteType: 'org.sagebionetworks.repo.model.file.MultipartUploadRequest',
      fileName: name,
      contentType: 'text/csv',
      contentMD5Hex: md5,
      fileSizeBytes: Buffer.byteLength(content),
      partSizeBytes: 5 * 1024 * 1024,
    },
  })
  const { partPresignedUrls: [part] } = await api('POST', `/file/v1/file/multipart/${uploadId}/presigned/url/batch`, {
    token,
    body: { uploadId, partNumbers: [1] },
  })
  const put = await fetch(part.uploadPresignedUrl, { method: 'PUT', headers: part.signedHeaders, body: content })
  if (!put.ok) throw new Error(`the part upload to S3 answered ${put.status}`)
  await api('PUT', `/file/v1/file/multipart/${uploadId}/add/1?partMD5Hex=${md5}`, { token })
  const { resultFileHandleId } = await api('PUT', `/file/v1/file/multipart/${uploadId}/complete`, { token })
  return api('POST', '/repo/v1/entity', {
    token,
    body: { concreteType: 'org.sagebionetworks.repo.model.FileEntity', name, parentId, dataFileHandleId: resultFileHandleId },
  })
}

await capture(
  {
    slug: 'download-and-annotate',
    order: 80,
    title: 'Annotate a file and download it',
    summary: 'A contributor adds annotations to a file in the web client and downloads it; the browser fetches the bytes from LocalStack S3 and they match the file page\'s MD5.',
    proves: ['Sage-Bionetworks/Synapse-Repository-Services#5950', 'Sage-Bionetworks/SynapseWebClient#6125'],
    role: 'contributor',
  },
  async ({ page, step, user }) => {
    const project = await api('POST', '/repo/v1/entity', {
      token: user.accessToken,
      body: { concreteType: 'org.sagebionetworks.repo.model.Project', name: `Annotate capture ${Date.now()}` },
    })
    const file = await createFile(user.accessToken, project.id, 'genes.csv', CSV)
    const dialog = page.getByRole('dialog')

    await step(`The file's page: genes.csv, ${CSV.length} Bytes, MD5 ${md5}`, async () => {
      await page.goto(`${WEB}/Synapse:${file.id}`)
      await page.getByRole('heading', { name: 'genes.csv' }).waitFor({ timeout: 120000 })
      await page.locator('dd').getByText(md5, { exact: true }).waitFor({ timeout: 60000 })
    })
    await step('"Annotations": the file has none yet', async () => {
      await page.getByRole('button', { name: 'Annotations' }).click()
      await page.getByText('This File has no annotations.').waitFor({ timeout: 60000 })
    })
    await step(`"Edit": the annotations ${ANNOTATIONS.map(([k, v]) => `${k} = ${v}`).join(' and ')} entered`, async () => {
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await page.getByText('Edit Annotations for genes.csv').waitFor({ timeout: 60000 })
      for (const [i, [key, value]] of ANNOTATIONS.entries()) {
        if (i > 0) await page.getByRole('button', { name: 'Add Custom Field' }).click()
        await page.getByLabel('Key').nth(i).fill(key)
        await page.getByLabel('Key').nth(i).press('Tab')
        await page.getByPlaceholder('New Value').nth(i).fill(value)
      }
    })
    await step('Saved: the Annotations dialog lists them', async () => {
      await page.getByRole('button', { name: 'Save Annotations' }).click()
      await page.getByText('Edit Annotations for genes.csv').waitFor({ state: 'hidden', timeout: 60000 })
      const { annotations } = await api('GET', `/repo/v1/entity/${file.id}/annotations2`, { token: user.accessToken })
      for (const [key, value] of ANNOTATIONS) {
        if (annotations[key]?.value?.[0] !== value) throw new Error(`the entity's annotation ${key} is ${JSON.stringify(annotations[key])}`)
      }
      if (!(await dialog.getByText('Annotations for genes.csv').isVisible().catch(() => false))) {
        await page.getByRole('button', { name: 'Annotations' }).click()
      }
      for (const [key, value] of ANNOTATIONS) {
        await dialog.getByText(key, { exact: true }).waitFor({ timeout: 60000 })
        await dialog.getByText(value, { exact: true }).waitFor()
      }
    })
    await step('"Download Options" offers "Download File"', async () => {
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      await page.getByRole('button', { name: 'Download Options' }).click()
      await page.getByRole('menuitem', { name: 'Download File' }).waitFor()
    })
    const downloading = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: 'Download File' }).click()
    const download = await downloading
    const bytes = fs.readFileSync(await download.path())
    const got = crypto.createHash('md5').update(bytes).digest('hex')
    if (got !== md5) throw new Error(`the downloaded file's MD5 is ${got}, not ${md5}`)
    // The presigned URL's query holds its signature, so only its origin and path are shown
    const source = new URL(download.url())
    if (source.port !== '4566') throw new Error(`the download came from ${source.origin}, not LocalStack S3`)
    const rows = [
      ['File', download.suggestedFilename()],
      ['Fetched from', `${source.origin}${source.pathname}`],
      ['Size', `${bytes.length} bytes`],
      ['MD5', `${got} (the file page shows ${md5})`],
    ]
    await step('The downloaded file came from LocalStack S3 and has the same bytes and MD5', () =>
      page.setContent(`<body style="font:16px sans-serif;padding:32px"><h2>Downloaded through the web client</h2>
        <table cellpadding="8" border="1" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><th align="left">${k}</th><td><code>${v}</code></td></tr>`).join('')}</table>
        <h3>Contents</h3><pre style="background:#f4f4f4;padding:16px">${bytes.toString('utf8')}</pre></body>`),
    )
  },
)
