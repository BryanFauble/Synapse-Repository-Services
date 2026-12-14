import { capture } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

await capture(
  {
    slug: 'python-client',
    order: 20,
    title: 'synapseclient against the local stack',
    summary: 'synapseclient, pointed at the stack with configPath, signs in, creates a project, uploads a file to LocalStack S3 and downloads it.',
    proves: ['Sage-Bionetworks/Synapse-Repository-Services#5949'],
    role: null,
  },
  async ({ terminal }) => {
    await terminal(
      'A synapseclient session: sign in, project, upload, download',
      `python3 ${import.meta.dirname}/python-client.py`,
      { expect: /repoEndpoint: http:\/\/localhost:8080[\s\S]*sample,value/ },
    )
  },
)
