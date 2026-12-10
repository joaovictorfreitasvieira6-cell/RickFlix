// Starts the API server and the site together. Stops both when one of them exits or on Ctrl+C.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

if (!existsSync('server/.env')) {
  console.error(
    'Falta server/.env. Copie server/.env.example para server/.env e defina INVITE_CODE (veja server/README.md).',
  )
  process.exit(1)
}

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const children = [
  spawn(npm, ['--prefix', 'server', 'run', 'dev'], { stdio: 'inherit', shell: process.platform === 'win32' }),
  spawn(npm, ['run', 'dev'], { stdio: 'inherit', shell: process.platform === 'win32' }),
]

const stopAll = () => {
  for (const child of children) child.kill()
}
for (const child of children)
  child.on('exit', () => {
    stopAll()
    process.exitCode = 0
  })
process.on('SIGINT', () => {
  stopAll()
  process.exit(0)
})
