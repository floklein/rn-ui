import assert from "node:assert/strict"
import { readdirSync } from "node:fs"
import path from "node:path"
import { beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("waterfall")

beforeEach(() => device.open("fixture-waterfall"))

// The indicator is hidden from screen readers, so it's tapped where it sits: first in its row.
async function pressIndicator() {
  const row = await device.rect("document")
  await device.tapAt(row.x + 30, row.y + row.height / 2)
}

const readout = (tree: Map<string, { text?: string }>) =>
  tree.get("waterfall-readout")?.text ?? ""

test("a swipe that starts on a row scrolls the same-axis ScrollView around the waterfall and selects nothing", async () => {
  const row = await device.rect("asset-3")
  const x = row.x + row.width / 2
  await device.drag(
    { x, y: row.y + row.height * 2 },
    { x, y: row.y - row.height },
    300,
    0
  )
  await device.expectTree((tree) =>
    assert.match(readout(tree), /^Scrolled [1-9]\d*, selected none,/)
  )
})

test("a press on a row selects its span", async () => {
  await device.press("asset-2")
  await device.expectTree((tree) => {
    assert.match(readout(tree), /selected asset-2,/)
    assert.equal(tree.get("asset-2")?.selected, true)
  })
})

test("a press on the indicator expands its span without selecting it, and shows its children", async () => {
  await pressIndicator()
  await device.expectTree((tree) => {
    assert.match(readout(tree), /selected none, expanded document$/)
    assert.ok(tree.get("styles"), "the child row isn't shown")
  })
  await pressIndicator()
  await device.expectTree((tree) => {
    assert.match(readout(tree), /expanded none$/)
    assert.equal(tree.get("styles"), undefined)
  })
})

test("each example opens", async () => {
  const folder = path.join(
    import.meta.dirname,
    "../../examples/components/waterfall/react-native"
  )
  for (const file of readdirSync(folder)) {
    await device.open(`screen-waterfall-${path.basename(file, ".tsx")}`)
    await device.expectTree((tree) =>
      assert.ok([...tree.values()].some((node) => node.label || node.text))
    )
  }
})
