import assert from "node:assert/strict"
import { afterEach, beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("menubar.a11y")

beforeEach(() => device.open("fixture-menubar"))

afterEach(async () => {
  for (const id of ["modal-file", "plain-file"]) {
    if ((await device.tree()).has(`${id}-content`)) {
      await device.press(id).catch(() => device.back())
      await device.expectTree((tree) =>
        assert.equal(tree.has(`${id}-content`), false)
      )
    }
  }
})

async function open(id: string) {
  await device.press(id)
  await device.expectTree((tree) => assert.ok(tree.has(`${id}-content`)))
}

test("the platform tree closed: each trigger is named by its text, a disabled one disabled", async () => {
  await device.saveTree("closed")
  const tree = await device.tree()
  for (const [id, label] of [
    ["plain-file", "File"],
    ["plain-edit", "Edit"],
    ["plain-view", "View"],
  ]) {
    assert.equal(tree.get(id)?.label, label)
    assert.equal(tree.get(id)?.enabled, true)
  }
  assert.equal(tree.get("modal-edit")?.enabled, false)
})

test("the platform tree open: items are their own elements, and the screen behind a modal menu is hidden on Android", async () => {
  await open("modal-file")
  await device.saveTree("open")
  const tree = await device.tree()
  assert.equal(tree.get("modal-file-new")?.label, "New")
  assert.equal(tree.get("modal-file-open")?.label, "Open")
  if (device.platform === "android") {
    assert.equal(tree.has("under"), false)
  }
})

test("no audit issues closed", async () => {
  assert.deepEqual(await device.audit(), [])
})

test("no audit issues open", async () => {
  await open("plain-file")
  assert.deepEqual(await device.audit(), [])
})
