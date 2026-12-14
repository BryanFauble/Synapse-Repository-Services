// What the data-manager and contributor captures share: rapid-infra's local state, the PRs they prove, and the
// executor screens' feature flags.
import fs from 'node:fs'
import { api, users } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

const W = '/home/ec2-user/BryansGreatWorkspaceSc'
export const RAPID = `${W}/rapid/rapid-infra-gov`
export const S = 'Sage-Bionetworks/Synapse-Repository-Services'
export const M = 'Sage-Bionetworks/synapse-web-monorepo'
export const R = 'Sage-Bionetworks-IT/rapid-infra'
export const repos = {
  'Synapse-Repository-Services': `${W}/Synapse-local`,
  'synapse-web-monorepo': `${W}/synapse-web-monorepo-PLFM-10220`,
  'rapid-infra': RAPID,
}
export const FEATURES = ['CURATION_TASK_EXECUTORS', 'CURATION_TASK_PAGE_SHOW_NEW_TASK_BUTTON']
// Prints a GET of the local Synapse as a seeded user, for a capture's terminal step: `node synapse-get.mjs <role> <path>`
export const GET = `node ${W}/captures/poc/scripts/synapse-get.mjs`

// rapid-infra's local state holds tokens: only its IDs leave this module
const { users: _users, clients: _clients, ...state } = JSON.parse(fs.readFileSync(`${RAPID}/.local/state.json`, 'utf8'))
export { state }

export const field = (page, label) => page.getByRole('textbox', { name: new RegExp(`^${label}`) })
export const card = (page, text) => page.locator('.MuiCard-root', { hasText: text })
// Story pages compile on first visit, which can take Storybook's dev server a while
export const open = (page, url) => page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120_000 })

/** The newest Upload Task that upload-task-with-contacts made on the RAPID project. */
export async function latestCaptureTask() {
  const { page } = await api('POST', '/repo/v1/curation/task/list', {
    token: users().dataManager.accessToken,
    body: { projectId: state.projectId },
  })
  const task = page.filter(t => t.dataType.startsWith('upload:capture-')).sort((a, b) => b.taskId - a.taskId)[0]
  if (!task) throw new Error('no upload:capture- task on the project; run upload-task-with-contacts.mjs first')
  return task
}

/** Scrolls the page so the element sits near the top, with room above it for its label. */
export const scrollTo = (locator, above = 120) =>
  locator.evaluate((el, a) => {
    el.scrollIntoView({ block: 'start' })
    window.scrollBy(0, -a)
  }, above)
