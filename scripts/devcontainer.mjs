import { capture } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

const DIR = '/home/ec2-user/BryansGreatWorkspaceSc/Synapse-devcontainer'
const CLI = 'npx -y @devcontainers/cli@0.92.0'
const CONFIG = '--workspace-folder . --config .devcontainer/local-synapse-stack/devcontainer.json'
const inside = cmd => `${CLI} exec ${CONFIG} bash -lc '${cmd}' 2>&1 | grep -v '^\\['`

await capture(
  {
    slug: 'devcontainer',
    order: 5,
    title: 'The whole stack inside the local-synapse-stack devcontainer',
    summary: 'The local-synapse-stack devcontainer starts with its own Docker engine and every tool, holds no credentials of its own, refuses Synapse production and staging and instance metadata, and runs ./local/synapse up and verify inside the container.',
    proves: ['Sage-Bionetworks/Synapse-Repository-Services#5979'],
    role: null,
    repos: { 'Synapse-Repository-Services': DIR },
  },
  async ({ terminal }) => {
    await terminal('The devcontainer starts, and its Docker engine with it', `${CLI} up ${CONFIG} 2>&1 | grep -E "Docker [0-9]|outcome" | sed -E "s/\\"containerId\\":\\"[0-9a-f]+\\",//"`, { cwd: DIR, expect: /"outcome":"success"/ })
    await terminal(
      'Inside: the tools, and check.sh: no credentials, production, staging and instance metadata refused',
      inside('id -un; java -version 2>&1 | head -1; docker compose version; node --version; echo pnpm $(pnpm --version); python --version; gh --version | head -1; claude --version; echo; .devcontainer/local-synapse-stack/check.sh'),
      { cwd: DIR, expect: /OK: the tools run, no credentials/ },
    )
    await terminal('Inside: ./local/synapse up builds the checkout and starts the stack', inside('./local/synapse up 2>&1 | grep -E "==>|^  [A-Z][a-zA-Z ]+  |seeded" '), { cwd: DIR, expect: /seeded:/ })
    await terminal('Inside: ./local/synapse verify passes every check', inside('./local/synapse verify'), { cwd: DIR, expect: /no call reached real AWS/ })
  },
)
