import {test} from 'vitest'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {build} from 'esbuild'
import {parse} from 'parse5'

function inlineScript(html) {
  const queue = [parse(html)]
  while (queue.length) {
    const node = queue.shift()
    if (node.tagName === 'script' && !node.attrs?.some(attr => attr.name === 'src')) {
      return node.childNodes?.find(child => child.nodeName === '#text')?.value
    }
    if (node.childNodes) queue.push(...node.childNodes)
  }
  return undefined
}

const code = (await build({entryPoints: ['src/domain/textScale.ts'], bundle: true, write: false, format: 'esm'})).outputFiles[0].text
const {clampTextScale, parseTextScale, TEXT_SCALE_DEFAULT, TEXT_SCALE_SAFETY_MAX, TEXT_SCALE_SLIDER_MAX, textScaleCssValue, textScaleFromInput, textScaleHint, textScaleShowsInput, textScaleSliderValue} = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)

test('stored values parse to integers within the safety range', () => {
  assert.equal(parseTextScale(null), TEXT_SCALE_DEFAULT)
  assert.equal(parseTextScale(''), TEXT_SCALE_DEFAULT)
  assert.equal(parseTextScale('   '), TEXT_SCALE_DEFAULT)
  assert.equal(parseTextScale('abc'), TEXT_SCALE_DEFAULT)
  assert.equal(parseTextScale('120'), 120)
  assert.equal(parseTextScale('120.6'), 121)
  assert.equal(parseTextScale('30'), 50)
  assert.equal(parseTextScale('5000'), TEXT_SCALE_SAFETY_MAX)
})

test('the numeric draft rejects empty or non-numeric input', () => {
  assert.equal(textScaleFromInput(''), undefined)
  assert.equal(textScaleFromInput('  '), undefined)
  assert.equal(textScaleFromInput('1e'), undefined)
  assert.equal(textScaleFromInput('200'), 200)
  assert.equal(textScaleFromInput(' 80 '), 80)
  assert.equal(textScaleFromInput('10'), 50)
})

test('the slider pins at 150% while the input takes over', () => {
  assert.equal(textScaleSliderValue(100), 100)
  assert.equal(textScaleSliderValue(150), 150)
  assert.equal(textScaleSliderValue(151), TEXT_SCALE_SLIDER_MAX)
  assert.equal(textScaleSliderValue(400), TEXT_SCALE_SLIDER_MAX)
  assert.equal(textScaleShowsInput(149), false)
  assert.equal(textScaleShowsInput(150), true)
  assert.equal(textScaleShowsInput(200), true)
  assert.equal(textScaleHint(150), undefined)
  assert.match(textScaleHint(151), /150%/)
  assert.equal(textScaleCssValue(100), '1')
  assert.equal(textScaleCssValue(150), '1.5')
  assert.equal(clampTextScale(Number.NaN), TEXT_SCALE_DEFAULT)
})

test('boot.js applies the same scale as the domain parser', () => {
  const source = readFileSync(new URL('../public/boot.js', import.meta.url), 'utf8')
  for (const stored of [null, '', 'abc', '120', '120.6', '30', '5000', '150', '200']) {
    const applied = []
    const sandbox = {
      localStorage: {getItem: () => stored},
      document: {
        documentElement: {dataset: {}, style: {setProperty: (_name, value) => applied.push(value)}},
        addEventListener: () => {},
        querySelector: () => null
      },
      window: {},
      isFinite,
      Number,
      Math,
      String,
      console
    }
    vm.runInNewContext(source, sandbox)
    assert.equal(applied[applied.length - 1], textScaleCssValue(parseTextScale(stored)), `stored value ${JSON.stringify(stored)}`)
  }
})

test('the car entry pre-paint script applies the same scale', () => {
  const html = readFileSync(new URL('../large-screen.html', import.meta.url), 'utf8')
  const source = inlineScript(html)
  assert.ok(source, 'large-screen.html must pre-set --text-scale')
  for (const stored of [null, '', 'abc', '120', '30', '5000']) {
    const applied = []
    vm.runInNewContext(source, {
      localStorage: {getItem: () => stored},
      document: {documentElement: {style: {setProperty: (_name, value) => applied.push(value)}}},
      isFinite,
      Number,
      Math,
      String
    })
    assert.equal(applied[0], textScaleCssValue(parseTextScale(stored)), `stored value ${JSON.stringify(stored)}`)
  }
})
