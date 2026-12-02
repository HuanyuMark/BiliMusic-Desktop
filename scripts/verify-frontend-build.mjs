import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {isAbsolute, relative, resolve, sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parse} from 'acorn'

// Chromium 66 (car WebView) and Safari 13 parse ES2019 but not the ES2020
// BigInt literals that Vite's former esbuild pipeline used to downlevel. Oxc,
// the Vite 8 minifier, leaves those literals in place, so validate the shipped
// bytes at the syntax level the configured target actually supports.
const LEGACY_TARGET_SYNTAX = {chrome66: 2019, safari13: 2019}

export async function verifyFrontendBuild(directory, edition, target, platform) {
  assert.ok(directory && edition && target, 'Expected output directory, edition and frontend target')
  const root = resolve(directory)
  const manifest = JSON.parse(await readFile(resolve(root, 'frontend-build.json'), 'utf8'))
  assert.equal(manifest.edition, edition, 'Unexpected frontend edition')
  assert.equal(manifest.target, target, 'Unexpected Vite target')
  if (platform) assert.equal(manifest.platform, platform, 'Unexpected frontend platform')
  for (const required of ['index.html', 'boot.js', 'boot.css']) {
    assert.ok(Object.hasOwn(manifest.files, required), `Missing frontend asset ${required}`)
  }
  assert.ok(
    Object.keys(manifest.files).some(name => /^assets\/.+\.js$/.test(name)),
    'Missing application bundle'
  )
  await Promise.all(
    Object.entries(manifest.files).map(async ([name, expected]) => {
      const path = resolve(root, name)
      const within = relative(root, path)
      assert.ok(within && !isAbsolute(within) && within !== '..' && !within.startsWith('..' + sep), `Invalid asset path ${name}`)
      const actual = createHash('sha256')
        .update(await readFile(path))
        .digest('hex')
      assert.equal(actual, expected, `Frontend asset checksum mismatch for ${name}`)
      const syntaxVersion = LEGACY_TARGET_SYNTAX[target]
      if (syntaxVersion && name.endsWith('.js')) {
        try {
          parse(await readFile(path, 'utf8'), {ecmaVersion: syntaxVersion, sourceType: 'module'})
        } catch (error) {
          throw new Error(`${name} is not valid ECMAScript ${syntaxVersion}, which ${target} requires: ${error.message}. ` + 'Check for syntax the Oxc minifier leaves in place, such as BigInt literals (use BigInt(0), not 0n).', {cause: error})
        }
      }
    })
  )
  return manifest
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const {edition, platform, target, files} = await verifyFrontendBuild(...process.argv.slice(2))
  console.log(`${edition} · ${platform} · ${target} · ${Object.keys(files).length} assets verified`)
}
