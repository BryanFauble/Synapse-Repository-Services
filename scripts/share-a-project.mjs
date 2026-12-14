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
    slug: 'share-a-project',
    order: 110,
    title: 'Share a project with another user',
    summary: 'A data manager adds the contributor to a project\'s sharing settings in the web client with "Can edit", and the contributor, in their own browser, then finds the project shared with them and opens it.',
    proves: ['Sage-Bionetworks/Synapse-Repository-Services#5950'],
    role: 'dataManager',
  },
  async ({ page, step, user, users }) => {
    const contributor = users.contributor
    const project = await api('POST', '/repo/v1/entity', {
      token: user.accessToken,
      body: { concreteType: 'org.sagebionetworks.repo.model.Project', name: `Shared project ${Date.now()}` },
    })
    const tools = page.getByRole('button', { name: 'Project Tools' })
    const sharingSettings = page.getByRole('menuitem', { name: 'Project Sharing Settings' })
    const dialog = page.getByRole('dialog')

    await step(`The new project ${project.id}, signed in as @${user.userName}`, async () => {
      await page.goto(`${WEB}/Synapse:${project.id}`)
      await page.getByRole('heading', { name: project.name }).waitFor({ timeout: 120000 })
      await tools.waitFor()
    })
    await step('Project Tools lists Project Sharing Settings', async () => {
      await tools.click()
      await sharingSettings.waitFor()
    })
    await step(`Project Sharing Settings: only @${user.userName}, the Administrator, has access`, async () => {
      await sharingSettings.click()
      await dialog.getByRole('heading', { name: 'Project Sharing Settings' }).waitFor()
      await dialog.getByText(`@${user.userName}`).waitFor()
      if (await dialog.getByText(`@${contributor.userName}`).isVisible()) throw new Error('the contributor already has access')
    })
    await step(`Searching by user name finds @${contributor.userName}`, async () => {
      await dialog.getByPlaceholder('Username, name (first and last) or team name.').pressSequentially(contributor.userName, { delay: 60 })
      await page.getByRole('option', { name: `@${contributor.userName}` }).waitFor()
    })
    await step(`@${contributor.userName} added; the permission levels to choose from`, async () => {
      await page.getByRole('option', { name: `@${contributor.userName}` }).click()
      await dialog.getByRole('combobox').filter({ hasText: 'Can download' }).click()
      await page.getByRole('option', { name: 'Can edit', exact: true }).waitFor()
    })
    await step(`@${contributor.userName} set to "Can edit", ready to save`, async () => {
      await page.getByRole('option', { name: 'Can edit', exact: true }).click()
      await dialog.getByRole('combobox').filter({ hasText: /^Can edit$/ }).waitFor()
    })
    await step(`Saved, and the sharing settings reopened: @${contributor.userName} has "Can edit"`, async () => {
      await dialog.getByRole('button', { name: 'Save' }).click()
      await page.getByRole('alert').filter({ hasText: 'Permissions were successfully saved to Synapse' }).waitFor()
      await dialog.waitFor({ state: 'hidden' })
      await tools.click()
      await sharingSettings.click()
      await dialog.getByText(`@${contributor.userName}`).waitFor()
      await dialog.getByRole('combobox').filter({ hasText: /^Can edit$/ }).waitFor()
      const acl = await api('GET', `/repo/v1/entity/${project.id}/acl`, { token: user.accessToken })
      const granted = acl.resourceAccess.find(ra => String(ra.principalId) === String(contributor.userId))?.accessType ?? []
      if (!granted.includes('UPDATE')) throw new Error(`the project's ACL gives the contributor ${granted.join(', ') || 'nothing'}`)
    })

    const other = await browserAs(page, contributor)
    await step(`@${contributor.userName}'s own browser: Your Projects, "Shared directly with me", lists the project`, async () => {
      await other.goto(`${WEB}/Profile:v/projects`)
      await other.getByRole('button', { name: 'Shared directly with me' }).click({ timeout: 120000 })
      await other.getByRole('link', { name: project.name }).waitFor({ timeout: 60000 })
      await showScreen(page, other, contributor.userName)
    })
    await step(`@${contributor.userName} opens the project, and can edit its wiki`, async () => {
      await other.getByRole('link', { name: project.name }).click()
      await other.waitForURL(`**/Synapse:${project.id}**`)
      await other.getByRole('button', { name: 'Edit Wiki' }).waitFor({ timeout: 60000 })
      await showScreen(page, other, contributor.userName)
    })
    await other.context().close()
  },
)
