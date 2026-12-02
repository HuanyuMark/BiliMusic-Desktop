import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {isAbsolute, relative, resolve, sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parse} from 'acorn'

// Chromium 66 (car WebView) and Safari 13 parse ES2019 but not the ES2020
// syntax that matters here. `import.meta` is also ES2020 syntax, but both
// engines already support it in modules, so parse at 2020 and reject the
// constructs they actually lack. Vite's former esbuild pipeline downlevelled
// these; the Oxc minifier leaves them in place.
const LEGACY_TARGET_SYNTAX = {chrome66: 2020, safari13: 2020}

function unsupportedSyntax(node, found = []) {
  if (!node || typeof node !== 'object') return found
  if (Array.isArray(node)) {
    for (const child of node) unsupportedSyntax(child, found)
    return found
  }
  if (node.type === 'ChainExpression') found.push('optional chaining')
  if (node.type === 'LogicalExpression' && node.operator === '??') found.push('nullish coalescing')
  if (node.type === 'Literal' && typeof node.bigint === 'string') found.push('BigInt literal')
  for (const [key, value] of Object.entries(node)) {
    if (key !== 'loc') unsupportedSyntax(value, found)
  }
  return found
}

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
          const ast = parse(await readFile(path, 'utf8'), {ecmaVersion: syntaxVersion, sourceType: 'module'})
          const unsupported = [...new Set(unsupportedSyntax(ast))]
          if (unsupported.length) throw new Error(`uses ${unsupported.join(', ')}`)
        } catch (error) {
          throw new Error(`${name} contains syntax the ${target} WebView cannot parse: ${error.message}. ` + 'Check for syntax the Oxc minifier leaves in place, such as BigInt literals (use BigInt(0), not 0n), optional chaining or nullish coalescing.', {cause: error})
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
