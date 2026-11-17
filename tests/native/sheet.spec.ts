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
