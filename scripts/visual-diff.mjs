#!/usr/bin/env node
// Pixel-diff two screenshot directories. This is a regression check, not a
// byte comparison: PNG encoders can emit different bytes for the same pixels.
//
//   node scripts/visual-diff.mjs --before=before/ --after=after/
//   node scripts/visual-diff.mjs --before=a --after=b --masks=masks.json --max-ratio=0.001
//
// Options:
//   --before=        baseline directory (required)
//   --after=         new screenshots directory (required)
//   --out=           diff PNG directory, default artifacts/visual-diff
//   --threshold=     pixelmatch per-pixel threshold, default 0.1
//   --max-ratio=     allowed differing-pixel ratio per image, default 0
//   --masks=         JSON file mapping file name (or "*") to [[x,y,w,h], ...]
//
// Every baseline PNG must have an equally named file in --after. A missing
// file, a size change or a ratio above the limit fails the run. Masks are
// applied to both images, for covers, clocks, random recommendations and other
// regions that cannot be stable.
import {existsSync, mkdirSync, readFileSync, writeFileSync, globSync} from 'node:fs'
import {basename, dirname, join, relative, resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import pixelmatch from 'pixelmatch'
import {PNG} from 'pngjs'

export function readPng(buffer) {
  return PNG.sync.read(buffer)
}

export function maskRegion(image, [x, y, width, height]) {
  const left = Math.max(0, Math.floor(x))
  const top = Math.max(0, Math.floor(y))
  const right = Math.min(image.width, Math.ceil(x + width))
  const bottom = Math.min(image.height, Math.ceil(y + height))
  for (let row = top; row < bottom; row++) {
    for (let column = left; column < right; column++) {
      const offset = (row * image.width + column) * 4
      image.data[offset] = 0
      image.data[offset + 1] = 0
      image.data[offset + 2] = 0
      image.data[offset + 3] = 0
    }
  }
}

export function diffImages(beforeBuffer, afterBuffer, {threshold = 0.1, masks = []} = {}) {
  const before = readPng(beforeBuffer)
  const after = readPng(afterBuffer)
  if (before.width !== after.width || before.height !== after.height) {
    throw new Error(`size changed: ${before.width}x${before.height} -> ${after.width}x${after.height}`)
  }
  for (const mask of masks) {
    maskRegion(before, mask)
    maskRegion(after, mask)
  }
  const diff = new PNG({width: before.width, height: before.height})
  const diffCount = pixelmatch(before.data, after.data, diff.data, before.width, before.height, {
    threshold,
    includeAA: false
  })
  return {
    width: before.width,
    height: before.height,
    diffCount,
    ratio: diffCount / (before.width * before.height),
    diffBuffer: PNG.sync.write(diff)
  }
}

function masksFor(name, masks) {
  return [...(masks['*'] ?? []), ...(masks[name] ?? [])]
}

export function compareDirectories(beforeDir, afterDir, {outDir, threshold = 0.1, maxRatio = 0, masks = {}} = {}) {
  const beforeRoot = resolve(beforeDir)
  const afterRoot = resolve(afterDir)
  const files = globSync('**/*.png', {cwd: beforeRoot}).sort()
  const results = []
  for (const file of files) {
    const afterPath = join(afterRoot, file)
    if (!existsSync(afterPath)) {
      results.push({file, ok: false, detail: 'missing in --after'})
      continue
    }
    try {
      const result = diffImages(readFileSync(join(beforeRoot, file)), readFileSync(afterPath), {
        threshold,
        masks: masksFor(file.split('\\').join('/'), masks)
      })
      const ok = result.ratio <= maxRatio
      const diffFile = join(outDir, file)
      mkdirSync(dirname(diffFile), {recursive: true})
      writeFileSync(diffFile, result.diffBuffer)
      results.push({
        file,
        ok,
        ratio: result.ratio,
        diffCount: result.diffCount,
        size: `${result.width}x${result.height}`,
        diffFile
      })
    } catch (error) {
      results.push({file, ok: false, detail: error.message})
    }
  }
  const extra = globSync('**/*.png', {cwd: afterRoot}).filter(file => !files.includes(file))
  return {results, extra, ok: results.every(result => result.ok) && extra.length === 0}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const value = name => args.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3)
  const before = value('before')
  const after = value('after')
  if (!before || !after) {
    console.error('usage: node scripts/visual-diff.mjs --before=<dir> --after=<dir> [--out=<dir>] [--masks=<json>]')
    process.exit(1)
  }
  const masks = value('masks') ? JSON.parse(readFileSync(value('masks'), 'utf8')) : {}
  const outDir = resolve(value('out') || 'artifacts/visual-diff')
  mkdirSync(outDir, {recursive: true})
  const {results, extra, ok} = compareDirectories(before, after, {
    outDir,
    threshold: Number(value('threshold')) || 0.1,
    maxRatio: Number(value('max-ratio')) || 0,
    masks
  })
  for (const result of results) {
    const status = result.ok ? 'PASS' : 'FAIL'
    const detail = result.detail || `${result.ratio === undefined ? '' : (result.ratio * 100).toFixed(3) + '%'} (${result.diffCount} px, ${result.size})`
    console.log(`${status}  ${result.file}  ${detail}`)
  }
  for (const file of extra) console.log(`FAIL  ${file}  only in --after`)
  console.log(`\n${results.filter(result => result.ok).length}/${results.length} images within ${value('max-ratio') || 0} (diffs: ${relative(process.cwd(), outDir) || basename(outDir)})`)
  process.exit(ok ? 0 : 1)
}
