import { capture, api, WEB } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

// A second browser signed in as another user; the recorded page stays the capture's own user
async function browserAs(page, other) {
  const ctx = await page.context().browser().newContext({ viewport: { width: 1400, height: 900 } })
  await ctx.addCookies([{ name: 'org.sagebionetworks.security.user.login.token', value: other.accessToken, domain: '127.0.0.1', path: '/' }])
  return ctx.newPage()
}

// Shows the second browser's screen in the recorded page, under a banner naming whose browser it is
async function showScreen(page, other, userName) {
  const allowCookies = other.getByRole('button', { name: /^allow all$/i })
  if (await allowCookies.isVisible().catch(() => false)) await allowCookies.click()
  await other.waitForLoadState('networkidle').catch(() => {})
  await other.waitForTimeout(1500)
  const png = (await other.screenshot()).toString('base64')
  await page.setContent(`<body style="margin:0;background:#1b2a3a">
    <div style="font:600 15px sans-serif;color:#fff;padding:9px 16px">Second browser, signed in as @${userName}: ${other.url()}</div>
    <img style="display:block;height:calc(100vh - 36px);margin:0 auto" src="data:image/png;base64,${png}"></body>`)
}

await capture(
  {
    slug: 'create-a-team',
    order: 120,
    title: 'Create a team and invite a member',
    summary: 'A data manager creates a team in the web client and invites the contributor by user name; the contributor, in their own browser, sees the invitation, joins, and shows up in the team\'s member list.',
    proves: ['Sage-Bionetworks/Synapse-Repository-Services#5950'],
    role: 'dataManager',
  },
  async ({ page, step, user, users }) => {
    const contributor = users.contributor
    const teamName = `Capture team ${Date.now()}`
    const message = 'Welcome to the team!'
    const createTeam = page.getByRole('button', { name: 'Create a New Team' })
    const modal = page.locator('.modal:visible')
    let teamId

    await step(`Your Teams, signed in as @${user.userName}`, async () => {
      await page.goto(`${WEB}/Profile:v/teams`)
      await createTeam.waitFor({ timeout: 120000 })
    })
    await step(`Create a New Team, named "${teamName}"`, async () => {
      await createTeam.click()
      await modal.getByRole('heading', { name: 'Create a New Team' }).waitFor()
      await modal.locator('input.form-control').fill(teamName)
    })
    await step(`The new team's page, with @${user.userName} as its manager`, async () => {
      await modal.getByRole('button', { name: 'OK' }).click()
      await page.waitForURL(/\/Team:\d+/, { timeout: 60000 })
      teamId = page.url().match(/Team:(\d+)/)[1]
      await page.getByRole('heading', { name: teamName }).first().waitFor()
      await page.getByText('Team Created').waitFor()
      await page.getByRole('heading', { name: 'Managers' }).waitFor()
    })
    await step('Team Actions offers Invite User', async () => {
      await page.getByRole('button', { name: 'Team Actions' }).click()
      await page.getByRole('link', { name: 'Invite User' }).waitFor()
    })
    await step(`Invite User: @${contributor.userName}, found by user name, with a message`, async () => {
      await page.getByRole('link', { name: 'Invite User' }).click()
      await modal.locator('input[name=synapse-user-search]').pressSequentially(contributor.userName, { delay: 60 })
      await page.getByRole('menuitem', { name: `@${contributor.userName}` }).click()
      await modal.getByText(`@${contributor.userName}`).waitFor()
      await modal.locator('textarea').fill(message)
    })
    await step(`Sent: the team page lists the pending invitation to @${contributor.userName}`, async () => {
      await modal.getByRole('button', { name: 'Send Invitation(s)' }).click()
      await page.getByRole('alert').filter({ hasText: 'Invitation(s) Sent' }).waitFor()
      await page.getByRole('heading', { name: 'Pending Invitations' }).waitFor()
      await page.getByRole('button', { name: 'Cancel Invitation' }).waitFor()
      const open = await api('GET', `/repo/v1/team/${teamId}/openInvitation?limit=10&offset=0`, { token: user.accessToken })
      if (!open.results.some(i => String(i.inviteeId) === String(contributor.userId))) throw new Error('the team has no open invitation for the contributor')
    })

    const other = await browserAs(page, contributor)
    // The innermost element holding both this team's link and a Join button is this invitation's row
    const join = other
      .locator('div')
      .filter({ has: other.getByRole('link', { name: teamName }) })
      .filter({ has: other.getByRole('button', { name: 'Join' }) })
      .last()
      .getByRole('button', { name: 'Join' })
    await step(`@${contributor.userName}'s own browser: the invitation waits under Pending Team Invitations`, async () => {
      await other.goto(`${WEB}/Profile:v/teams`)
      await join.waitFor({ timeout: 120000 })
      await other.getByText(message).first().waitFor()
      await showScreen(page, other, contributor.userName)
    })
    await step(`@${contributor.userName} clicks Join: the team is now one of their teams`, async () => {
      await join.click()
      await join.waitFor({ state: 'detached', timeout: 60000 })
      await other.getByRole('link', { name: teamName }).waitFor()
      await showScreen(page, other, contributor.userName)
    })
    await other.context().close()

    await step(`Back as @${user.userName}: the team page lists @${contributor.userName} under Members`, async () => {
      await page.goto(`${WEB}/Team:${teamId}`)
      await page.getByText('2 team members').waitFor({ timeout: 120000 })
      const member = page.getByText(`${contributor.userName}@synapse.org`)
      await member.waitFor()
      await member.scrollIntoViewIfNeeded()
      const status = await api('GET', `/repo/v1/team/${teamId}/member/${contributor.userId}/membershipStatus`, { token: user.accessToken })
      if (!status.isMember) throw new Error('the contributor is not a member of the team')
    })
  },
)
