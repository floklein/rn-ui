import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("token-input.a11y")

beforeEach(() => device.open("fixture-token-input"))

test("the platform tree at first", async () => {
  await device.saveTree("first")
  const tree = await device.tree()
  assert.equal(tree.get("token-ada")?.label, "Ada, mention")
  assert.equal(tree.get("token-lin")?.label, "Lin, mention")
  assert.equal(tree.get("to")?.label, "To")
  assert.equal(tree.get("to")?.enabled, true)
  assert.equal(tree.get("locked")?.enabled, false)
  // UiAutomator lists every view, so Android shows the remove buttons hidden.
  const hidden =
    device.platform === "ios"
      ? ![...tree.values()].some((node) => node.text === "×")
      : [...(await device.driver.getPageSource()).matchAll(/<[^>]*"×"[^>]*>/g)]
          .map(([tag]) => tag)
          .every((tag) => tag.includes('a11y-important="false"'))
  assert.ok(hidden, "the remove buttons are hidden")
})

test("the platform tree once a controller adds a token", async () => {
  await device.press("add-wren")
  await device.expectTree((tree) =>
    assert.equal(tree.get("token-wren")?.label, "Wren, mention")
  )
  await device.saveTree("added")
})

test("no audit issues at first", async () => {
  assert.deepEqual(await device.audit(), [])
})
