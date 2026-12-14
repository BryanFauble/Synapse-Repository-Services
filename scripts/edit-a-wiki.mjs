import { capture, api, WEB } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

const MARKDOWN = `# Study overview

This project holds the **pilot cohort** data.

- Raw sequencing reads
- Processed count matrices
- Sample metadata

| Sample | Tissue | Reads |
|--------|--------|-------|
| S1 | Liver | 1,200,000 |
| S2 | Brain | 980,000 |
`

await capture(
  {
    slug: 'edit-a-wiki',
    order: 60,
    title: 'Write a project\'s wiki in markdown',
    summary: 'A contributor writes a project\'s wiki in markdown (a heading, bold text, a bulleted list and a table), saves it, and the page renders it.',
    proves: ['Sage-Bionetworks/Synapse-Repository-Services#5950', 'Sage-Bionetworks/Synapse-Repository-Services#5949'],
    role: 'contributor',
  },
  async ({ page, step, user }) => {
    const project = await api('POST', '/repo/v1/entity', {
      token: user.accessToken,
      body: { concreteType: 'org.sagebionetworks.repo.model.Project', name: `Capture wiki ${Date.now()}` },
    })
    const editor = page.locator('textarea:visible')
    await step('The new project\'s Wiki tab, with no content yet', async () => {
      await page.goto(`${WEB}/Synapse:${project.id}/wiki/`)
      await page.getByRole('heading', { name: project.name }).waitFor({ timeout: 120000 })
      await page.getByText('There is no content.').locator('visible=true').first().waitFor({ timeout: 60000 })
    })
    await step('"Edit Wiki" opens the editor; the markdown has a heading, bold text, a list and a table', async () => {
      await page.getByRole('button', { name: 'Edit Wiki' }).click()
      await editor.waitFor({ timeout: 30000 })
      await editor.fill(MARKDOWN)
    })
    await step('Saved and reloaded: the wiki renders the heading, bold text, list and table', async () => {
      await page.getByRole('button', { name: 'Save' }).click()
      await editor.waitFor({ state: 'hidden', timeout: 60000 })
      await page.reload()
      await page.getByRole('heading', { name: 'Study overview' }).waitFor({ timeout: 120000 })
      await page.locator('strong', { hasText: 'pilot cohort' }).waitFor()
      await page.getByRole('listitem').filter({ hasText: 'Processed count matrices' }).waitFor()
      await page.getByRole('table').getByRole('cell', { name: 'Liver' }).waitFor()
    })
  },
)
