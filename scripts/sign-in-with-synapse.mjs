import { capture, api, API } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

const REDIRECT = 'https://app.example.org/callback'

await capture(
  {
    slug: 'sign-in-with-synapse',
    order: 40,
    title: '"Sign in with Synapse": the OAuth consent page and the token exchange',
    summary: 'A third-party app sends a signed-in user to the stack\'s OAuth authorization endpoint, the local consent page; the user allows it, the app gets a code and exchanges it for tokens whose issuer is the stack.',
    proves: ['Sage-Bionetworks/Synapse-Repository-Services#5961', 'Sage-Bionetworks/synapse-web-monorepo#3599'],
    role: 'contributor',
  },
  async ({ page, context, step, users }) => {
    const owner = users.dataManager.accessToken
    const client = await api('POST', '/auth/v1/oauth2/client', {
      token: owner,
      body: { client_name: `Example app ${Date.now()}`, redirect_uris: [REDIRECT] },
    })
    await api('PUT', `/repo/v1/admin/oauth2/client/${client.client_id}/verified?status=true&etag=${client.etag}`, {
      token: users.admin.accessToken,
    })
    const { client_secret } = await api('POST', `/auth/v1/oauth2/client/secret/${client.client_id}`, { token: owner })
    const discovery = await api('GET', '/auth/v1/.well-known/openid-configuration')

    let redirected
    await context.route(`${REDIRECT}**`, async route => {
      redirected = new URL(route.request().url())
      await route.fulfill({ status: 200, contentType: 'text/html', body: '<h1 style="font-family:sans-serif">app.example.org received the authorization code</h1>' })
    })
    const authorize = new URL(discovery.authorization_endpoint)
    for (const [k, v] of Object.entries({ client_id: client.client_id, redirect_uri: REDIRECT, response_type: 'code', scope: 'openid view', state: 's1', nonce: 'n1' })) {
      authorize.searchParams.set(k, v)
    }
    await step(`The consent page at ${authorize.origin}, the stack's authorization endpoint`, async () => {
      await page.goto(authorize.toString())
      await page.getByRole('button', { name: 'Allow' }).waitFor({ timeout: 60000 })
    })
    await step('Allowed: the app receives an authorization code', async () => {
      await page.getByRole('button', { name: 'Allow' }).click()
      await page.waitForURL(`${REDIRECT}**`, { timeout: 60000 })
    })
    const basic = Buffer.from(`${client.client_id}:${client_secret}`).toString('base64')
    const r = await fetch(`${API}/auth/v1/oauth2/token`, {
      method: 'POST',
      headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'authorization_code', code: redirected.searchParams.get('code'), redirect_uri: REDIRECT }),
    })
    if (!r.ok) throw new Error(`token exchange answered ${r.status}`)
    const tokens = await r.json()
    const claims = JSON.parse(Buffer.from(tokens.id_token.split('.')[1], 'base64url').toString())
    const profile = await api('GET', '/repo/v1/userProfile', { token: tokens.access_token })
    const rows = [
      ['ID token issuer', claims.iss],
      ['Discovery document issuer', discovery.issuer],
      ['ID token audience', claims.aud],
      ['nonce', claims.nonce],
      ['Access token signs in as', `${profile.userName} (${profile.ownerId})`],
    ]
    if (claims.iss !== discovery.issuer || claims.nonce !== 'n1' || profile.userName !== users.contributor.userName) {
      throw new Error('the exchanged tokens do not match the stack and the user')
    }
    await step('The app exchanges the code: the tokens are the stack\'s, for this user', () =>
      page.setContent(`<body style="font:16px sans-serif;padding:32px"><h2>Token exchange at ${API}/auth/v1/oauth2/token</h2><table cellpadding="8" border="1" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><th align="left">${k}</th><td><code>${v}</code></td></tr>`).join('')}</table></body>`),
    )
  },
)
