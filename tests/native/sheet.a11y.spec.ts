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
  for (const [sheet, item] of [
    ["menu", "menu-share"],
    ["combobox", "combobox-apple"],
  ]) {
    if ((await device.tree()).has(item)) {
      await device.press(item)
      await device.expectTree((next) => assert.equal(next.has(sheet), false))
    }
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

test("the platform tree of a menu sheet: its items are their own elements, and the screen behind is hidden on Android", async () => {
  await open("menu")
  await device.saveTree("open-menu")
  const tree = await device.tree()
  assert.equal(tree.get("menu-share")?.label, "Share")
  assert.equal(tree.get("menu-move")?.label, "Move to")
  if (device.platform === "android") {
    assert.equal(tree.has("open-dialog"), false)
  }
})

test("the platform tree of a combobox sheet: its options are buttons", async () => {
  await open("combobox")
  await device.saveTree("open-combobox")
  const tree = await device.tree()
  assert.equal(tree.get("combobox-cherry")?.role, "button")
  assert.equal(tree.get("combobox-cherry")?.label, "cherry")
})

test("no audit issues with a menu sheet open", async () => {
  await open("menu")
  assert.deepEqual(await device.audit(), [])
})

test("no audit issues with a combobox sheet open", async () => {
  await open("combobox")
  assert.deepEqual(await device.audit(), [])
})
