import assert from "node:assert/strict"
import { afterEach, beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("navigation-menu.a11y")

beforeEach(() => device.open("fixture-navigation-menu"))

afterEach(async () => {
  if ((await device.tree()).has("viewport")) {
    await device.press("under")
    await device.expectTree((tree) => assert.equal(tree.has("viewport"), false))
  }
})

async function open() {
  await device.press("trigger-guides")
  await device.expectTree((tree) => assert.ok(tree.has("text-Introduction")))
}

test("the platform tree closed: the triggers are buttons", async () => {
  await device.saveTree("closed")
  const tree = await device.tree()
  assert.deepEqual(tree.get("trigger-guides"), {
    role: "button",
    label: "Guides",
    enabled: true,
  })
  assert.equal(tree.has("text-Introduction"), false)
})

// Android gives a link no class of its own, so its role is read on iOS only.
test("the platform tree open: the trigger is expanded, its links readable and the screen reachable", async () => {
  await open()
  await device.saveTree("open")
  const tree = await device.tree()
  assert.deepEqual(tree.get("trigger-guides"), {
    role: "button",
    label: "Guides",
    enabled: true,
    ...(device.platform === "ios" && { expanded: true }),
  })
  // Android gives a link no class of its own, so its role is read on iOS only.
  const { role, ...link } = tree.get("link-Introduction")!
  assert.deepEqual(link, { label: "Introduction", enabled: true })
  if (device.platform === "ios") {
    assert.equal(role, "link")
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
