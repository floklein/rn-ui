import assert from "node:assert/strict"
import { readdirSync } from "node:fs"
import path from "node:path"
import { afterEach, beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("menubar")

const expectShown = (id: string, shown: boolean) =>
  device.expectTree((tree) => assert.equal(tree.has(id), shown))

const expectChanges = (pattern: RegExp) =>
  device.expectTree((tree) =>
    assert.match(tree.get("changes")?.text ?? "", pattern)
  )

// A modal menu's window hides the screen behind it from UiAutomator.
async function closeOnAndroid() {
  if (device.platform === "android") {
    await device.back()
  }
}

async function open(id: string) {
  await device.press(id)
  await expectShown(`${id}-content`, true)
}

const menus = ["modal", "plain", "side"].flatMap((bar) =>
  ["file", "edit", "view"].map((menu) => `${bar}-${menu}`)
)

beforeEach(() => device.open("fixture-menubar"))

afterEach(async () => {
  const tree = await device.tree()
  for (const id of menus) {
    if (tree.has(`${id}-content`)) {
      await device.press(id).catch(() => device.back())
      await expectShown(`${id}-content`, false)
    }
  }
})

test("pressing an item runs it and closes the menu", async () => {
  await open("modal-file")
  await device.press("modal-file-new")
  await expectShown("modal-file-content", false)
  await expectChanges(
    /^modal-file:true:trigger-press modal-file>New modal-file:false:item-press$/
  )
})

test("with a modal menu open, pressing the bar's next trigger switches to its menu", async () => {
  const view = await device.rect("modal-view")
  await open("modal-file")
  await device.tapAt(view.x + view.width / 2, view.y + view.height / 2)
  await expectShown("modal-view-content", true)
  await expectShown("modal-file-content", false)
  await closeOnAndroid()
  await expectChanges(/modal-file:false:submenu-switch/)
  await expectChanges(/modal-view:true:trigger-press/)
})

test("pressing a disabled trigger keeps the open menu", async () => {
  const edit = await device.rect("modal-edit")
  await open("modal-file")
  await device.tapAt(edit.x + edit.width / 2, edit.y + edit.height / 2)
  await expectShown("modal-file-content", true)
  await closeOnAndroid()
  await expectChanges(
    /^modal-file:true:trigger-press( modal-file:false:back)?$/
  )
})

test("a press outside a modal menu only closes it", async () => {
  await open("modal-file")
  const { width, height } = await device.driver.getWindowSize()
  await device.tapAt(width / 2, height * 0.9)
  await expectShown("modal-file-content", false)
  await device.expectTree((tree) =>
    assert.equal(tree.get("presses")?.text, "0")
  )
})

test("with a non-modal menu open, pressing the next trigger switches menus", async () => {
  await open("plain-file")
  await device.press("plain-view")
  await expectShown("plain-view-content", true)
  await expectShown("plain-file-content", false)
  await expectChanges(/plain-file:false:submenu-switch/)
})

test("a press outside a non-modal menu closes it and reaches what is under it", async () => {
  await open("plain-file")
  await device.press("under")
  await expectShown("plain-file-content", false)
  await device.expectTree((tree) =>
    assert.equal(tree.get("presses")?.text, "1")
  )
})

test("a vertical bar opens its menus to the side", async () => {
  const trigger = await device.rect("side-file")
  await open("side-file")
  const content = await device.rect("side-file-content")
  assert.ok(
    content.x >= trigger.x + trigger.width - 4 ||
      content.x + content.width <= trigger.x + 4,
    `the menu starts at ${content.x}, beside a trigger from ${trigger.x} to ${trigger.x + trigger.width}`
  )
})

test("Android's back closes the open menu", async (t) => {
  if (device.platform !== "android") {
    return t.skip("Android only")
  }
  await open("modal-file")
  await device.back()
  await expectShown("modal-file-content", false)
  await expectChanges(/modal-file:false:back$/)
})

test("each example opens", async () => {
  const folder = path.join(
    import.meta.dirname,
    "../../examples/components/menubar/react-native"
  )
  for (const file of readdirSync(folder)) {
    await device.open(`screen-menubar-${path.basename(file, ".tsx")}`)
    await device.expectTree((tree) => assert.ok(tree.size > 1))
  }
})
