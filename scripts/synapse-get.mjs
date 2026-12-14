// node synapse-get.mjs <role> <path>: prints the local Synapse's status and answer to a GET as a seeded user, never the token
import { API, users } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'
const [role, path] = process.argv.slice(2)
const response = await fetch(API + path, { headers: { Authorization: `Bearer ${users()[role].accessToken}` } })
const text = await response.text()
console.log(`HTTP ${response.status}`)
console.log(text ? JSON.stringify(JSON.parse(text), null, 2) : '')
