import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const patchDir = path.join(rootDir, 'patches')
const targetDir = path.join(
  rootDir,
  'node_modules',
  '@capacitor',
  'local-notifications',
  'android',
  'src',
  'main',
  'java',
  'com',
  'capacitorjs',
  'plugins',
  'localnotifications'
)

const files = [
  'LocalNotificationManager.java',
  'TimedNotificationPublisher.java',
]

if (!fs.existsSync(patchDir) || !fs.existsSync(targetDir)) {
  process.exit(0)
}

for (const file of files) {
  const src = path.join(patchDir, file)
  const dest = path.join(targetDir, file)
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest)
  }
}
