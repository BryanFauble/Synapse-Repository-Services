// The ACT governance pages of the executor PoC, as synapse-react-client Storybook stories on the local stack.
// `node act.mjs [slug]` records one capture, or all of them in order.
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { capture, api, storyUrl, users, API, redact } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

const W = '/home/ec2-user/BryansGreatWorkspaceSc'
const repos = {
  'Synapse-Repository-Services': `${W}/Synapse-local`,
  'synapse-web-monorepo': `${W}/synapse-web-monorepo-PLFM-10220`,
  'rapid-infra': `${W}/rapid/rapid-infra-gov`,
}
const features = ['CURATION_TASK_EXECUTORS', 'CURATION_TASK_PAGE_SHOW_NEW_TASK_BUTTON']
// Wide enough for every column of the run lists, the Trace column and the outcome chips among them
const wide = { width: 1900, height: 1000 }
const S = n => `Sage-Bionetworks/Synapse-Repository-Services#${n}`
const M = n => `Sage-Bionetworks/synapse-web-monorepo#${n}`
const only = process.argv[2]
const U = users()
const tokenOf = role => U[role].accessToken

const dashboard = 'governance-reviewerdashboard--task-executors'
const runsStory = 'governance-reviewerdashboard--task-runs'

const policyOf = clientId => api('GET', `/auth/v1/oauth2/client/${clientId}/exchangePolicy`, { token: tokenOf('act') })
const lifetime = (page, label) => page.getByRole('spinbutton', { name: new RegExp(`^${label}`) })

/** Asserts the exchange policy page shows the client's saved policy, as the API reads it. */
async function expectPolicyPage(page, clientId) {
  const policy = await policyOf(clientId)
  await page.getByRole('heading', { name: `Exchange Policy of OAuth Client ${clientId}` }).waitFor()
  const scopes = page.getByRole('combobox', { name: /^Scopes/ })
  await scopes.waitFor()
  const shown = (await scopes.innerText()).split(/\s+/).filter(Boolean)
  if (shown.join(',') !== policy.maxScopes.join(',')) throw new Error(`scopes ${shown} are not ${policy.maxScopes}`)
  for (const [label, field] of [
    ['Subject Token Lifetime', 'subjectTokenLifetimeSeconds'],
    ['Access Token Lifetime', 'accessTokenLifetimeSeconds'],
    ['Maximum Delegation Lifetime', 'maxDelegationLifetimeSeconds'],
  ]) {
    const value = await lifetime(page, label).inputValue()
    if (value !== String(policy[field])) throw new Error(`${label} shows ${value}, the policy has ${policy[field]}`)
  }
  return policy
}

function expectPolicy(policy, scopes, subject, access, delegation) {
  const actual = [policy.maxScopes.join(','), policy.subjectTokenLifetimeSeconds, policy.accessTokenLifetimeSeconds, policy.maxDelegationLifetimeSeconds]
  if (actual.join(' ') !== [scopes.join(','), subject, access, delegation].join(' ')) throw new Error(`policy of ${policy.clientId} is ${actual}`)
}

const executorRows = page => page.getByRole('row').filter({ has: page.getByRole('link', { name: 'Exchange Policy' }) })

// The capture's own executor, so nothing here changes rapid-infra's data. Its endpoint must be http://localhost:<port>
// in the backend's container, so a LocalStack Lambda behind the stack's :8082 proxy relays each invocation to this
// script, which acts as the executor: it exchanges the subject token and answers as each run needs.
const EXECUTOR_ID = 'capture-act-relay'
const CLIENT_NAME = 'capture-act-relay executor'
const RELAY_FUNCTION = 'capture-act-relay'
const RELAY_HOST = '172.19.0.1' // the synapse-local_default network's gateway, which Lambda containers reach
const RELAY_PORT = 18931
const PROJECT_NAME = 'ACT pages capture'
const RUN_AS = 'local' // local-user, whom no other capture signs in as
const TRACE_URL_TEMPLATE = 'https://us-east-1.console.aws.amazon.com/cloudwatch/home?region=us-east-1#xray:traces/{xrayTraceId}'
const EXTERNAL = 'org.sagebionetworks.repo.model.curation.execution.ExternalExecutionTaskProperties'
const POLICY = {
  maxScopes: ['view', 'modify'],
  subjectTokenLifetimeSeconds: 300,
  accessTokenLifetimeSeconds: 3600,
  allowRefresh: true,
  maxDelegationLifetimeSeconds: 86400,
  allowExecutionConsent: true,
}
const RELAY_PY = `import base64, os, urllib.error, urllib.request

def handler(event, context):
    body = event.get('body') or ''
    body = base64.b64decode(body) if event.get('isBase64Encoded') else body.encode()
    headers = {'Content-Type': 'application/json'}
    traceparent = (event.get('headers') or {}).get('traceparent')
    if traceparent:
        headers['traceparent'] = traceparent
    request = urllib.request.Request(os.environ['RELAY_URL'], data=body, headers=headers, method='POST')
    try:
        with urllib.request.urlopen(request, timeout=25) as response:
            return {'statusCode': response.status}
    except urllib.error.HTTPError as e:
        return {'statusCode': e.code}
`

