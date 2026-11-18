import assert from "node:assert/strict"
import { afterEach, beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("trigger-menu.a11y")

beforeEach(() => device.open("fixture-trigger-menu"))

afterEach(async () => {
  if (await device.driver.isKeyboardShown()) {
    await device.driver.hideKeyboard().catch(() => {})
  }
  if ((await device.tree()).has("content")) {
    await device.press("under")
    await device.expectTree((tree) => assert.equal(tree.has("content"), false))
  }
})

async function open() {
  await device.press("input")
  await device.driver.waitUntil(() => device.driver.isKeyboardShown())
  await device.type("@")
  await device.expectTree((tree) => assert.ok(tree.has("content")))
}

test("the platform tree closed: each field is a text field named by its label", async () => {
  await device.saveTree("closed")
  const tree = await device.tree()
  for (const [id, name] of [
    ["input", "Message"],
    ["single-input", "Task"],
  ]) {
    const field = tree.get(id)!
    assert.equal(field.role, "textbox")
    assert.equal(
      device.platform === "ios" ? field.label : field.label.split(", ")[0],
      name
    )
  }
})

test("the platform tree open: each suggestion is a button, a disabled one disabled", async () => {
  await open()
  await device.saveTree("open")
  const tree = await device.tree()
  assert.equal(tree.get("item-hollis")?.role, "button")
  assert.equal(tree.get("item-hollis")?.label, "Hollis Grant")
  if (device.platform === "android") {
    assert.equal(tree.get("item-tomasz")?.enabled, false)
  }
  assert.equal(tree.has("under"), true)
})

test("no audit issues closed", async () => {
  assert.deepEqual(await device.audit(), [])
})

test("no audit issues open", async () => {
  await open()
  assert.deepEqual(await device.audit(), [])
})
