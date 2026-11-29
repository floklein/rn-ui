import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("command.a11y")

beforeEach(() => device.open("fixture-command"))

test("the platform tree: the field is a text field named by its label, each command a button", async () => {
  await device.saveTree("first-page")
  const tree = await device.tree()
  const field = tree.get("input")
  assert.equal(field?.role, "textbox")
  assert.equal(
    device.platform === "ios" ? field?.label : field?.label.split(", ")[0],
    "Search commands"
  )
  assert.equal(tree.get("item-calendar")?.role, "button")
  assert.equal(tree.get("item-calendar")?.label, "Calendar")
  assert.equal(tree.get("item-theme")?.label, "Change theme")
  if (device.platform === "android") {
    assert.equal(tree.get("item-calculator")?.enabled, false)
  }
})

test("no audit issues on the first page", async () => {
  assert.deepEqual(await device.audit(), [])
})

test("no audit issues on another page", async () => {
  await device.press("item-theme")
  await device.expectTree((tree) => assert.ok(tree.has("item-dark")))
  assert.deepEqual(await device.audit(), [])
})