// LocalStack's fake keys and endpoint, never the host's own AWS credentials
function localstack(...args) {
  const env = { ...process.env, AWS_ACCESS_KEY_ID: 'test', AWS_SECRET_ACCESS_KEY: 'test', AWS_REGION: 'us-east-1', AWS_ENDPOINT_URL: 'http://localhost:4566' }
  delete env.AWS_PROFILE
  delete env.AWS_SESSION_TOKEN
  return JSON.parse(execFileSync('aws', [...args, '--output', 'json'], { env, encoding: 'utf8' }) || 'null')
}

function relayUrlId() {
  const exists = localstack('lambda', 'list-functions').Functions.some(f => f.FunctionName === RELAY_FUNCTION)
  if (!exists) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-act-relay-'))
    fs.writeFileSync(path.join(dir, 'relay.py'), RELAY_PY)
    execFileSync('python3', ['-c', 'import sys, zipfile; z = zipfile.ZipFile(sys.argv[1], "w"); z.write(sys.argv[2], "relay.py"); z.close()',
      path.join(dir, 'relay.zip'), path.join(dir, 'relay.py')])
    localstack('lambda', 'create-function', '--function-name', RELAY_FUNCTION, '--runtime', 'python3.13', '--handler', 'relay.handler',
      '--role', 'arn:aws:iam::000000000000:role/capture-act-relay', '--timeout', '30', '--zip-file', `fileb://${dir}/relay.zip`,
      '--environment', `Variables={RELAY_URL=http://${RELAY_HOST}:${RELAY_PORT}/invoke}`)
    localstack('lambda', 'wait', 'function-active-v2', '--function-name', RELAY_FUNCTION)
    localstack('lambda', 'create-function-url-config', '--function-name', RELAY_FUNCTION, '--auth-type', 'NONE')
    fs.rmSync(dir, { recursive: true })
  }
  const { FunctionUrl } = localstack('lambda', 'get-function-url-config', '--function-name', RELAY_FUNCTION)
  return /^https?:\/\/([a-z0-9]+)\.lambda-url\./.exec(FunctionUrl)[1]
}

/** The capture's verified OAuth client, its exchange policy, its executor, and a project of local-user's to run tasks in. */
async function fixtures() {
  const owner = tokenOf(RUN_AS)
  const { results } = await api('GET', '/auth/v1/oauth2/client', { token: owner })
  let client = results.find(c => c.client_name === CLIENT_NAME)
  if (!client) {
    client = await api('POST', '/auth/v1/oauth2/client', {
      token: owner,
      body: { client_name: CLIENT_NAME, redirect_uris: ['https://executor.example.org/callback'] },
    })
  }
  if (!client.verified) {
    client = await api('PUT', `/repo/v1/admin/oauth2/client/${client.client_id}/verified?status=true&etag=${client.etag}`, { token: tokenOf('admin') })
  }
  const clientId = client.client_id
  const saved = await policyOf(clientId).catch(() => null)
  if (!saved || Object.entries(POLICY).some(([k, v]) => String(saved[k]) !== String(v))) {
    await api('PUT', `/auth/v1/oauth2/client/${clientId}/exchangePolicy`, { token: tokenOf('act'), body: { ...POLICY, clientId, etag: saved?.etag } })
  }
  const registration = {
    executorId: EXECUTOR_ID,
    oauthClientId: clientId,
    endpointUrl: `http://localhost:8082/lambda-url/${relayUrlId()}/`,
    supportedTaskProperties: [EXTERNAL],
    description: "The ACT pages capture's executor: a relay to the capture script",
    traceUrlTemplate: TRACE_URL_TEMPLATE,
  }
  const executor = await api('GET', `/repo/v1/curation/executor/${EXECUTOR_ID}`, { token: tokenOf('act') }).catch(() => null)
  if (!executor) await api('POST', '/repo/v1/curation/executor', { token: tokenOf('act'), body: registration })
  else if (executor.endpointUrl !== registration.endpointUrl) await api('PUT', `/repo/v1/curation/executor/${EXECUTOR_ID}`, { token: tokenOf('act'), body: { ...executor, ...registration } })
  const projectId = await api('POST', '/repo/v1/entity/child', { token: owner, body: { parentId: null, entityName: PROJECT_NAME } })
    .then(r => r.id)
    .catch(async () =>
      (await api('POST', '/repo/v1/entity', { token: owner, body: { concreteType: 'org.sagebionetworks.repo.model.Project', name: PROJECT_NAME } })).id)
  return { clientId, projectId }
}

