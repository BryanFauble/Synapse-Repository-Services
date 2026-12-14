import { capture, WEB } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

await capture(
  {
    slug: 'create-project',
    order: 50,
    title: 'Create a project in the web client',
    summary: 'A user creates a project from the Projects dashboard and lands on the new project\'s page.',
    proves: ['Sage-Bionetworks/Synapse-Repository-Services#5950'],
    role: 'local',
  },
  async ({ page, step }) => {
    const name = `Capture project ${Date.now()}`
    const create = page.getByRole('button', { name: 'Create a New Project' })
    await step('The Projects dashboard', async () => {
      await page.goto(`${WEB}/Profile:v/projects`)
      await page.getByRole('heading', { name: 'Your Projects' }).waitFor({ timeout: 120000 })
      await create.waitFor({ timeout: 120000 })
    })
    await step(`"Create a New Project" opens the dialog, named "${name}"`, async () => {
      await create.click()
      await page.getByRole('dialog').getByRole('heading', { name: 'Create a new Project' }).waitFor({ timeout: 30000 })
      await page.locator('#projectInput').fill(name)
    })
    await step('Saved: the new project\'s page, showing its name', async () => {
      await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
      await page.waitForURL(/\/Synapse:syn\d+/, { timeout: 60000 })
      await page.getByRole('heading', { name }).waitFor({ timeout: 60000 })
      await page.getByRole('link', { name: 'Wiki' }).first().waitFor({ timeout: 60000 })
    }, { settleMs: 500 })
  },
)
