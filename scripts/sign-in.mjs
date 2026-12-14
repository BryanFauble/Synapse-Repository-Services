import { capture, WEB } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

const logIn = page => page.getByRole('link', { name: /^log ?in$/i }).or(page.getByRole('button', { name: /^log ?in$/i })).first()

await capture(
  {
    slug: 'sign-in',
    order: 30,
    title: 'Sign in to the web client through the sign-in app',
    summary: 'The synapse.org web client sends a signed-out user to SageAccountWeb, which signs a seeded user in with no two-factor enrollment and returns them to the web client, signed in.',
    proves: [
      'Sage-Bionetworks/Synapse-Repository-Services#5950',
      'Sage-Bionetworks/Synapse-Repository-Services#5961',
      'Sage-Bionetworks/synapse-web-monorepo#3599',
      'Sage-Bionetworks/SynapseWebClient#6125',
    ],
    role: null,
  },
  async ({ page, step, users }) => {
    const user = users.local
    const visited = []
    page.on('framenavigated', f => f === page.mainFrame() && visited.push(f.url()))
    await step('The web client, signed out', async () => {
      await page.goto(`${WEB}/`)
      await logIn(page).waitFor({ timeout: 120000 })
    })
    await step('"Log in" opens the sign-in app on port 3000', async () => {
      await logIn(page).click()
      await page.waitForURL(/127\.0\.0\.1:3000/, { timeout: 60000 })
      await page.getByRole('button', { name: /sign in with your email/i }).waitFor({ timeout: 60000 })
    })
    await step(`The seeded user ${user.userName} signs in with a password`, async () => {
      await page.getByRole('button', { name: /sign in with your email/i }).click()
      await page.getByLabel('Username or Email Address').fill(user.userName)
      await page.locator('input[type=password]').fill(user.password)
    })
    await step('Signed in, with no two-factor enrollment page', async () => {
      await page.locator('form button[type=submit]').click()
      await page.waitForLoadState('networkidle')
      if (visited.some(u => u.includes('2faRequired'))) throw new Error('the sign-in app asked for two-factor enrollment')
    })
    await step('Back on the web client, signed in', async () => {
      await page.goto(`${WEB}/`)
      await page.waitForTimeout(6000)
      if (await logIn(page).isVisible().catch(() => false)) throw new Error('the web client still shows "Log in"')
    })
  },
)
