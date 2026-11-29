import assert from "node:assert/strict"
import { readdirSync } from "node:fs"
import path from "node:path"
import { afterEach, beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("menu")

const expectText = (id: string, text: string) =>
  device.expectTree((tree) => assert.equal(tree.get(id)?.text, text))

const expectShown = (id: string, shown: boolean) =>
  device.expectTree((tree) => assert.equal(tree.has(id), shown))

async function open(name: string) {
  await device.press(`${name}-trigger`)
  await expectShown(`${name}-content`, true)
}

beforeEach(() => device.open("fixture-menu"))

afterEach(async () => {
  for (const name of ["modal", "plain", "area"]) {
    if ((await device.tree()).has(`${name}-content`)) {
      await (
        name === "area"
          ? device.press("under")
          : device.press(`${name}-trigger`)
      ).catch(() => device.back())
      await expectShown(`${name}-content`, false)
    }
  }
})

test("pressing an item runs it and closes the menu", async () => {
  await open("modal")
  await device.press("modal-cut")
  await expectShown("modal-content", false)
  await expectText(
    "changes",
    "modal:true:trigger-press modal>cut modal:false:item-press"
  )
})

test("the menu opens below its trigger, lined up with its start", async () => {
  const trigger = await device.rect("plain-trigger")
  await open("plain")
  const content = await device.rect("plain-content")
  assert.ok(content.y >= trigger.y + trigger.height, "below the trigger")
  assert.ok(
    Math.abs(content.x - trigger.x) <= 4,
    `the menu starts at ${content.x}, the trigger at ${trigger.x}`
  )
})

// Non-modal menu: on Android a Modal hides the changes readout behind it.
test("a disabled item does nothing, a checkbox and a radio item change and keep it open", async () => {
  await open("plain")
  await device.press("plain-copy")
  await device.press("plain-wrap")
  await device.press("plain-date")
  await expectShown("plain-content", true)
  await expectText(
    "changes",
    "plain:true:trigger-press plain:wrap=true plain:sort=date"
  )
})

test("a submenu opens beside its trigger, and its item closes the whole menu", async () => {
  await open("plain")
  const sub = await device.rect("plain-share")
  await device.press("plain-share")
  await expectShown("plain-share-content", true)
  const content = await device.rect("plain-share-content")
  assert.ok(
    content.x >= sub.x + sub.width - 4 ||
      content.x + content.width <= sub.x + 4,
    "beside its trigger"
  )
  await device.press("plain-mail")
  await expectShown("plain-content", false)
  await expectShown("plain-share-content", false)
  await expectText(
    "changes",
    "plain:true:trigger-press plain-share:true:trigger-press plain>mail plain-share:false:parent-close plain:false:item-press"
  )
})

test("a press outside a non-modal menu closes it and reaches what is under it", async () => {
  await open("plain")
  await device.press("under")
  await expectShown("plain-content", false)
  await expectText("presses", "1")
})

test("a press outside a modal menu only closes it", async () => {
  await open("modal")
  const { width, height } = await device.driver.getWindowSize()
  await device.tapAt(width / 2, height * 0.9)
  await expectShown("modal-content", false)
  await expectText("presses", "0")
})

test("a long press on a context area opens the menu at the touch", async () => {
  const area = await device.rect("area")
  const at = { x: area.x + area.width / 2, y: area.y + area.height / 2 }
  await device.tapAt(at.x, at.y, 900)
  await expectShown("area-content", true)
  const content = await device.rect("area-content")
  assert.ok(
    Math.abs(content.x - at.x) <= 12 || content.x + content.width <= at.x + 12,
    `the menu starts at ${content.x}, the touch at ${at.x}`
  )
  await device.press("area-rename")
  await expectShown("area-content", false)
  await expectText(
    "changes",
    "area:true:trigger-press area>rename area:false:item-press"
  )
})

test("Android's back closes a submenu, then the menu", async (t) => {
  if (device.platform !== "android") {
    return t.skip("Android only")
  }
  await open("plain")
  await device.press("plain-share")
  await expectShown("plain-share-content", true)
  await device.back()
  await expectShown("plain-share-content", false)
  await expectShown("plain-content", true)
  await device.back()
  await expectShown("plain-content", false)
})

test("each example opens", async () => {
  const folder = path.join(
    import.meta.dirname,
    "../../examples/components/menu/react-native"
  )
  for (const file of readdirSync(folder)) {
    await device.open(`screen-menu-${path.basename(file, ".tsx")}`)
    await device.expectTree((tree) => assert.ok(tree.size > 1))
  }
})
