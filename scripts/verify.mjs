import { capture } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'

await capture(
  {
    slug: 'verify',
    order: 10,
    title: 'The stack proves itself: ./local/synapse verify',
    summary: 'verify checks a file through LocalStack S3, a table through the workers, every queue, the web client, the sign-in app, a Lambda round trip, and that no call reached real AWS.',
    proves: [
      'Sage-Bionetworks/Synapse-Repository-Services#5948',
      'Sage-Bionetworks/Synapse-Repository-Services#5949',
      'Sage-Bionetworks/Synapse-Repository-Services#5950',
      'Sage-Bionetworks/Synapse-Repository-Services#5961',
      'Sage-Bionetworks/Synapse-Repository-Services#5962',
    ],
    role: null,
  },
  async ({ terminal }) => {
    await terminal('./local/synapse status', './local/synapse status')
    await terminal('./local/synapse verify passes every check', './local/synapse verify', { expect: /no call reached real AWS/ })
  },
)
