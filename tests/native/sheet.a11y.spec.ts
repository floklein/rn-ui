import assert from "node:assert/strict"
import { afterEach, beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("sheet.a11y")

beforeEach(() => device.open("fixture-sheet"))

afterEach(async () => {
  for (const [sheet, close] of [
    ["dialog", "close-dialog"],
    ["popover", "close-popover"],
  ]) {
    if ((await device.tree()).has(close)) {
      await device.press(close)
      await device.expectTree((tree) => assert.equal(tree.has(sheet), false))
    }
  }
  if ((await device.tree()).has("option-apple")) {
    await device.press("option-apple")
    await device.expectTree((next) => assert.equal(next.has("select"), false))
  }
})

async function open(sheet: string) {
  await device.press(`open-${sheet}`)
  await device.expectTree((tree) => assert.ok(tree.has(sheet)))
}

test("the platform tree of a dialog sheet: its title is a header, and the screen behind is hidden on Android", async () => {
  await open("dialog")
  await device.saveTree("open-dialog")
  const tree = await device.tree()
  const title = [...tree.values()].find((node) => node.text === "Edit profile")
  assert.equal(title?.heading, true)
  assert.deepEqual(tree.get("close-dialog"), {
    role: "button",
    label: "Done",
    enabled: true,
  })
  if (device.platform === "android") {
    assert.equal(tree.has("open-popover"), false)
  }
})

test("the platform tree of a select sheet: its options are buttons, the chosen one selected", async () => {
  await open("select")
  await device.saveTree("open-select")
  const tree = await device.tree()
  assert.equal(tree.get("option-apple")?.selected, true)
  assert.equal(tree.get("option-cherry")?.role, "button")
  if (device.platform === "android") {
    assert.equal(tree.has("open-dialog"), false)
  }
})

test("no audit issues with a popover sheet open", async () => {
  await open("popover")
  assert.deepEqual(await device.audit(), [])
})