/** The project's task of the data type, run by the capture's executor as local-user, which records local-user's consent. */
async function taskOf(projectId, dataType) {
  const owner = tokenOf(RUN_AS)
  const { page = [] } = await api('POST', '/repo/v1/curation/task/list', { token: owner, body: { projectId } })
  const found = page.find(t => t.dataType === dataType)
  if (found) return found.taskId
  const task = await api('POST', '/repo/v1/curation/task', {
    token: owner,
    body: { projectId, dataType, taskProperties: { concreteType: EXTERNAL, executorId: EXECUTOR_ID, runAsPrincipalId: Number(U[RUN_AS].userId) } },
  })
  return task.taskId
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const runOf = (taskId, runId) => api('GET', `/repo/v1/curation/task/${taskId}/run/${runId}`, { token: tokenOf('act') }).then(c => c.run)

async function waitForRun(taskId, runId, isDone, what, timeoutMs = 120_000) {
  for (const end = Date.now() + timeoutMs; Date.now() < end; await sleep(1000)) {
    const run = await runOf(taskId, runId)
    if (isDone(run)) return run
  }
  throw new Error(`run ${runId} of task ${taskId} is not ${what} after ${timeoutMs / 1000} s`)
}

/**
 * This script as the capture executor's endpoint, behind the relay. Each run is answered as `start` says: `reject`
 * answers 400; `hold` exchanges the subject token and answers 202, leaving the run RUNNING; `complete` does the same,
 * then reports status twice and completes the run SUCCEEDED. The run's tokens are kept in memory only.
 */
async function startExecutor(clientId) {
  const secret = await api('POST', `/auth/v1/oauth2/client/secret/${clientId}`, { token: tokenOf(RUN_AS) })
  const behaviors = new Map()
  const tokens = new Map()
  let next
  const exchange = async subjectToken => {
    const r = await fetch(`${API}/auth/v1/oauth2/token`, {
      method: 'POST',
      headers: { Authorization: `Basic ${Buffer.from(`${secret.client_id}:${secret.client_secret}`).toString('base64')}` },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
        subject_token: subjectToken,
        subject_token_type: 'urn:ietf:params:oauth:token-type:jwt',
      }),
    })
    if (!r.ok) throw new Error(`the token exchange answered ${r.status}: ${redact((await r.text()).slice(0, 200))}`)
    return r.json()
  }
  const complete = async (taskId, runId) => {
    await waitForRun(taskId, runId, run => run.state === 'RUNNING', 'RUNNING')
    const token = tokens.get(runId).access_token
    const path = `/repo/v1/curation/task/${taskId}/run/${runId}`
    await api('PUT', `${path}/status`, { token, body: { progress: 40, message: 'reading the input' } })
    await sleep(1500)
    await api('PUT', `${path}/status`, { token, body: { progress: 90, message: 'writing the result' } })
    await sleep(1500)
    await api('POST', `${path}/complete`, { token, body: { outcome: 'SUCCEEDED' } })
  }
  const server = http.createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    const { subjectToken, taskId, runId } = JSON.parse(body)
    const behavior = behaviors.get(runId) ?? next
    try {
      if (behavior === 'reject') return void res.writeHead(400).end()
      tokens.set(runId, await exchange(subjectToken))
      res.writeHead(202).end()
      if (behavior === 'complete') await complete(taskId, runId)
    } catch (e) {
      console.log(`executor: run ${runId}: ${redact(e.message)}`)
      if (!res.headersSent) res.writeHead(500).end()
    }
  })
  await new Promise(resolve => server.listen(RELAY_PORT, RELAY_HOST, resolve))
  return {
    secret,
    tokens,
    /** Starts a run of the task as local-user and waits until the executor's answer settles it. */
    async start(taskId, behavior) {
      next = behavior
      const { runId } = await api('POST', `/repo/v1/curation/task/${taskId}/run`, { token: tokenOf(RUN_AS) })
      behaviors.set(runId, behavior)
      const settled = { reject: r => r.state === 'NEEDS_ATTENTION', hold: r => r.state === 'RUNNING', complete: r => r.state === 'COMPLETED' }[behavior]
      return waitForRun(taskId, runId, settled, behavior)
    },
    close: () => new Promise(resolve => server.close(resolve)),
  }
}

