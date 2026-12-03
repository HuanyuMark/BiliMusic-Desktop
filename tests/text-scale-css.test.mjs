import {test} from 'vitest'
import assert from 'node:assert/strict'
import {readFileSync, globSync} from 'node:fs'

// Lyric lines, their translations, floating lyric lines and their preview keep
// their own size controls; everything else must use a typography token.
const excluded = /(^|[\s,>+~])\.(lyrics-scroll|lyric-secondary|floating-lyric-line|floating-settings-preview|large-lyric-line)\b/
const allowed = [
  /^var\(--text-[\w-]+\)$/, // token
  /^calc\(-?[\d.]+rem \* var\(--text-scale, 1\)\)$/, // rem scaled by the user setting
  /^clamp\(calc\([^)]* \* var\(--text-scale, 1\)\), calc\([^)]* \* var\(--text-scale, 1\)\), calc\([^)]* \* var\(--text-scale, 1\)\)\)$/, // scale each clamp bound so engines without clamp() still drop the declaration
  /^calc\([\d.]+px \* var\(--large-scale\)\)$/, // car root size, intentionally outside the text scale
  /^var\(--plugin-[\w-]+\)$/, // plugin-supplied typography variables
  /^inherit$/,
  /^0$/,
  /^[\d.]+em$/, // em follows the parent, which already scales
  /^var\(--(?:floating|preview)-font-size(?:,[^)]*|)\)$/
]

const css = globSync('src/**/*.css').map(file => ({file, source: readFileSync(file, 'utf8')}))

function selectorAt(source, index) {
  const open = source.lastIndexOf('{', index)
  if (open < 0) return ''
  const previous = source.lastIndexOf('}', open - 1)
  return source.slice(previous + 1, open).trim()
}

test('every font-size either uses a typography token or an excluded control', () => {
  const offenders = []
  for (const {file, source} of css) {
    // A declaration is preceded by `{` or `;`. The clamp guard's condition is
    // written as `@supports (font-size: clamp(...))`, so it never matches.
    for (const match of source.matchAll(/[;{]font-size\s*:\s*([^;}]+)/g)) {
      const value = match[1].replace(/!important\s*$/, '').trim()
      const selector = selectorAt(source, match.index)
      if (excluded.test(selector)) continue
      if (allowed.some(pattern => pattern.test(value))) continue
      offenders.push(`${file}: ${selector} { font-size: ${value} }`)
    }
  }
  assert.deepEqual(offenders, [], '新增字号请使用 --text-* token；歌词/悬浮歌词正文需加入排除列表')
})

test('plugin font-size tokens accept an optional fallback and reject malformed values', () => {
  const pattern = allowed[8]
  assert.match('var(--floating-font-size)', pattern)
  assert.match('var(--preview-font-size, 12px)', pattern)
  assert.doesNotMatch('var(--floating-font-size,', pattern)
  assert.doesNotMatch('var(--other-font-size)', pattern)
  // Long fallback values must stay linear instead of backtracking.
  assert.match(`var(--preview-font-size, ${'x'.repeat(50000)})`, pattern)
})

test('the font shorthand no longer hides a raw size', () => {
  const offenders = []
  for (const {file, source} of css) {
    for (const match of source.matchAll(/[;{]font\s*:\s*([^;}]+)/g)) {
      if (match[1].includes('px') || match[1].includes('clamp(')) offenders.push(`${file}: font: ${match[1].trim()}`)
    }
  }
  assert.deepEqual(offenders, [])
})

test('every referenced typography token is defined', () => {
  const defined = new Set(css.flatMap(({source}) => [...source.matchAll(/(--text-[\w-]+)\s*:/g)].map(match => match[1])))
  const referenced = new Set(css.flatMap(({source}) => [...source.matchAll(/var\((--text-[\w-]+)\)/g)].map(match => match[1])))
  const missing = [...referenced].filter(token => !defined.has(token))
  assert.deepEqual(missing, [], '在 src/styles/global.css 的 :root 中补上缺失的 token')
  assert.ok(
    css.some(({source}) => /(^|[;{\s])--text-scale\s*:/.test(source)),
    '--text-scale must be defined for the fallback'
  )
})
