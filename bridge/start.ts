import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Auth } from './auth.ts'
import { bridge } from './server.ts'

const origin = 'http://127.0.0.1:5174'
const launch = randomBytes(32).toString('hex')
const server = bridge(new Auth(origin + '/auth/callback'), origin, launch)
server.on('error', () => {
  console.error('Cannot start the tutor on 127.0.0.1:5174. Check for an existing instance.')
  process.exitCode = 1
})
server.listen(5174, '127.0.0.1', () => {
  // Only a browser launched by this OS user can pair. No tokens in command arguments or URLs.
  const dir = mkdtempSync(join(tmpdir(), 'factory-'))
  const file = join(dir, 'launch.html')
  const cleanup = () => rmSync(dir, { recursive: true, force: true })
  process.on('exit', cleanup)
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit())
  writeFileSync(file, '<meta name="referrer" content="no-referrer"><form method="post" action="' +
    origin + '/pair"><input type="hidden" name="pair" value="' + launch + '"></form><script>document.forms[0].submit()</script>',
    { mode: 0o600 })
  setTimeout(cleanup, 30000).unref()
  execFile(process.platform === 'darwin' ? 'open' : 'xdg-open', [file], (error) => {
    if (error) console.error('Could not open the default browser. Stop and restart with a desktop browser available.')
  })
  console.log('Opening the synthetic Factory on ' + origin + '. Stop with Control-C.')
})
