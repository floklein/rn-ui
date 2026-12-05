import assert from "node:assert/strict"
import { readdirSync } from "node:fs"
import path from "node:path"
import { afterEach, beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("combobox")

const expectText = (id: string, text: string) =>
  device.expectTree((tree) => assert.equal(tree.get(id)?.text, text))

const expectShown = (id: string, shown: boolean) =>
  device.expectTree((tree) => assert.equal(tree.has(id), shown))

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
  await device.type(text)
}

beforeEach(() => device.open("fixture-combobox"))

afterEach(async () => {
  if (await device.driver.isKeyboardShown()) {
    await device.driver.hideKeyboard().catch(() => {})
  }
  if ((await device.tree()).has("content")) {
    await device.press("under")
    await expectShown("content", false)
  }
})

test("typing opens the list 4 points below the input, lined up with its start, in its first frame", async () => {
  const field = await device.rect("input")
  await typeIn("r")
  await expectShown("content", true)
  const unit = await scale()
  const content = await device.rect("content")
  const gap = content.y - (field.y + field.height)
  assert.ok(
    Math.abs(gap - 4 * unit) <= 2 * unit,
    `${gap} between input and list, not ${4 * unit}`
  )
  assert.ok(
    Math.abs(content.x - field.x) <= 2 * unit,
    `the list starts at ${content.x}, the input at ${field.x}`
  )
  const layouts = (await device.tree()).get("layouts")?.text ?? ""
  assert.equal(layouts.split(" ").length, 1, `laid out at ${layouts}`)
})

test("a tap on the input opens the list, as a click does on the web", async () => {
  await device.press("input")
  await expectShown("content", true)
  await expectText("changes", "true:trigger-press")
})

test("typing filters the list, and keeps the keyboard up", async () => {
  await typeIn("gr")
  await device.expectTree((tree) => {
    assert.equal(tree.has("item-grape"), true)
    assert.equal(tree.has("item-apple"), false)
  })
  assert.equal(await device.driver.isKeyboardShown(), true)
  await device.type("x")
  await expectShown("empty", true)
})

test("pressing an item chooses it, shows its label and closes the list", async () => {
  await device.press("trigger")
  await expectShown("content", true)
  await device.press("item-cherry")
  await expectShown("content", false)
  assert.equal((await device.node("input")).value, "Cherry")
  await expectText(
    "changes",
    "true:trigger-press =Cherry:item-press false:item-press"
  )
})

test("a disabled item can't be chosen", async () => {
  await device.press("trigger")
  await device.press("item-banana")
  await expectShown("content", true)
  await expectText("changes", "true:trigger-press")
})

test("return chooses the highlighted item", async () => {
  await typeIn("ch")
  await expectShown("item-cherry", true)
  await device.type("\n")
  await expectShown("content", false)
  assert.equal((await device.node("input")).value, "Cherry")
  await expectText(
    "changes",
    "true:trigger-press =Cherry:item-press false:item-press"
  )
})

test("closing with text nobody chose puts the chosen label back", async () => {
  await device.press("trigger")
  await device.press("item-grape")
  await typeIn("zz")
  await expectShown("empty", true)
  await device.driver.hideKeyboard().catch(() => {})
  await device.press("under")
  await expectShown("content", false)
  assert.equal((await device.node("input")).value, "Grape")
})

test("a chip's remove button removes its value", async () => {
  await expectShown("chip-apple", true)
  await device.press("remove-apple")
  await expectShown("chip-apple", false)
  await expectText("picked", "none")
})

test("a press outside closes the list and reaches what is under it", async () => {
  await device.press("trigger")
  await expectShown("content", true)
  await device.press("under")
  await expectShown("content", false)
  await expectText("presses", "1")
  await expectText("changes", "true:trigger-press false:outside-press")
})

test("Android's back closes the list with the back reason", async (t) => {
  if (device.platform !== "android") {
    return t.skip("Android only")
  }
  await device.press("trigger")
  await expectShown("content", true)
  await device.back()
  await expectShown("content", false)
  await expectText("changes", "true:trigger-press false:back")
})

test("Clear selects nothing and empties the input", async () => {
  await device.press("trigger")
  await device.press("item-apple")
  await expectShown("content", false)
  await device.press("clear")
  await expectShown("clear", false)
  assert.equal((await device.node("input")).value ?? "", "")
  await expectText(
    "changes",
    "true:trigger-press =Apple:item-press false:item-press =null:clear-press"
  )
})

test("each example opens", async () => {
  const folder = path.join(
    import.meta.dirname,
    "../../examples/components/combobox/react-native"
  )
  for (const file of readdirSync(folder)) {
    await device.open(`screen-combobox-${path.basename(file, ".tsx")}`)
    await device.expectTree((tree) => assert.ok(tree.size > 1))
  }
})
