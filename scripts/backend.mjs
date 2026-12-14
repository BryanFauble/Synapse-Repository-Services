import { capture } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

const W = '/home/ec2-user/BryansGreatWorkspaceSc'
const RAPID = `${W}/rapid/rapid-infra-gov`
const TOOLS = `source ${W}/rapid/.venv-gov-tools/bin/activate && export PATH="$HOME/.pulumi/bin:$PATH" SYNAPSE_LOCAL_RAPID=${RAPID} SYNAPSE_LOCAL_LAMBDA=1`
// check_no_token.py takes AWS from the environment: LocalStack's fake keys and endpoint, never the host's own
const LOCALSTACK = 'env -u AWS_PROFILE -u AWS_SESSION_TOKEN AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1 AWS_ENDPOINT_URL=http://localhost:4566'
const TESTER = `SYNAPSE_AUTH_TOKEN=$(python3 -c "import json; print(json.load(open('${W}/Synapse-local/local/.state/users.json'))['contributor']['accessToken'])")`
const only = process.argv[2]
const S = 'Sage-Bionetworks/Synapse-Repository-Services'
const R = 'Sage-Bionetworks-IT/rapid-infra'
const repos = {
  'Synapse-Repository-Services': `${W}/Synapse-local`,
  'rapid-infra': RAPID,
  'Synapse-Stack-Builder': `${W}/ssb-task-submission`,
}

if (!only || only === 'executor-runs-end-to-end') await capture(
  {
    slug: 'executor-runs-end-to-end',
    order: 10,
    title: 'A batch runs through rapid-infra\'s executors on the local stack',
    summary: 'verify runs the stack\'s checks, then rapid-infra\'s local mode: a contributor\'s asynchronous submission starts an intake run on the rapid-intake executor (LocalStack Lambda), which SUCCEEDS and chains a QC run on the Cirro stub, which SUCCEEDS too; then no token is left in any history, log, span, record or state.',
    proves: [`${S}#5951`, `${S}#5954`, `${S}#5956`, `${S}#5957`, `${S}#5958`, `${S}#5963`, `${S}#5975`, `${R}#65`, `${R}#68`, `${R}#72`, `${R}#73`, `${R}#81`, 'Sage-Bionetworks/Synapse-Stack-Builder#1009'],
    role: null,
    repos,
  },
  async ({ terminal }) => {
    await terminal('./local/synapse verify, with rapid-infra\'s local mode', `bash -c '${TOOLS} && ./local/synapse verify'`, { expect: /SUCCEEDED[\s\S]*SUCCEEDED/ })
    await terminal('No run token anywhere: tools/check_no_token.py --env local', `bash -c '${TOOLS} && cd ${RAPID} && ${TESTER} ${LOCALSTACK} python tools/check_no_token.py --env local'`, { expect: /^(?![\s\S]*amazonaws)/ })
  },
)

if (!only || only === 'governance-integration-tests') await capture(
  {
    slug: 'governance-integration-tests',
    order: 20,
    title: 'The executor and governance integration tests on the local stack',
    summary: 'ITCurationTaskRunTest and ITDelegatedClientAccessRequirementTest run against the local stack: an asynchronous submission through the intake and Cirro executors (registry, Upload Task consent, TaskRun, RFC 8693 exchange, status, completion, chain, run events), the exchange policy as ACT, a rejecting executor, ACT listing and cancelling runs, a traceparent, and a download under a delegated-client access requirement.',
    proves: [`${S}#5951`, `${S}#5952`, `${S}#5953`, `${S}#5954`, `${S}#5955`, `${S}#5956`, `${S}#5957`, `${S}#5958`, `${S}#5959`, `${S}#5960`, `${S}#5964`, `${S}#5965`, `${S}#5966`, `${S}#5969`, `${S}#5970`, `${S}#5972`, `${S}#5973`, `${S}#5974`, `${S}#5975`, `${S}#5977`],
    role: null,
    repos,
  },
  async ({ terminal }) => {
    await terminal(
      './local/synapse it -Dit.test=ITCurationTaskRunTest,ITDelegatedClientAccessRequirementTest',
      `./local/synapse it -Dit.test=ITCurationTaskRunTest,ITDelegatedClientAccessRequirementTest 2>&1 | grep -E "Tests run:|BUILD|Running org|FAIL|ERROR\\]" | tail -20`,
      { expect: /BUILD SUCCESS/ },
    )
  },
)
