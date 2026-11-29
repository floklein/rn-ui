import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("tree.a11y")

beforeEach(() => device.open("fixture-tree"))

test("the platform tree: each item is its own button, a branch expanded and selected once pressed", async () => {
  await device.press("src")
  await device.expectTree((tree) => assert.ok(tree.has("index")))
  await device.saveTree("expanded")
  const tree = await device.tree()
  assert.deepEqual(tree.get("src"), {
    role: "button",
    label: "src",
    selected: true,
    enabled: true,
    ...(device.platform === "ios" && { expanded: true }),
  })
  assert.deepEqual(tree.get("index"), {
    role: "button",
    label: "Index",
    enabled: true,
  })
  assert.equal(tree.get("lib")?.label, "lib")
  if (device.platform === "android") {
    assert.equal(tree.get("readme")?.enabled, false)
  }
})

test("a branch with some leaves checked reads as mixed", async () => {
  await device.press("react-check")
  await device.expectTree((tree) =>
    assert.equal(tree.get("react")?.checked, true)
  )
  await device.saveTree("mixed")
  const tree = await device.tree()
  assert.equal(tree.get("frontend")?.checked, "mixed")
})

test("no audit issues", async () => {
  assert.deepEqual(await device.audit(), [])
})

test("no audit issues once a branch is expanded", async () => {
  await device.press("src")
  assert.deepEqual(await device.audit(), [])
})