if (!only || only === 'act-executor-registry') await capture(
  {
    slug: 'act-executor-registry',
    order: 30,
    title: 'ACT reviews the registered executors and their exchange policies',
    summary: "An ACT member opens the Data Access Management dashboard's Task Executors tab: the registry lists rapid-infra's two executors, and each executor's OAuth client has an exchange policy that caps the scopes and token lifetimes of its runs.",
    proves: [M(3601), M(3616), S(5951), S(5965)],
    role: 'act',
    features,
    repos,
  },
  async ({ page, step }) => {
    await step('Task Executors: rapid-intake (https, Upload) and cirro-qc-stub (cirro, External Execution), as registered', async () => {
      await page.goto(storyUrl(dashboard))
      await page.getByRole('link', { name: 'rapid-intake' }).waitFor()
      await page.getByRole('link', { name: 'cirro-qc-stub' }).waitFor()
      await page.getByText("Registers a contributor's batch (rapid-infra, local)").waitFor()
      await page.getByText("QC on Cirro (rapid-infra's stub, local)").waitFor()
      const rows = await executorRows(page).count()
      if (rows !== 2) throw new Error(`the registry lists ${rows} executors, not 2`)
    })
    await step("rapid-intake's OAuth client 100003: scopes view, download, modify; subject token 300 s, access token 86400 s, delegation 86400 s", async () => {
      await executorRows(page).filter({ hasText: 'rapid-intake' }).getByRole('link', { name: 'Exchange Policy' }).click()
      expectPolicy(await expectPolicyPage(page, '100003'), ['view', 'download', 'modify'], 300, 86400, 86400)
    })
    await step("cirro-qc-stub's OAuth client 100004: scopes view, modify; subject token 300 s, access token 3600 s, delegation 3600 s", async () => {
      await page.getByRole('button', { name: 'Cancel' }).click()
      await executorRows(page).filter({ hasText: 'cirro-qc-stub' }).getByRole('link', { name: 'Exchange Policy' }).click()
      expectPolicy(await expectPolicyPage(page, '100004'), ['view', 'modify'], 300, 3600, 3600)
    })
  },
)

/** The Task Runs tab with only the runs in the state, by its label, or in every state for "All states". */
async function showRuns(page, stateLabel) {
  await page.getByRole('combobox', { name: 'State' }).click()
  await page.getByRole('option', { name: stateLabel, exact: true }).click()
  await page.getByRole('option').first().waitFor({ state: 'detached' })
}
const runRow = (page, taskId, runId) =>
  page.getByRole('row')
    .filter({ has: page.getByRole('link', { name: String(taskId), exact: true }) })
    .filter({ has: page.getByRole('link', { name: String(runId), exact: true }) })

async function openRun(page, stateLabel, taskId, runId) {
  await page.getByRole('tab', { name: 'Task Runs' }).click()
  await showRuns(page, stateLabel)
  await runRow(page, taskId, runId).getByRole('link', { name: String(runId), exact: true }).click()
  await page.getByRole('heading', { name: `Run ${runId}`, exact: true }).waitFor()
}

async function expectChips(page, state, outcome) {
  await page.getByTestId('task-run-state').filter({ hasText: new RegExp(`^${state}$`) }).first().waitFor()
  if (outcome) await page.getByTestId('task-run-outcome').filter({ hasText: new RegExp(`^${outcome}$`) }).first().waitFor()
}

/** Asserts the run's Events table lists exactly these event labels, oldest first. */
async function expectEvents(page, labels) {
  const events = page.locator('h2', { hasText: 'Events' }).locator('xpath=..').getByRole('row')
  await events.nth(labels.length).waitFor()
  const shown = await events.evaluateAll(rows => rows.slice(1).map(row => row.cells[1]?.innerText.trim()))
  if (shown.join('|') !== labels.join('|')) throw new Error(`events are ${shown.join(', ')}, not ${labels.join(', ')}`)
}

