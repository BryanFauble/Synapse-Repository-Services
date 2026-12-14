import { capture, api, storyUrl, users } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'
import { FEATURES, GET, M, S, card, latestCaptureTask, open, repos, state } from './rapid-local.mjs'

const token = users().dataManager.accessToken
const task = await latestCaptureTask()
const { page: runs } = await api('POST', `/repo/v1/curation/task/${task.taskId}/run/list`, { token, body: {} })
const run = runs.find(r => r.outcome === 'SUCCEEDED')
if (!run) throw new Error(`task ${task.taskId} has no SUCCEEDED run; run contributor-async-submission.mjs first`)
const qcName = task.taskProperties.nextTaskTemplate.dataType
  .replace('${sourceId}', task.taskProperties.sourceId)
  .replace('${batchId}', run.batchId)

await capture(
  {
    slug: 'task-runs-and-chain',
    order: 110,
    title: "A task's run history, and the chained QC run",
    summary: `The data manager opens the run history of the Upload Task ${task.taskId} (${task.dataType}) and its SUCCEEDED run ${run.runId}, then the QC task ${qcName} that run created from the task's next-task template, and that task's run on the Cirro stub, which names run ${run.runId} as its input and SUCCEEDS.`,
    proves: [`${M}#3603`, `${S}#5958`, `${S}#5960`],
    role: 'dataManager',
    features: FEATURES,
    repos,
  },
  async ({ page, step, terminal }) => {
    const runState = page.getByTestId('task-run-state')
    const runOutcome = page.getByTestId('task-run-outcome')
    const succeeded = async () => {
      await runState.filter({ hasText: /^Completed$/ }).waitFor({ timeout: 5 * 60_000 })
      const outcome = await runOutcome.textContent()
      if (outcome !== 'Succeeded') throw new Error(`the run's outcome is ${outcome}`)
    }

    await step(`The RAPID project's tasks: the Upload Task ${task.dataType} and the QC task ${qcName} its run ${run.runId} created`, async () => {
      await open(page, storyUrl('synapse-entity-metadatatasktable--demo', { projectId: state.projectId }))
      await card(page, qcName).waitFor({ timeout: 60_000 })
      await card(page, task.dataType).scrollIntoViewIfNeeded()
      await card(page, qcName).scrollIntoViewIfNeeded()
    })

    await step(`Task ${task.taskId}'s run history: ${runs.length} runs, each a submission by @${users().contributor.userName}, COMPLETED SUCCEEDED`, async () => {
      await card(page, task.dataType).getByRole('button', { name: 'View Runs' }).click()
      await page.getByRole('link', { name: String(run.runId), exact: true }).waitFor({ timeout: 30_000 })
      const rows = await page.getByRole('row').count()
      // The header row and one row per run
      if (rows !== runs.length + 1) throw new Error(`the run history shows ${rows - 1} runs, not ${runs.length}`)
      if (runs.some(r => r.trigger !== 'SUBMISSION' || r.outcome !== 'SUCCEEDED')) throw new Error('not every run is a SUCCEEDED submission')
      await page.getByText('Succeeded').nth(runs.length - 1).waitFor()
    })

    await step(`Run ${run.runId}'s detail: batch ${run.batchId}, COMPLETED SUCCEEDED, with its events`, async () => {
      await page.getByRole('link', { name: String(run.runId), exact: true }).click()
      await page.getByRole('heading', { name: `Run ${run.runId}` }).waitFor()
      await page.getByText(run.batchId, { exact: true }).waitFor()
      await succeeded()
    }, { fullPage: true })

    await step(`The chained QC task ${qcName}'s run history: one run, triggered when its input run completed`, async () => {
      await open(page, storyUrl('synapse-entity-metadatatasktable--demo', { projectId: state.projectId }))
      await card(page, qcName).getByRole('button', { name: 'View Runs' }).click({ timeout: 60_000 })
      await page.getByRole('row').nth(1).waitFor({ timeout: 30_000 })
      const rows = await page.getByRole('row').count()
      if (rows !== 2) throw new Error(`the QC task shows ${rows - 1} runs`)
    })

    let qcRunId
    await step(`The QC run's detail: its input is run ${run.runId} of task ${task.taskId}, and it COMPLETED SUCCEEDED`, async () => {
      await page.getByRole('row').nth(1).getByRole('link').click()
      const heading = await page.getByRole('heading', { name: /^Run \d+$/ }).textContent({ timeout: 30_000 })
      qcRunId = Number(/\d+/.exec(heading)[0])
      await page.getByRole('link', { name: `Task ${task.taskId}`, exact: true }).waitFor()
      await page.getByRole('link', { name: `Run ${run.runId}`, exact: true }).waitFor()
      await succeeded()
    }, { fullPage: true })

    const { page: tasks } = await api('POST', '/repo/v1/curation/task/list', { token, body: { projectId: state.projectId } })
    const qc = tasks.find(t => t.dataType === qcName)
    await terminal(
      `GET /curation/task/${qc.taskId}: the QC task, an External Execution task on cirro-qc-stub whose input is task ${task.taskId}'s run ${run.runId}`,
      `${GET} dataManager /repo/v1/curation/task/${qc.taskId}`,
      { expect: new RegExp(`"inputTaskId": ${task.taskId}[\\s\\S]*"inputRunId": ${run.runId}|"inputRunId": ${run.runId}[\\s\\S]*"inputTaskId": ${task.taskId}`) },
    )
    await terminal(
      `GET /curation/task/${qc.taskId}/run/${qcRunId}: the QC run, COMPLETED SUCCEEDED`,
      `${GET} dataManager /repo/v1/curation/task/${qc.taskId}/run/${qcRunId}`,
      { expect: /"state": "COMPLETED"[\s\S]*"outcome": "SUCCEEDED"/ },
    )
  },
)
