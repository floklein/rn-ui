import assert from "node:assert/strict"
import { afterEach, beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("sheet")

beforeEach(() => device.open("fixture-sheet"))

afterEach(async () => {
  const tree = await device.tree()
  for (const [sheet, close] of [
    ["dialog", "close-dialog"],
    ["auto", "close-auto"],
    ["popover", "close-popover"],
  ]) {
    if (tree.has(close)) {
      await device.press(close)
      await device.expectTree((next) => assert.equal(next.has(sheet), false))
    }
  }
  if (tree.has("option-apple")) {
    await device.press("option-apple")
    await device.expectTree((next) => assert.equal(next.has("select"), false))
  }
  for (const [sheet, item] of [
    ["submenu", "menu-archive"],
    ["menu", "menu-share"],
    ["combobox", "combobox-apple"],
    ["autocomplete", "autocomplete-apple"],
  ]) {
    if ((await device.tree()).has(item)) {
      await device.press(item)
      await device.expectTree((next) => assert.equal(next.has(sheet), false))
    }
  }
  if (await device.driver.isKeyboardShown()) {
    await device.driver.hideKeyboard().catch(() => {})
  }
})

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))

let scale: number | undefined
beforeEach(async () => {
  scale ??=
    device.platform === "android"
      ? (
          (await device.driver.execute("mobile: deviceInfo", {})) as {
            displayDensity: number
          }
        ).displayDensity / 160
      : 1
})
const points = (distance: number) => distance * scale!

async function expectText(id: string, pattern: RegExp) {
  await device.expectTree((tree) => {
    const node = tree.get(id)
    assert.match(node?.text ?? node?.label ?? "", pattern)
  })
}

// A sheet at rest: its bottom on the screen's, once the settle has landed.
async function expectResting(id: string) {
  const { width, height } = await device.driver.getWindowSize()
  const tolerance = device.platform === "android" ? 6 : 2
  const deadline = Date.now() + 5000
  for (;;) {
    const sheet = await device.rect(id)
    const bottom = sheet.y + sheet.height
    if (Math.abs(bottom - height) <= tolerance) {
      assert.ok(Math.abs(sheet.width - width) <= tolerance)
      return sheet
    }
    assert.ok(
      Date.now() < deadline,
      `${id} rests with its bottom at ${bottom}, not ${height}`
    )
    await pause(250)
  }
}

test("a dialog presented as a sheet rises from the bottom, across the screen, and rests at its own size", async () => {
  await device.press("open-dialog")
  await expectResting("dialog")
  await device.screenshot("dialog-sheet")
  await device.press("close-dialog")
  await expectText("dialog-readout", /^closed by close-press$/)
})

test("dragging the dialog's sheet down dismisses it with the swipe reason", async () => {
  await device.press("open-dialog")
  await expectResting("dialog")
  const title = await device.rect("dialog-title")
  const x = title.x + 40
  const y = title.y + title.height / 2
  await device.drag({ x, y }, { x, y: y + points(400) }, 300, 50)
  await device.expectTree((tree) => assert.equal(tree.has("dialog"), false))
  await expectText("dialog-readout", /^closed by swipe$/)
})

test("presentation auto presents a dialog as a sheet on a phone", async () => {
  await device.press("open-auto")
  await expectResting("auto")
})

test("a popover presented as a sheet rests at the bottom, and a press on the dim behind it closes it", async () => {
  await device.press("open-popover")
  const sheet = await expectResting("popover")
  await device.tapAt(sheet.x + sheet.width / 2, sheet.y / 2)
  await device.expectTree((tree) => assert.equal(tree.has("popover"), false))
  await expectText("popover-readout", /^closed by outside-press$/)
})

test("a select presented as a sheet lists its options at the bottom, and choosing one closes it with that value", async () => {
  await device.press("open-select")
  await expectResting("select")
  await device.press("option-cherry")
  await device.expectTree((tree) => assert.equal(tree.has("select"), false))
  await expectText("select-readout", /^closed by item-press, cherry$/)
})

test("a menu presented as a sheet rests at the bottom, and its item runs and closes it", async () => {
  await device.press("open-menu")
  await expectResting("menu")
  await device.press("menu-share")
  await device.expectTree((tree) => assert.equal(tree.has("menu"), false))
  await expectText("menu-readout", /^closed by item-press, share$/)
})

test("dragging a menu's sheet down dismisses it with the swipe reason", async () => {
  await device.press("open-menu")
  await expectResting("menu")
  const item = await device.rect("menu-share")
  const x = item.x + 40
  const y = item.y + item.height / 2
  await device.drag({ x, y }, { x, y: y + points(400) }, 300, 50)
  await device.expectTree((tree) => assert.equal(tree.has("menu"), false))
  await expectText("menu-readout", /^closed by swipe, none$/)
})

test("a submenu in a menu sheet rises as its own sheet, and its item closes the whole menu", async () => {
  await device.press("open-menu")
  await expectResting("menu")
  await device.press("menu-move")
  await expectResting("submenu")
  await device.press("menu-archive")
  await device.expectTree((tree) => {
    assert.equal(tree.has("submenu"), false)
    assert.equal(tree.has("menu"), false)
  })
  await expectText("menu-readout", /^closed by item-press, archive$/)
})

test("a combobox presented as a sheet lists its options at the bottom, and choosing one closes it with that value", async () => {
  await device.press("open-combobox")
  await expectResting("combobox")
  await device.press("combobox-cherry")
  await device.expectTree((tree) => assert.equal(tree.has("combobox"), false))
  await expectText("combobox-readout", /^closed by item-press, cherry$/)
})

test("an autocomplete presented as a sheet lists its suggestions at the bottom, and choosing one fills the field in", async () => {
  await device.press("open-autocomplete")
  await expectResting("autocomplete")
  await device.press("autocomplete-cherry")
  await device.expectTree((tree) =>
    assert.equal(tree.has("autocomplete"), false)
  )
  // Android reports the field by its combobox role, as a view with no value.
  const value =
    device.platform === "ios"
      ? (await device.node("autocomplete-input")).value
      : (await device.attributes("autocomplete-input")).text
  assert.equal(value, "cherry")
  await expectText("autocomplete-readout", /^closed by item-press$/)
})
