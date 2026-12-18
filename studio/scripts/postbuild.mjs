import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const distDir = path.join(root, 'dist')

for (const filename of ['_redirects', '.htaccess']) {
  const srcFile = path.join(root, 'static', filename)
  const dstFile = path.join(distDir, filename)
  if (fs.existsSync(srcFile) && fs.existsSync(distDir)) {
    fs.copyFileSync(srcFile, dstFile)
    console.log(`Copied ${filename} -> dist/${filename}`)
  }
}
