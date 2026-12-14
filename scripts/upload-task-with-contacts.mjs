import { capture, api, storyUrl } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'
import { FEATURES, GET, M, S, card, field, open, repos, scrollTo, state } from './rapid-local.mjs'

const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')
const taskName = `upload:capture-${stamp}`
const HEARTBEAT_SECONDS = '1800'

await capture(
  {
    slug: 'upload-task-with-contacts',
    order: 90,
    title: 'A data manager saves an Upload Task with its heartbeat and error contact',
    summary:
      "The data manager fills in a new Upload Task on the RAPID project in synapse-react-client's Upload Task form: the rapid-intake executor, whose registration and scopes the form previews, a heartbeat timeout, an error contact and a chained QC task on the Cirro stub, consents to the executors acting as them, and saves. The saved task reopens with the same values, and the REST API returns them.",
    proves: [`${M}#3602`, `${M}#3617`, `${S}#5952`, `${S}#5970`, `${S}#5971`],
    role: 'dataManager',
    features: FEATURES,
    repos,
  },
  async ({ page, step, terminal, users }) => {
    const { act } = users
    const { intake, cirro } = state.executors
    // The seeded task holds the project's source and the storage location the intake registers files in
    const { taskProperties: seeded } = await api('GET', `/repo/v1/curation/task/${state.uploadTaskId}`, {
      token: users.dataManager.accessToken,
    })

    await step(`The Upload Task form on the RAPID project ${state.projectId}: the task ${taskName}, its assignee @${users.contributor.userName}, source and storage location`, async () => {
      await open(page, storyUrl('synapse-entity-metadatatasktable--create-upload-task', { projectId: state.projectId }))
      await field(page, 'Task Name').fill(taskName)
      await field(page, 'Instructions').fill('Upload a batch with STS credentials from the sts folder, then submit its sidecar.')
      await page.locator('#create-task-assignee').fill(users.contributor.userName)
      await page.getByRole('option', { name: new RegExp(users.contributor.userName) }).click()
      await field(page, 'Source ID').fill(seeded.sourceId)
      await field(page, 'Data Storage Location ID').fill(String(seeded.dataStorageLocationId))
      await page.getByText(`@${users.contributor.userName}`).first().waitFor()
      await page.evaluate(() => window.scrollTo(0, 0))
    })

    await step(`Its data, submissions and report folders, the sidecar schema, and the executor ${intake.executorId}, previewed with its scopes`, async () => {
      await field(page, 'Data Folder').fill(state.folders.data)
      await field(page, 'Submissions Folder').fill(state.folders.submissions)
      await field(page, 'Report Folder').fill(state.folders.reports)
      await field(page, 'Sidecar Schema').fill(state.sidecarSchemaId)
      await field(page, 'Executor ID').fill(intake.executorId)
      await page.getByText(intake.description, { exact: true }).waitFor()
      await scrollTo(field(page, 'Data Folder'), 90)
    })

    await step(`A heartbeat timeout of ${HEARTBEAT_SECONDS} seconds, @${act.userName} as error contact, and a chained QC task on ${cirro.executorId}`, async () => {
      await field(page, 'Heartbeat Timeout').fill(HEARTBEAT_SECONDS)
      await page.locator('#upload-task-error-contact').fill(act.userName)
      await page.getByRole('option', { name: new RegExp(act.userName) }).click()
      await page.getByRole('checkbox', { name: 'Create a next task each time a run succeeds' }).check()
      await field(page, 'Next Task Name').fill('qc:${sourceId}:${batchId}')
      await field(page, 'Next Task Executor ID').fill(cirro.executorId)
      await page.getByText(cirro.description, { exact: true }).waitFor()
      await scrollTo(field(page, 'Heartbeat Timeout'), 110)
    })

    await step('The data manager consents to the executors acting as them, and Create is enabled', async () => {
      await page.getByRole('checkbox', { name: /^I consent to/ }).check()
      await page.getByRole('button', { name: 'Create', exact: true, disabled: false }).waitFor()
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    })

    let taskId
    await step('Saved: the confirmation names the new task', async () => {
      await page.getByRole('button', { name: 'Create', exact: true }).click()
      const text = await page.getByText(/^Task ID: \d+$/).textContent({ timeout: 30_000 })
      taskId = Number(/\d+/.exec(text)[0])
    })

    await step('Back to All Tasks: the new task in the RAPID project\'s task list', async () => {
      await page.getByRole('button', { name: 'Back to All Tasks' }).click()
      await card(page, taskName).waitFor({ timeout: 30_000 })
      await card(page, taskName).scrollIntoViewIfNeeded()
    })

    await step(`The task's settings open its Edit Task page, loaded from the server`, async () => {
      await card(page, taskName).getByRole('button', { name: 'Task settings' }).click()
      await page.getByRole('heading', { name: 'Edit Task' }).waitFor({ timeout: 30_000 })
      await page.getByText(`@${act.userName}`).first().waitFor()
      if ((await field(page, 'Task Name').inputValue()) !== taskName) throw new Error('the edit page names another task')
      await page.evaluate(() => window.scrollTo(0, 0))
    })

    await step(`The saved task keeps its executor, its ${HEARTBEAT_SECONDS}-second heartbeat and @${act.userName} as error contact`, async () => {
      const heartbeat = await field(page, 'Heartbeat Timeout').inputValue()
      if (heartbeat !== HEARTBEAT_SECONDS) throw new Error(`the edit page shows heartbeat ${heartbeat}`)
      if ((await field(page, 'Executor ID').inputValue()) !== intake.executorId) throw new Error('the edit page lost the executor')
      await page.getByText(intake.description, { exact: true }).waitFor()
      await scrollTo(field(page, 'Executor ID'), 110)
    })

    const saved = await api('GET', `/repo/v1/curation/task/${taskId}`, { token: users.dataManager.accessToken })
    const p = saved.taskProperties
    const expected = {
      dataType: taskName,
      executorId: intake.executorId,
      heartbeatSeconds: Number(HEARTBEAT_SECONDS),
      onErrorNotifyPrincipalId: String(act.userId),
      runAsPrincipalId: Number(users.dataManager.userId),
      nextTaskExecutorId: cirro.executorId,
    }
    const actual = {
      dataType: saved.dataType,
      executorId: p.executorId,
      heartbeatSeconds: p.heartbeatSeconds,
      onErrorNotifyPrincipalId: String(p.onErrorNotifyPrincipalId),
      runAsPrincipalId: p.runAsPrincipalId,
      nextTaskExecutorId: p.nextTaskTemplate?.executorId,
    }
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(`the saved task holds ${JSON.stringify(actual)}, not ${JSON.stringify(expected)}`)
    }
    await terminal(
      `The REST API returns task ${taskId} with heartbeatSeconds ${HEARTBEAT_SECONDS}, onErrorNotifyPrincipalId ${act.userId} (${act.userName}) and runAsPrincipalId ${users.dataManager.userId}`,
      `${GET} dataManager /repo/v1/curation/task/${taskId}`,
      { expect: new RegExp(`"heartbeatSeconds": ${HEARTBEAT_SECONDS}`) },
    )
  },
)
