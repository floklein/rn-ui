import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("waterfall.a11y")

beforeEach(() => device.open("fixture-waterfall"))

// The indicator is hidden from screen readers, so it's tapped where it sits: first in its row.
async function pressIndicator() {
  const row = await device.rect("document")
  await device.tapAt(row.x + 30, row.y + row.height / 2)
}

test("the platform tree: each row is one button read with its span's label and its bar's times", async () => {
  await device.saveTree("first")
  await device.expectTree((tree) => {
    const row = tree.get("document")
    assert.ok(row, "the document row isn't in the tree")
    assert.equal(row.role, "button")
    assert.match(row.label, /GET \/.*Starts at 0 ?m?s, lasts 1 ?s/)
    assert.match(
      tree.get("asset-1")?.label ?? "",
      /GET \/asset-1\.png.*Starts at (200 ms|0\.2 ?s), lasts (300 ms|0\.3 ?s)/
    )
  })
  await pressIndicator()
  await device.expectTree((tree) => {
    if (device.platform === "ios") {
      assert.equal(tree.get("document")?.expanded, true)
    }
    assert.match(tree.get("styles")?.label ?? "", /GET \/app\.css/)
  })
  await device.saveTree("expanded")
})

test("no audit issues", async () => {
  assert.deepEqual(await device.audit(), [])
})
