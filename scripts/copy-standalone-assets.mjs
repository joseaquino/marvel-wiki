import { cpSync } from 'node:fs'

// Next emits the server and traced dependencies separately from static assets.
for (const dir of ['public', '.next/static']) {
  cpSync(dir, `.next/standalone/${dir}`, { recursive: true })
}
