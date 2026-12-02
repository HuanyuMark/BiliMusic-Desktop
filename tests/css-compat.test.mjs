import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'

test('CSS compatibility baseline matches the tree', () => {
  let stdout
  try {
    stdout = execFileSync(process.execPath, ['scripts/css-compat.mjs', '--json'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']})
  } catch (error) {
    // The script exits 1 and prints the failing files on stderr when the tree
    // uses a feature beyond the pinned browser targets.
    assert.fail(error.stdout || error.stderr || error.message)
  }
  const report = JSON.parse(stdout)
  assert.deepEqual(report.added, [], '新增了不兼容的 CSS 用法：运行 node scripts/css-compat.mjs 查看详情，确认后执行 --update')
})
