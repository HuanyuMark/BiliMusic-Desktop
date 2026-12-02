import test from 'node:test'
import assert from 'node:assert/strict'
import {PNG} from 'pngjs'
import {diffImages} from '../scripts/visual-diff.mjs'

function image(width, height, pixel = () => [0, 0, 0, 255]) {
  const png = new PNG({width, height})
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixel(x, y)
      const offset = (y * width + x) * 4
      png.data[offset] = r
      png.data[offset + 1] = g
      png.data[offset + 2] = b
      png.data[offset + 3] = a
    }
  }
  return PNG.sync.write(png)
}

test('pixel diff counts pixels, not PNG bytes', () => {
  const before = image(20, 20)
  const after = image(20, 20, (x, y) => (x === 0 && y === 0 ? [255, 255, 255, 255] : [0, 0, 0, 255]))
  const result = diffImages(before, after)
  assert.equal(result.diffCount, 1)
  assert.equal(result.ratio, 1 / 400)
})

test('masks remove regions that cannot be stable', () => {
  const before = image(20, 20)
  const after = image(20, 20, (x, y) => (x === 0 && y === 0 ? [255, 255, 255, 255] : [0, 0, 0, 255]))
  assert.equal(diffImages(before, after, {masks: [[0, 0, 1, 1]]}).diffCount, 0)
})

test('a size change is an error', () => {
  assert.throws(() => diffImages(image(20, 20), image(21, 20)), /size changed/)
})
