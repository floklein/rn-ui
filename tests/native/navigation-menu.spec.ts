import assert from "node:assert/strict"
import { afterEach, beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("navigation-menu")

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

async function open(value: string, text: string) {
  await device.press(`trigger-${value}`)
  await expectShown(`text-${text}`, true)
}

beforeEach(() => device.open("fixture-navigation-menu"))

afterEach(async () => {
  const tree = await device.tree()
  if (tree.has("viewport")) {
    await device.press("under")
    await expectShown("viewport", false)
  }
})

test("a tap on a trigger opens its panel below it in its first frame, and another tap closes it", async () => {
  const trigger = await device.rect("trigger-guides")
  await open("guides", "Introduction")
  await expectText("viewport-side", "bottom")
  const unit = await scale()
  const viewport = await device.rect("viewport")
  const gap = viewport.y - (trigger.y + trigger.height)
  assert.ok(
    Math.abs(gap - 8 * unit) <= 2 * unit,
    `${gap} between trigger and panel, not ${8 * unit}`
  )
  assert.ok(
    Math.abs(viewport.x - trigger.x) <= 2 * unit,
    `panel at ${viewport.x}, not lined up with the trigger at ${trigger.x}`
  )
  await device.press("trigger-guides")
  await expectShown("viewport", false)
  await expectText("changes", "guides:trigger-press null:trigger-press")
})

test("another trigger takes the open panel over", async () => {
  await open("guides", "Introduction")
  await open("components", "Dialog")
  await expectShown("text-Introduction", false)
  const trigger = await device.rect("trigger-components")
  const viewport = await device.rect("viewport")
  const unit = await scale()
  assert.ok(
    Math.abs(viewport.x - trigger.x) <= 2 * unit,
    `panel at ${viewport.x}, not lined up with Components at ${trigger.x}`
  )
  await expectText("changes", "guides:trigger-press components:trigger-press")
})

test("a link runs its press and closes the menu", async () => {
  await open("components", "Dialog")
  await device.press("text-Tooltip")
  await expectText("visited", "Tooltip")
  await expectShown("viewport", false)
  await expectText("changes", "components:trigger-press null:link-press")
})

test("a press outside closes it and reaches what is under it", async () => {
  await open("guides", "Introduction")
  await device.press("under")
  await expectShown("viewport", false)
  await expectText("presses", "1")
  await expectText("changes", "guides:trigger-press null:outside-press")
})

test("Android's back closes it with the back reason", async (t) => {
  if (device.platform !== "android") {
    return t.skip("Android only")
  }
  await open("guides", "Introduction")
  await device.back()
  await expectShown("viewport", false)
  await expectText("changes", "guides:trigger-press null:back")
})
