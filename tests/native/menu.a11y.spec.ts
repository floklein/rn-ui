import assert from "node:assert/strict"
import { afterEach, beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("menu.a11y")

beforeEach(() => device.open("fixture-menu"))

afterEach(async () => {
  for (const name of ["modal", "plain"]) {
    if ((await device.tree()).has(`${name}-content`)) {
      await device.press(`${name}-trigger`).catch(() => device.back())
      await device.expectTree((tree) =>
        assert.equal(tree.has(`${name}-content`), false)
      )
    }
  }
})

async function open(name: string) {
  await device.press(`${name}-trigger`)
  await device.expectTree((tree) => assert.ok(tree.has(`${name}-content`)))
}

test("the platform tree closed: the trigger is a button named by its text", async () => {
  await device.saveTree("closed")
  const trigger = await device.node("plain-trigger")
  assert.equal(trigger.role, "button")
  assert.equal(trigger.label, "Edit plain")
  assert.equal(trigger.enabled, true)
})

test("the platform tree open: items are their own elements, checkable ones with their checked state", async () => {
  const ios = device.platform === "ios"
  await open("plain")
  await device.saveTree("open")
  const tree = await device.tree()
  assert.equal(tree.get("plain-cut")?.label, "Cut")
  assert.equal(tree.get("plain-copy")?.label, "Copy")
  if (device.platform === "android") {
    assert.equal(tree.get("plain-copy")?.enabled, false)
  }
  assert.equal(tree.get("plain-wrap")?.label, "Wrap lines")
  assert.equal(tree.get("plain-wrap")?.role, ios ? "button" : "checkbox")
  assert.equal(tree.get("plain-name")?.role, ios ? "button" : "radio")
  if (ios) {
    assert.equal(tree.get("plain-cut")?.role, "button")
  }
  assert.equal(tree.get("plain-name")?.checked, true)
  assert.equal(tree.get("plain-date")?.checked ?? false, false)
  assert.equal(tree.get("plain-share")?.label, "Share")
})

test("the platform tree open modal: the screen behind is hidden on Android", async () => {
  await open("modal")
  const tree = await device.tree()
  assert.equal(tree.get("modal-cut")?.label, "Cut")
  if (device.platform === "android") {
    assert.equal(tree.has("under"), false)
  }
})

test("no audit issues closed", async () => {
  assert.deepEqual(await device.audit(), [])
})

test("no audit issues open", async () => {
  await open("plain")
  assert.deepEqual(await device.audit(), [])
})