const traceIdOf = run => run.traceparent.split('-')[1]

if (!only || only === 'act-edits-an-exchange-policy') await capture(
  {
    slug: 'act-edits-an-exchange-policy',
    order: 40,
    title: "ACT edits an executor client's exchange policy",
    summary: `An ACT member changes the access token lifetime in the exchange policy of the OAuth client of ${EXECUTOR_ID}, the capture's own executor, saves it, sees the change after a reload and in the API, then sets it back. rapid-infra's clients are left as they are.`,
    proves: [M(3616), S(5965), S(5966)],
    role: 'act',
    features,
    repos,
  },
  async ({ page, step, terminal }) => {
    const { clientId } = await fixtures()
    const access = lifetime(page, 'Access Token Lifetime')
    const openPolicy = async () => {
      await executorRows(page).filter({ hasText: EXECUTOR_ID }).getByRole('link', { name: 'Exchange Policy' }).click()
      return expectPolicyPage(page, clientId)
    }
    // Saving returns to the registry; a reload drops every cached read, so the reopened page reads the saved policy
    const saveAndReopen = async () => {
      await page.getByRole('button', { name: 'Save Changes' }).click()
      await page.getByRole('link', { name: EXECUTOR_ID }).waitFor()
      await page.reload()
      await page.getByRole('link', { name: EXECUTOR_ID }).waitFor()
      return openPolicy()
    }
    let before
    await step(`Task Executors: the capture's executor ${EXECUTOR_ID}, of OAuth client ${clientId}, beside rapid-intake and cirro-qc-stub`, async () => {
      await page.goto(storyUrl(dashboard))
      await page.getByRole('link', { name: EXECUTOR_ID }).waitFor()
      await page.getByRole('link', { name: 'rapid-intake' }).waitFor()
    })
    await step(`The exchange policy of OAuth client ${clientId} as saved: scopes view, modify; access token lifetime 3600 s`, async () => {
      before = await openPolicy()
      expectPolicy(before, ['view', 'modify'], 300, 3600, 86400)
    })
    await step('ACT changes the access token lifetime to 7200 s; Save Changes is enabled', async () => {
      await access.fill('7200')
      if (!(await page.getByRole('button', { name: 'Save Changes' }).isEnabled())) throw new Error('Save Changes is disabled')
    })
    await step('Saved and reloaded: the access token lifetime reads 7200 s', async () => {
      const saved = await saveAndReopen()
      expectPolicy(saved, ['view', 'modify'], 300, 7200, 86400)
      if (saved.etag === before.etag) throw new Error('the etag did not change')
      if (saved.modifiedBy !== String(U.act.userId)) throw new Error(`modifiedBy is ${saved.modifiedBy}`)
    })
    // ACT's token reaches curl through its environment only
    process.env.ACT_TOKEN = tokenOf('act')
    try {
      await terminal(`The API reads the saved policy: accessTokenLifetimeSeconds 7200, modifiedBy ${U.act.userId} (${U.act.userName})`,
        `curl -s -H "Authorization: Bearer $ACT_TOKEN" ${API}/auth/v1/oauth2/client/${clientId}/exchangePolicy | python3 -m json.tool`,
        { expect: new RegExp(`"accessTokenLifetimeSeconds": 7200[\\s\\S]*"modifiedBy": "${U.act.userId}"`) })
    } finally {
      delete process.env.ACT_TOKEN
    }
    await step('Set back: after another save and reload, the access token lifetime reads 3600 s again, as the API does', async () => {
      await page.goto(storyUrl(dashboard))
      await openPolicy()
      await access.fill('3600')
      expectPolicy(await saveAndReopen(), ['view', 'modify'], 300, 3600, 86400)
    })
  },
)

