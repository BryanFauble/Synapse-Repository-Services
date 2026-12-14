import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { capture, api, storyUrl } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'
import { FEATURES, GET, M, R, RAPID, S, card, latestCaptureTask, open, repos, state } from './rapid-local.mjs'

const PYTHON = '/home/ec2-user/BryansGreatWorkspaceSc/rapid/.venv-gov-tools/bin/python'
const LOCALSTACK = 'http://localhost:4566'

/**
 * Writes a new batch with rapid-infra's tools/make_fixtures.py and uploads its files, but not its sidecar, to the
 * contributor's bucket with the STS folder's read-write credentials, as a contributor does before submitting.
 */
async function prepareBatch(contributor) {
  const run = (args, opts = {}) =>
    execFileSync(PYTHON, args, { cwd: RAPID, encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }, ...opts })
  const bucket = JSON.parse(
    run(['-c', 'import json, yaml; print(json.dumps(yaml.safe_load(open("config/aws/local.yaml"))["BUCKETS"][0]))']),
  )
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-batch-'))
  const batchId = `capture-${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '')}`
  run(['tools/make_fixtures.py', '--bucket', bucket.bucket_name, '--source-id', bucket.source_id,
    '--contributor-id', bucket.contributor_id, '--out', `${out}/fixtures`, '--batch-id', batchId], { stdio: 'ignore' })
  const batchDir = `${out}/fixtures/good`
  const sidecarPath = path.join(batchDir, '_sidecar.json')
  const sidecar = JSON.parse(fs.readFileSync(sidecarPath, 'utf8'))
  // The credentials go only to the AWS CLI's environment, and its output is discarded
  const credentials = await api('GET', `/repo/v1/entity/${state.folders.sts}/sts?permission=read_write`, {
    token: contributor.accessToken,
  })
  execFileSync('aws', ['s3', 'cp', '--recursive', '--exclude', '_sidecar.json*', '--acl', 'bucket-owner-full-control',
    '--no-overwrite', batchDir, sidecar.url], {
    stdio: 'ignore',
    env: {
      ...process.env,
      AWS_ACCESS_KEY_ID: credentials.accessKeyId,
      AWS_SECRET_ACCESS_KEY: credentials.secretAccessKey,
      AWS_SESSION_TOKEN: credentials.sessionToken,
      AWS_REGION: 'us-east-1',
      AWS_ENDPOINT_URL: LOCALSTACK,
    },
  })
  return { batchId: sidecar.batchId, sidecarPath }
}

const task = await latestCaptureTask()

await capture(
  {
    slug: 'contributor-async-submission',
    order: 100,
    title: 'A contributor submits a batch, validated by an asynchronous job',
    summary: `The contributor uploads a batch's files with the STS folder's credentials (rapid-infra's make_fixtures.py and the AWS CLI on LocalStack), then submits its sidecar to the Upload Task ${task.taskId} (${task.dataType}) on the Curator Dashboard's submit page. Synapse validates the submission in an asynchronous job, which the page polls; the job starts a run on rapid-intake (LocalStack Lambda), which the page follows until it SUCCEEDS.`,
    proves: [`${M}#3604`, `${M}#3611`, `${S}#5953`, `${S}#5974`, `${S}#5975`, `${R}#81`],
    role: 'contributor',
    features: FEATURES,
    repos,
  },
  async ({ page, step, terminal, user }) => {
    const batch = await prepareBatch(user)
    const jobStates = []
    page.on('response', async r => {
      if (/\/asynchronous\/job\/\d+$/.test(r.url()) && r.ok()) jobStates.push((await r.json()).jobState)
    })

    await step(`The contributor's Curator Dashboard lists the Upload Task ${task.dataType}`, async () => {
      await open(page, storyUrl('curator-dashboard--dashboard'))
      await card(page, task.dataType).waitFor({ timeout: 60_000 })
      await card(page, task.dataType).scrollIntoViewIfNeeded()
    })

    await step(`The submit page with batch ${batch.batchId}'s sidecar uploaded and the attestation checked`, async () => {
      await card(page, task.dataType).getByRole('button', { name: 'Submit a Batch' }).click()
      await page.locator('#filesToUpload').setInputFiles(batch.sidecarPath)
      await page.getByText('_sidecar.json').first().waitFor()
      await page.getByRole('checkbox', { name: /^I attest/ }).check()
      await page.getByRole('button', { name: 'Submit', exact: true, disabled: false }).waitFor()
    })

    let jobId
    await step(
      'Submitted: the page waits while Synapse validates the submission in an asynchronous job',
      async () => {
        const started = page.waitForResponse(r => /\/curation\/task\/\d+\/submission\/async\/start$/.test(r.url()))
        await page.getByRole('button', { name: 'Submit', exact: true }).click()
        const response = await started
        if (!response.ok()) throw new Error(`the submission's job did not start: ${response.status()}`)
        jobId = (await response.json()).token
        await page.locator('.MuiButton-loadingIndicator').waitFor({ timeout: 5_000 })
      },
      { settleMs: 0 },
    )

    const runState = page.getByTestId('task-run-state')
    const runOutcome = page.getByTestId('task-run-outcome')
    let runHeading
    await step('The job accepted the batch and started a run on rapid-intake, which the page opens', async () => {
      await page.getByRole('heading', { name: /^Run \d+$/ }).waitFor({ timeout: 120_000 })
      runHeading = await page.getByRole('heading', { name: /^Run \d+$/ }).textContent()
    })

    await step('The run COMPLETED, SUCCEEDED', async () => {
      await runState.filter({ hasText: /^Completed$/ }).waitFor({ timeout: 10 * 60_000 })
      const outcome = await runOutcome.textContent()
      if (outcome !== 'Succeeded') throw new Error(`the run's outcome is ${outcome}`)
    }, { fullPage: true })

    const runId = Number(/\d+/.exec(runHeading)[0])
    if (jobStates.at(-1) !== 'COMPLETE') throw new Error(`the page never saw the job complete: ${jobStates.join(', ')}`)
    await terminal(
      `GET /asynchronous/job/${jobId}, the submission's job, which the page polled ${jobStates.filter(s => s === 'PROCESSING').length} times PROCESSING, then COMPLETE: its response is run ${runId} of batch ${batch.batchId}`,
      `${GET} contributor /repo/v1/asynchronous/job/${jobId}`,
      { expect: new RegExp(`"jobState": "COMPLETE"[\\s\\S]*"runId": ${runId}`) },
    )
    await terminal(
      `GET /curation/task/${task.taskId}/run/${runId}: SUBMISSION by the contributor, run as the data manager, COMPLETED SUCCEEDED`,
      `${GET} contributor /repo/v1/curation/task/${task.taskId}/run/${runId}`,
      { expect: /"state": "COMPLETED"[\s\S]*"outcome": "SUCCEEDED"/ },
    )
  },
)
