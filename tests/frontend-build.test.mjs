import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'vitest'
import {verifyFrontendBuild} from '../scripts/verify-frontend-build.mjs'

test('frontend verification checks the edition, target and the bytes passed to the packager', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'bilimusic-frontend-build-'))
  t.onTestFinished(() => rm(directory, {recursive: true, force: true}))
  const manifest = {edition: 'standard', platform: 'android', target: 'chrome105', files: {}}
  await mkdir(join(directory, 'assets'))
  for (const file of ['index.html', 'boot.js', 'boot.css', 'assets/app.js']) {
    await writeFile(join(directory, file), file)
    manifest.files[file] = createHash('sha256').update(file).digest('hex')
  }
  const manifestPath = join(directory, 'frontend-build.json')
  await writeFile(manifestPath, JSON.stringify(manifest))
  assert.deepEqual(await verifyFrontendBuild(directory, 'standard', 'chrome105', 'android'), manifest)
  await assert.rejects(verifyFrontendBuild(directory, 'large-screen', 'chrome105'), /Unexpected frontend edition/)
  await assert.rejects(verifyFrontendBuild(directory, 'standard', 'chrome66'), /Unexpected Vite target/)
  await assert.rejects(verifyFrontendBuild(directory, 'standard', 'chrome105', 'windows'), /Unexpected frontend platform/)
  await writeFile(join(directory, 'boot.js'), 'changed')
  await assert.rejects(verifyFrontendBuild(directory, 'standard', 'chrome105'), /checksum mismatch for boot.js/)
  delete manifest.files['boot.js']
  await writeFile(manifestPath, JSON.stringify(manifest))
  await assert.rejects(verifyFrontendBuild(directory, 'standard', 'chrome105'), /Missing frontend asset boot.js/)
})

test('legacy targets reject syntax the Oxc minifier leaves in place', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'bilimusic-frontend-build-'))
  t.onTestFinished(() => rm(directory, {recursive: true, force: true}))
  await mkdir(join(directory, 'assets'))
  const manifest = {edition: 'standard', target: 'safari13', files: {}}
  const manifestPath = join(directory, 'frontend-build.json')
  const setBundle = async source => {
    await writeFile(join(directory, 'assets/app.js'), source)
    manifest.files['assets/app.js'] = createHash('sha256').update(source).digest('hex')
    await writeFile(manifestPath, JSON.stringify(manifest))
  }
  for (const file of ['index.html', 'boot.js', 'boot.css']) {
    await writeFile(join(directory, file), file)
    manifest.files[file] = createHash('sha256').update(file).digest('hex')
  }
  await setBundle('const low = 0n')
  await assert.rejects(verifyFrontendBuild(directory, 'standard', 'safari13'), /cannot parse: uses BigInt literal/)

  const unsupported = [
    ['const value = window?.foo', /cannot parse: uses optional chaining/],
    ['const value = window ?? {}', /cannot parse: uses nullish coalescing/]
  ]
  for (const [source, syntax] of unsupported) {
    await setBundle(source)
    await assert.rejects(verifyFrontendBuild(directory, 'standard', 'safari13'), syntax)
  }

  await setBundle('const low = BigInt(0)')
  await verifyFrontendBuild(directory, 'standard', 'safari13')
  await setBundle('const url = new URL("x", import.meta.url)')
  await verifyFrontendBuild(directory, 'standard', 'safari13')

  manifest.target = 'chrome91'
  await setBundle('const low = 0n')
  await verifyFrontendBuild(directory, 'standard', 'chrome91')
})