if (!only || only === 'act-runs-queue') await capture(
  {
    slug: 'act-runs-queue',
    order: 50,
    title: "ACT's queue of every task's runs",
    summary: `An ACT member's Task Runs tab lists every task's runs in one state, newest first, or in every state. It opens on the runs that need attention. The capture starts two runs of its own executor, ${EXECUTOR_ID}, as local-user: one it rejects, which needs attention, and one it holds RUNNING; the completed runs are rapid-intake's and cirro-qc-stub's.`,
    proves: [M(3613), S(5972)],
    role: 'act',
    features,
    repos,
    viewport: wide,
  },
  async ({ page, step }) => {
    const { clientId, projectId } = await fixtures()
    const taskId = await taskOf(projectId, 'act-pages:queue')
    const executor = await startExecutor(clientId)
    const rejected = await executor.start(taskId, 'reject')
    const held = await executor.start(taskId, 'hold')
    const states = async () => (await page.getByTestId('task-run-state').allInnerTexts())
    try {
      await step(`Task Runs opens on Needs Attention: run ${rejected.runId} of task ${taskId}, on ${EXECUTOR_ID}`, async () => {
        await page.goto(storyUrl(runsStory))
        await runRow(page, taskId, rejected.runId).waitFor()
        if ((await states()).some(s => s !== 'Needs Attention')) throw new Error(`states shown: ${await states()}`)
      })
      await step(`Running: run ${held.runId} of task ${taskId}, on ${EXECUTOR_ID}`, async () => {
        await showRuns(page, 'Running')
        await runRow(page, taskId, held.runId).waitFor()
        if ((await states()).some(s => s !== 'Running')) throw new Error(`states shown: ${await states()}`)
      })
      await step("Completed: every completed run, newest first, among them rapid-intake's run 1 of task 1001 and cirro-qc-stub's run 2 of task 1002", async () => {
        await showRuns(page, 'Completed')
        await runRow(page, 1001, 1).waitFor()
        await runRow(page, 1002, 2).waitFor()
        if ((await states()).some(s => s !== 'Completed')) throw new Error(`states shown: ${await states()}`)
      }, { fullPage: true })
      await step(`All states: every task's runs, newest first, run ${held.runId} Running and run ${rejected.runId} Needs Attention above the completed runs`, async () => {
        await showRuns(page, 'All states')
        await runRow(page, taskId, held.runId).waitFor()
        await runRow(page, taskId, rejected.runId).waitFor()
        const shown = new Set(await states())
        if (!['Running', 'Needs Attention', 'Completed'].every(s => shown.has(s))) throw new Error(`states shown: ${[...shown]}`)
      }, { fullPage: true })
    } finally {
      await executor.close()
      // The capture's runs leave ACT's queue as they found it
      for (const run of [rejected, held]) await api('POST', `/repo/v1/curation/task/${taskId}/run/${run.runId}/cancel`, { token: tokenOf('act') })
    }
  },
)

if (!only || only === 'run-events-and-trace') await capture(
  {
    slug: 'run-events-and-trace',
    order: 60,
    title: "A run's events and trace",
    summary: `An ACT member opens completed runs from the Task Runs tab: rapid-intake's run 1 of task 1001 and the cirro-qc-stub run it chained share one trace ID, and each lists its events. rapid-infra registers its executors with no traceUrlTemplate, so their trace IDs are plain text; the capture's own executor, ${EXECUTOR_ID}, has one, so its completed run's trace ID links to the executor's trace view.`,
    proves: [M(3614), S(5969), S(5973)],
    role: 'act',
    features,
    repos,
    viewport: wide,
  },
  async ({ page, step, terminal }) => {
    const { clientId, projectId } = await fixtures()
    const taskId = await taskOf(projectId, 'act-pages:trace')
    const executor = await startExecutor(clientId)
    let traced
    try {
      traced = await executor.start(taskId, 'complete')
    } finally {
      await executor.close()
    }
    const intake = await runOf(1001, 1)
    const qc = await runOf(1002, 2)
    if (traceIdOf(qc) !== traceIdOf(intake)) throw new Error('the chained run has another trace')
    const traceField = page.locator('dt', { hasText: /^Trace$/ }).locator('xpath=following-sibling::dd[1]')
    await page.goto(storyUrl(runsStory))
    await step(`Run 1 of task 1001 (rapid-intake, batch ${intake.batchId}): Completed, Succeeded, trace ${traceIdOf(intake)}, and its events from Submitted to Tokens revoked`, async () => {
      await openRun(page, 'Completed', 1001, 1)
      await expectChips(page, 'Completed', 'Succeeded')
      await traceField.getByText(traceIdOf(intake), { exact: true }).waitFor()
      await expectEvents(page, ['Submitted', 'Token exchanged', 'Executor invoked', 'Status reported', 'Status reported', 'Status reported', 'Status reported', 'Completed', 'Tokens revoked'])
    }, { fullPage: true })
    await step(`Run 2 of task 1002 (cirro-qc-stub), which run 1 chained: input Task 1001 Run 1, the same trace ${traceIdOf(qc)}, and its events`, async () => {
      await openRun(page, 'Completed', 1002, 2)
      await expectChips(page, 'Completed', 'Succeeded')
      await page.getByRole('link', { name: 'Run 1', exact: true }).waitFor()
      await traceField.getByText(traceIdOf(qc), { exact: true }).waitFor()
      await expectEvents(page, ['Started', 'Token exchanged', 'Status reported', 'Completed', 'Tokens revoked', 'Executor invoked'])
    }, { fullPage: true })
    await step(`Run ${traced.runId} of task ${taskId} (${EXECUTOR_ID}): its trace ID ${traceIdOf(traced)} links to the executor's trace view, X-Ray's console; events from Started to Tokens revoked`, async () => {
      await openRun(page, 'Completed', taskId, traced.runId)
      await expectChips(page, 'Completed', 'Succeeded')
      const link = traceField.getByRole('link', { name: traceIdOf(traced), exact: true })
      const id = traceIdOf(traced)
      const expected = TRACE_URL_TEMPLATE.replace('{xrayTraceId}', `1-${id.slice(0, 8)}-${id.slice(8)}`)
      if ((await link.getAttribute('href')) !== expected) throw new Error(`the trace links to ${await link.getAttribute('href')}`)
      await expectEvents(page, ['Started', 'Token exchanged', 'Executor invoked', 'Status reported', 'Status reported', 'Completed', 'Tokens revoked'])
      await link.hover()
    }, { fullPage: true })
    process.env.ACT_TOKEN = tokenOf('act')
    try {
      await terminal(`The registry: only ${EXECUTOR_ID} has a traceUrlTemplate, X-Ray's console, which links its runs' trace IDs; rapid-intake and cirro-qc-stub have none`,
        `curl -s -X POST -H "Authorization: Bearer $ACT_TOKEN" -H "Content-Type: application/json" -d '{}' ${API}/repo/v1/curation/executor/list | jq '.page[] | {executorId, traceUrlTemplate}'`,
        { expect: new RegExp(`"${EXECUTOR_ID}",\\s*"traceUrlTemplate": "https://[^"]*xray:traces/\\{xrayTraceId\\}"`) })
    } finally {
      delete process.env.ACT_TOKEN
    }
  },
)

