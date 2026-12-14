import { capture, api, WEB } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

const COLUMNS = [
  ['species', 'String', 'Values'],
  ['sightings', 'Integer'],
  ['observed', 'Date'],
]
const ROWS = [
  ['heron', '4', '05/01/2026 08:00:00'],
  ['kingfisher', '2', '05/02/2026 09:30:00'],
  ['heron', '7', '05/03/2026 07:15:00'],
  ['egret', '3', '05/04/2026 06:45:00'],
]

await capture(
  {
    slug: 'create-a-table',
    order: 90,
    title: 'Create a table, add rows and query it',
    summary: 'A data manager creates a table with string, integer and date columns in the web client, adds four rows, and the stack\'s workers build it so a facet filter and a SQL query return the matching rows.',
    proves: ['Sage-Bionetworks/Synapse-Repository-Services#5949', 'Sage-Bionetworks/Synapse-Repository-Services#5950'],
    role: 'dataManager',
  },
  async ({ page, step, user }) => {
    const project = await api('POST', '/repo/v1/entity', {
      token: user.accessToken,
      body: { concreteType: 'org.sagebionetworks.repo.model.Project', name: `Table capture ${Date.now()}` },
    })
    const dialog = page.getByRole('dialog')
    const totalRows = n => page.getByText(`${n} total rows`)
    let table

    await step('The new project\'s Tables tab, with no tables yet', async () => {
      await page.goto(`${WEB}/Synapse:${project.id}/tables/`)
      await page.getByText('There are no Tables associated with this project').waitFor({ timeout: 120000 })
      await page.getByRole('button', { name: /^allow all$/i }).click({ timeout: 15000 }).catch(() => {})
    })
    await step('Table/View, Table: a faceted string column, an integer column and a date column', async () => {
      await page.getByRole('button', { name: 'Table/View' }).click()
      await page.getByRole('menuitem', { name: 'Table' }).click()
      for (const [i, [name, type, facet]] of COLUMNS.entries()) {
        await dialog.getByRole('button', { name: 'Add Column' }).click()
        await dialog.getByRole('textbox', { name: 'Name' }).nth(i).fill(name)
        await dialog.getByRole('combobox', { name: 'Column Type' }).nth(i).click()
        await page.getByRole('option', { name: type, exact: true }).click()
        if (facet) {
          await dialog.getByRole('combobox', { name: 'Facet Type' }).nth(i).click()
          await page.getByRole('option', { name: facet, exact: true }).click()
        }
      }
    })
    await step('Created "Bird sightings": the table page, with no rows yet', async () => {
      await dialog.getByRole('button', { name: 'Next' }).click()
      await dialog.getByLabel('Name').fill('Bird sightings')
      await dialog.getByRole('button', { name: 'Finish' }).click()
      await page.getByText('This table is currently empty').waitFor({ timeout: 120000 })
      await page.getByText('Bird sightings').first().waitFor()
      table = page.url().match(/Synapse:(syn\d+)/)[1]
    })
    const editor = page.locator('#editRowsModal.in')
    await step('Edit Table opens Edit Rows, where four rows are entered', async () => {
      await page.getByRole('button', { name: 'Edit Table' }).click()
      for (const [i, row] of ROWS.entries()) {
        await editor.getByRole('button', { name: 'Add Row' }).click()
        const cells = editor.locator('tbody tr').nth(i).locator('input[type=text]')
        for (const [j, value] of row.entries()) {
          // typed key by key: the date cell's picker overwrites a value set in one go
          await cells.nth(j).click()
          await page.keyboard.press('Control+a')
          await page.keyboard.type(value)
        }
        await editor.locator('.modal-title').click()
      }
      for (const [i, row] of ROWS.entries()) {
        const cells = editor.locator('tbody tr').nth(i).locator('input[type=text]')
        for (const [j, value] of row.entries()) {
          if ((await cells.nth(j).inputValue()) !== value) throw new Error(`row ${i + 1} column ${j + 1} holds "${await cells.nth(j).inputValue()}", not "${value}"`)
        }
      }
    })
    await step('Saved: the table\'s query results list the four rows', async () => {
      await editor.getByRole('button', { name: 'Save' }).click()
      await totalRows(4).waitFor({ timeout: 120000 })
      await page.getByRole('row').filter({ hasText: 'kingfisher' }).waitFor()
    })
    await step('The species facet set to heron: the two heron rows', async () => {
      await page.getByRole('checkbox', { name: /heron/ }).click()
      await totalRows(2).waitFor({ timeout: 60000 })
      if (await page.getByRole('row').filter({ hasText: /kingfisher|egret/ }).count()) throw new Error('the heron facet still shows other species')
    })
    await step('A SQL query in the query box: rows with 3 or more sightings, most first', async () => {
      await page.getByText('Clear all filters').click()
      await totalRows(4).waitFor({ timeout: 60000 })
      await page.getByRole('button', { name: 'Show / Hide the Advanced Query Editor' }).click()
      const query = page.locator('input[placeholder="Enter Query"]')
      await query.fill(`SELECT * FROM ${table} WHERE "sightings" >= 3 ORDER BY "sightings" DESC`)
      await query.press('Enter')
      await query.hover()
      await totalRows(3).waitFor({ timeout: 60000 })
      const first = await page.getByRole('row').nth(1).innerText()
      if (!/heron\s+7/.test(first)) throw new Error(`the first row is "${first.replace(/\s+/g, ' ')}", not heron 7`)
    })
  },
)
