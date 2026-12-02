import assert from "node:assert/strict"
import { readdirSync } from "node:fs"
import path from "node:path"
import { afterEach, beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("trigger-menu")

const expectText = (id: string, text: string) =>
  device.expectTree((tree) => assert.equal(tree.get(id)?.text, text))

const expectShown = (id: string, shown: boolean) =>
  device.expectTree((tree) => assert.equal(tree.has(id), shown))

const expectValue = (id: string, value: string | RegExp) =>
  device.expectTree((tree) =>
    typeof value === "string"
      ? assert.equal(tree.get(id)?.value ?? "", value)
      : assert.match(tree.get(id)?.value ?? "", value)
  )

let density: number | undefined
async function scale() {
  if (device.platform === "ios") {
    return 1
  }
  density ??= (
    (await device.driver.execute("mobile: deviceInfo", {})) as {
      displayDensity: number
    }
  ).displayDensity
  return density / 160
}

async function typeIn(text: string, id = "input") {
  await device.press(id)
  await device.driver.waitUntil(() => device.driver.isKeyboardShown())
  for (const key of text) {
    await device.type(key)
  }
}

beforeEach(() => device.open("fixture-trigger-menu"))

afterEach(async () => {
  if (await device.driver.isKeyboardShown()) {
    await device.driver.hideKeyboard().catch(() => {})
  }
  if ((await device.tree()).has("content")) {
    await device.press("under")
    await expectShown("content", false)
  }
})

test("typing a trigger opens the list against the field's box, lined up with its start", async () => {
  const field = await device.rect("input")
  await typeIn("hi @")
  await expectShown("content", true)
  const unit = await scale()
  const content = await device.rect("content")
  const below = content.y - (field.y + field.height)
  const above = field.y - (content.y + content.height)
  assert.ok(
    Math.abs(below - 4 * unit) <= 2 * unit ||
      Math.abs(above - 4 * unit) <= 2 * unit,
    `the list is ${below} below or ${above} above the field, not ${4 * unit}`
  )
  assert.ok(
    Math.abs(content.x - field.x) <= 2 * unit,
    `the list starts at ${content.x}, the field at ${field.x}`
  )
  assert.equal(await device.driver.isKeyboardShown(), true)
})

test("typing after the trigger filters the suggestions", async () => {
  await typeIn("@in")
  await device.expectTree((tree) => {
    assert.equal(tree.has("item-ines"), true)
    assert.equal(tree.has("item-hollis"), false)
  })
  await typeIn("x")
  await expectShown("empty", true)
})

test("pressing a suggestion writes it in and closes the list, and typing goes on after it", async () => {
  await typeIn("hi @")
  await device.press("item-ines")
  await expectShown("content", false)
  // Android's keyboard capitalizes the first letter.
  await expectValue("input", /^hi @Ines Moreau $/i)
  await device.type("!")
  await expectValue("input", /^hi @Ines Moreau !$/i)
  await expectText("changes", "true:input-change chose:ines false:item-press")
})

test("a disabled suggestion can't be chosen", async () => {
  await typeIn("@")
  await device.press("item-tomasz")
  await expectShown("content", true)
  await expectValue("input", "@")
})

test("an item's argument is asked for, then chosen", async () => {
  await typeIn("/")
  await device.press("item-status")
  await expectValue("input", "/status ")
  await expectShown("item-busy", true)
  await device.press("item-busy")
  await expectShown("content", false)
  await expectValue("input", "/status busy ")
  await device.expectTree((tree) =>
    assert.match(tree.get("changes")?.text ?? "", /chose:status:busy/)
  )
})

test("return in the multiline field chooses while the list is open, then adds a line", async () => {
  await typeIn("@ho")
  await expectShown("item-hollis", true)
  await device.type("\n")
  await expectShown("content", false)
  await expectValue("input", "@Hollis Grant ")
  await device.type("\n")
  await device.expectTree((tree) =>
    assert.match(tree.get("input")?.value ?? "", /^@Hollis Grant \n?$/)
  )
})

test("return in a single-line field chooses, then sends the text", async () => {
  await typeIn("@ho", "single-input")
  await device.type("\n")
  await expectValue("single-input", "@Hollis Grant ")
  await device.type("\n")
  await expectText("submitted", "@Hollis Grant ")
})

test("a press outside closes the list and reaches what is under it", async () => {
  await typeIn("@")
  await expectShown("content", true)
  await device.driver.hideKeyboard().catch(() => {})
  await device.press("under")
  await expectShown("content", false)
  await expectText("presses", "1")
  await expectText("changes", "true:input-change false:outside-press")
})

test("Android's back dismisses the match until its trigger is typed again", async (t) => {
  if (device.platform !== "android") {
    return t.skip("Android only")
  }
  await typeIn("@")
  await expectShown("content", true)
  await device.driver.hideKeyboard().catch(() => {})
  if ((await device.tree()).has("content")) {
    await device.back()
  }
  await expectShown("content", false)
  await expectText("changes", "true:input-change false:escape-key")
})

test("each example opens", async () => {
  const folder = path.join(
    import.meta.dirname,
    "../../examples/components/trigger-menu/react-native"
  )
  for (const file of readdirSync(folder)) {
    await device.open(`screen-trigger-menu-${path.basename(file, ".tsx")}`)
    await device.expectTree((tree) => assert.ok(tree.size > 1))
  }
})
