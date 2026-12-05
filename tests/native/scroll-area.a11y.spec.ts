import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("scroll-area.a11y")

beforeEach(() => device.open("fixture-scroll-area"))

test("the platform tree at first", async () => {
  await device.saveTree("first")
  const tree = await device.tree()
  assert.ok(tree.get("list"), "the viewport is in the tree")
  // UiAutomator lists every view, so Android shows the scrollbar hidden.
  for (const id of ["list-scrollbar", "list-thumb"]) {
    if (device.platform === "ios") {
      assert.equal(tree.get(id), undefined)
    } else {
      assert.equal((await device.attributes(id))["a11y-important"], "false")
    }
  }
  const labels = [...tree.values()].map((node) => node.label || node.text)
  assert.ok(labels.includes("Row 1"), "the content is read")
  assert.ok(labels.includes("Latest"), "the scroll-to-end button is read")
})

test("the scroll-to-end button leaves the tree at the end", async () => {
  await device.pressNamed("Latest")
  await device.expectTree((tree) => {
    assert.match(tree.get("list-readout")?.text ?? "", /^List at end,/)
    if (device.platform === "ios") {
      assert.ok(
        ![...tree.values()].some((node) => node.label === "Latest"),
        "Latest is gone"
      )
    }
  })
  // UiAutomator lists every view, so Android shows the button hidden.
  if (device.platform === "android") {
    const source = await device.driver.getPageSource()
    for (const [tag] of source.matchAll(/<[^>]*"Latest"[^>]*>/g)) {
      assert.ok(tag.includes('a11y-important="false"'), "Latest is gone")
    }
  }
  await device.saveTree("at-end")
})

test("no audit issues at first", async () => {
  assert.deepEqual(await device.audit(), [])
})