if (!only || only === 'act-cancels-a-run') await capture(
  {
    slug: 'act-cancels-a-run',
    order: 70,
    title: 'ACT cancels a run that is not completed',
    summary: `The capture starts a run of its own executor, ${EXECUTOR_ID}, as local-user; the executor exchanges the run's subject token and holds the run RUNNING. An ACT member cancels it from its page: the run completes CANCELLED and Synapse revokes its tokens, so its access token and refresh token stop working.`,
    proves: [M(3615), S(5972), S(5970)],
    role: 'act',
    features,
    repos,
    viewport: wide,
  },
  async ({ page, step, terminal }) => {
    const { clientId, projectId } = await fixtures()
    const taskId = await taskOf(projectId, 'act-pages:cancel')
    const executor = await startExecutor(clientId)
    try {
      const { runId } = await executor.start(taskId, 'hold')
      const tokens = executor.tokens.get(runId)
      // The run's tokens reach curl through its environment only, never a command line or a file
      Object.assign(process.env, {
        RUN_ACCESS_TOKEN: tokens.access_token,
        RUN_REFRESH_TOKEN: tokens.refresh_token,
        RUN_CLIENT_ID: executor.secret.client_id,
        RUN_CLIENT_SECRET: executor.secret.client_secret,
      })
      const profile = `curl -s -o /dev/null -w "GET /repo/v1/userProfile with the access token of run ${runId}: HTTP %{http_code}\\n" -H "Authorization: Bearer $RUN_ACCESS_TOKEN" ${API}/repo/v1/userProfile`
      const refresh = `curl -s -u "$RUN_CLIENT_ID:$RUN_CLIENT_SECRET" --data-urlencode grant_type=refresh_token --data-urlencode "refresh_token=$RUN_REFRESH_TOKEN" ${API}/auth/v1/oauth2/token; echo`
      await terminal(`Before the cancel: the access token of run ${runId}, from ${EXECUTOR_ID}'s token exchange, reads local-user's profile`, profile, { expect: /HTTP 200/ })
      await step(`Task Runs, Running: run ${runId} of task ${taskId} on ${EXECUTOR_ID}, as local-user`, async () => {
        await page.goto(storyUrl(runsStory))
        await showRuns(page, 'Running')
        await runRow(page, taskId, runId).waitFor()
      })
      await step(`Run ${runId}: Running, with Cancel Run for ACT; events Started, Token exchanged, Executor invoked (HTTP 202)`, async () => {
        await runRow(page, taskId, runId).getByRole('link', { name: String(runId), exact: true }).click()
        await expectChips(page, 'Running')
        await page.getByRole('button', { name: 'Cancel Run' }).waitFor()
        await expectEvents(page, ['Started', 'Token exchanged', 'Executor invoked'])
      }, { fullPage: true })
      await step(`ACT is asked to confirm: cancel run ${runId}, which completes it as cancelled and revokes its tokens`, async () => {
        await page.getByRole('button', { name: 'Cancel Run' }).click()
        await page.getByRole('dialog').getByText(`Cancel run ${runId}?`).waitFor()
      })
      await step(`Run ${runId} after the cancel: Completed, Cancelled, "Cancelled by ACT."; events Cancelled and Tokens revoked by ${U.act.userName}`, async () => {
        await page.getByRole('dialog').getByRole('button', { name: 'Cancel Run' }).click()
        await page.getByRole('dialog').waitFor({ state: 'detached' })
        await expectChips(page, 'Completed', 'Cancelled')
        await page.getByText('Cancelled by ACT.').waitFor()
        await expectEvents(page, ['Started', 'Token exchanged', 'Executor invoked', 'Cancelled', 'Tokens revoked'])
        if (await page.getByRole('button', { name: 'Cancel Run' }).count()) throw new Error('Cancel Run is still offered')
        const run = await runOf(taskId, runId)
        if (run.state !== 'COMPLETED' || run.outcome !== 'CANCELLED') throw new Error(`the run is ${run.state} ${run.outcome}`)
      }, { fullPage: true })
      await terminal(`After the cancel: the access token of run ${runId} gets 401, and its refresh token no longer matches a token`,
        `${profile}; ${refresh}`, { expect: /HTTP 401[\s\S]*does not match an existing token/ })
    } finally {
      for (const name of ['RUN_ACCESS_TOKEN', 'RUN_REFRESH_TOKEN', 'RUN_CLIENT_ID', 'RUN_CLIENT_SECRET']) delete process.env[name]
      await executor.close()
    }
  },
)

