import assert from "node:assert/strict"
import { readdirSync } from "node:fs"
import path from "node:path"
import { afterEach, beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("command")

const expectText = (id: string, text: string) =>
  device.expectTree((tree) => assert.equal(tree.get(id)?.text, text))

const expectShown = (id: string, shown: boolean) =>
  device.expectTree((tree) => assert.equal(tree.has(id), shown))

async function typeIn(text: string) {
  await device.press("input")
  await device.driver.waitUntil(() => device.driver.isKeyboardShown())
  await device.type(text)
}

beforeEach(() => device.open("fixture-command"))

afterEach(async () => {
  if (await device.driver.isKeyboardShown()) {
    await device.driver.hideKeyboard().catch(() => {})
  }
})

test("the commands show without typing", async () => {
  await device.expectTree((tree) => {
    assert.equal(tree.has("item-calendar"), true)
    assert.equal(tree.has("item-emoji"), true)
    assert.equal(tree.has("item-theme"), true)
  })
})

test("typing filters the commands, and keeps the keyboard up", async () => {
  await typeIn("emo")
  await device.expectTree((tree) => {
    assert.equal(tree.has("item-emoji"), true)
    assert.equal(tree.has("item-calendar"), false)
  })
  assert.equal(await device.driver.isKeyboardShown(), true)
  await device.type("zz")
  await expectShown("empty", true)
})

test("pressing a command runs it", async () => {
  await device.press("item-calendar")
  await expectText("ran", "calendar")
})

test("a disabled command doesn't run", async () => {
  await device.press("item-calculator")
  await device.press("item-calendar")
  await expectText("ran", "calendar")
})

test("return runs the highlighted command", async () => {
  await typeIn("emo")
  await expectShown("item-calendar", false)
  await device.type("\n")
  await expectText("ran", "emoji")
})

test("a command with a page opens it, and Backspace in the empty field goes back", async () => {
  await device.press("item-theme")
  await expectText("pages", "theme")
  await expectShown("item-dark", true)
  await expectShown("item-calendar", false)
  await typeIn("\uE003")
  await expectText("pages", "first")
  await expectShown("item-calendar", true)
})

test("each example opens", async () => {
  const folder = path.join(
    import.meta.dirname,
    "../../examples/components/command/react-native"
  )
  for (const file of readdirSync(folder)) {
    await device.open(`screen-command-${path.basename(file, ".tsx")}`)
    await device.expectTree((tree) => assert.ok(tree.size > 1))
  }
})
