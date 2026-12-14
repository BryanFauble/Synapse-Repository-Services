import { execFileSync } from 'node:child_process'
import { capture, WEB, SYNAPSE_DIR } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

// synapseclient uploads three annotated files to a folder in a new project, and prints their IDs
const SETUP = `
import json, os, tempfile, time
import synapseclient
syn = synapseclient.Synapse(configPath="local/.state/synapseConfig", silent=True)
syn.login(authToken=os.environ["SYNAPSE_AUTH_TOKEN"], silent=True)
project = syn.store(synapseclient.Project(f"File view capture {int(time.time() * 1000)}"))
folder = syn.store(synapseclient.Folder("measurements", parent=project))
work = tempfile.mkdtemp()
for name, annotations in [
    ("liver.csv", {"tissue": "liver", "assay": "rnaSeq", "replicate": 1}),
    ("heart.csv", {"tissue": "heart", "assay": "rnaSeq", "replicate": 2}),
    ("brain.csv", {"tissue": "brain", "assay": "proteomics", "replicate": 1}),
]:
    with open(f"{work}/{name}", "w") as f:
        f.write("gene,value\\nAPOE,1.5\\n")
    syn.store(synapseclient.File(f"{work}/{name}", parent=folder, annotations=annotations))
print(json.dumps({"project": project.id, "folder": folder.id}))
`
const FILES = ['liver.csv', 'heart.csv', 'brain.csv']

await capture(
  {
    slug: 'create-a-file-view',
    order: 100,
    title: 'Create a file view over a folder',
    summary: 'A data manager creates a File View scoped to a folder of three annotated files in the web client, which fills in the default view columns and adds the files\' annotations as columns, and the stack\'s workers build it so it lists every file with its annotations.',
    proves: ['Sage-Bionetworks/Synapse-Repository-Services#5949', 'Sage-Bionetworks/Synapse-Repository-Services#5950'],
    role: 'dataManager',
  },
  async ({ page, step, user }) => {
    const { project, folder } = JSON.parse(
      execFileSync('python3', ['-c', SETUP], { cwd: SYNAPSE_DIR, encoding: 'utf8', env: { ...process.env, SYNAPSE_AUTH_TOKEN: user.accessToken } }),
    )
    const dialog = page.getByRole('dialog')
    const finder = page.getByRole('dialog', { name: 'Select Containers' })
    let view

    await step('The folder "measurements": three files uploaded with synapseclient', async () => {
      await page.goto(`${WEB}/Synapse:${folder}`)
      for (const file of FILES) await page.getByRole('link', { name: file }).first().waitFor({ timeout: 120000 })
      await page.getByRole('button', { name: /^allow all$/i }).click({ timeout: 15000 }).catch(() => {})
    })
    await step('Table/View, View, Files: the folder found by its Synapse ID to scope the view', async () => {
      await page.goto(`${WEB}/Synapse:${project}/tables/`)
      await page.getByRole('button', { name: 'Table/View' }).click()
      await page.getByRole('menuitem', { name: 'View' }).click()
      await page.getByRole('menuitem', { name: 'Files, Folders, and Other Objects' }).click()
      await page.getByRole('button', { name: 'Add Containers' }).click()
      const search = finder.getByPlaceholder('Search by name, wiki content, or SynID')
      await search.fill(folder)
      await search.press('Enter')
      await finder.getByRole('checkbox', { name: `Select ${folder}` }).check()
    })
    await step('Define View Scope: the folder is the scope, files included', async () => {
      await finder.getByRole('button', { name: 'Add Containers' }).click()
      await dialog.getByText(folder, { exact: true }).waitFor()
      if (!(await dialog.getByRole('checkbox', { name: 'Files' }).isChecked())) throw new Error('Files is not included')
    })
    await step('Add Columns to View: the web client fills in the default view columns', async () => {
      await dialog.getByRole('button', { name: 'Next' }).click()
      for (const column of ['id', 'name', 'createdOn', 'modifiedBy']) await dialog.getByText(column, { exact: true }).first().waitFor()
    })
    await step('Add All Annotations: assay, replicate and tissue, read from the files, become columns', async () => {
      await dialog.getByRole('button', { name: 'Add All Annotations' }).click()
      await page.getByText('3 columns added to schema').waitFor()
      const added = await dialog.getByRole('textbox', { name: 'Name' }).evaluateAll(inputs => inputs.map(i => i.value))
      if (added.join() !== 'assay,replicate,tissue') throw new Error(`annotation columns are ${added.join()}`)
      await dialog.getByRole('button', { name: 'Add All Annotations' }).scrollIntoViewIfNeeded()
    })
    await step('Created "Measurements view": it lists the three files with the default columns', async () => {
      await dialog.getByRole('button', { name: 'Next' }).click()
      await dialog.getByLabel('Name').fill('Measurements view')
      await dialog.getByRole('button', { name: 'Finish' }).click()
      await page.getByText('3 total rows').waitFor({ timeout: 120000 })
      for (const file of FILES) await page.getByRole('row').filter({ hasText: file }).waitFor()
      view = page.url().match(/Synapse:(syn\d+)/)[1]
    })
    await step('A query on the view: each file with its tissue, assay and replicate annotations', async () => {
      await page.getByRole('button', { name: 'Show / Hide the Advanced Query Editor' }).click()
      const query = page.locator('input[placeholder="Enter Query"]')
      await query.fill(`SELECT name, tissue, assay, replicate, dataFileSizeBytes FROM ${view} ORDER BY name`)
      await query.press('Enter')
      await query.hover()
      await page.getByRole('columnheader', { name: 'tissue' }).waitFor({ timeout: 60000 })
      const rows = (await page.getByRole('row').allInnerTexts()).slice(1).map(r => r.trim().split(/\s+/).slice(0, 4).join(' '))
      if (rows.join() !== 'brain.csv brain proteomics 1,heart.csv heart rnaSeq 2,liver.csv liver rnaSeq 1') throw new Error(`the view answered ${rows.join('; ')}`)
    })
  },
)