if (!only || only === 'governance-gates-link') await capture(
  {
    slug: 'governance-gates-link',
    order: 80,
    title: "ACT's dashboard links to the intake's governance gates",
    summary: "With the executor pages on, an ACT member's Data Access Management dashboard shows a Governance gates link above every tab, to the RAPID intake's governance gates page on Confluence, which opens in a new tab.",
    proves: [M(3619)],
    role: 'act',
    features,
    repos,
  },
  async ({ page, step }) => {
    const GATES = 'https://sagebionetworks.jira.com/wiki/spaces/~712020ec4d61f122c147c3b72c467af4beb2b8/pages/5008687499'
    const gates = page.getByRole('link', { name: 'Governance gates' })
    const expectGates = async () => {
      await gates.waitFor()
      if ((await gates.getAttribute('href')) !== GATES || (await gates.getAttribute('target')) !== '_blank') {
        throw new Error(`the link goes to ${await gates.getAttribute('href')} in ${await gates.getAttribute('target')}`)
      }
    }
    await step("ACT's Data Access Management dashboard: the Governance gates link, top right, which opens the governance gates page on Confluence in a new tab", async () => {
      await page.goto(storyUrl('governance-reviewerdashboard--demo'))
      await page.getByRole('tab', { name: 'Task Executors' }).waitFor()
      await expectGates()
      await gates.hover()
    })
    await step('The link stays above every tab, here Task Executors with the registered executors', async () => {
      await page.getByRole('tab', { name: 'Task Executors' }).click()
      await page.getByRole('link', { name: 'rapid-intake' }).waitFor()
      await expectGates()
    })
  },
)

if (only === 'cleanup') {
  // Removes the capture's executor, project (its tasks and runs), exchange policy, OAuth client and relay
  const { clientId, projectId } = await fixtures()
  await api('DELETE', `/repo/v1/curation/executor/${EXECUTOR_ID}`, { token: tokenOf('act') })
  await api('DELETE', `/repo/v1/entity/${projectId}?skipTrashCan=true`, { token: tokenOf(RUN_AS) })
  await api('DELETE', `/auth/v1/oauth2/client/${clientId}/exchangePolicy`, { token: tokenOf('act') })
  await api('DELETE', `/auth/v1/oauth2/client/${clientId}`, { token: tokenOf(RUN_AS) })
  localstack('lambda', 'delete-function', '--function-name', RELAY_FUNCTION)
}
