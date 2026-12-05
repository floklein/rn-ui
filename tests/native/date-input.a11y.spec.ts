import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("date-input.a11y")

beforeEach(() => device.open("fixture-date-input"))

test("the platform tree at first", async () => {
  await device.saveTree("first")
  const tree = await device.tree()
  for (const [id, label] of [
    ["start-month", "Start date, month"],
    ["start-day", "Start date, day"],
    ["start-year", "Start date, year"],
    ["time-hour", "Meeting time, hour"],
    ["time-minute", "Meeting time, minute"],
    ["time-dayPeriod", "Meeting time, AM/PM"],
  ]) {
    assert.equal(tree.get(id)?.label, label, id)
    assert.equal(tree.get(id)?.enabled, true, id)
  }
  assert.equal(tree.get("locked-day")?.enabled, false)
  // UiAutomator lists every view, so Android shows the text hidden.
  const hidden =
    device.platform === "ios"
      ? ![...tree.values()].some((node) => node.text === "/")
      : [...(await device.driver.getPageSource()).matchAll(/<[^>]*"\/"[^>]*>/g)]
          .map(([tag]) => tag)
          .every((tag) => tag.includes('a11y-important="false"'))
  assert.ok(hidden, "the text between segments is hidden")
})

test("the platform tree once a controller sets the value", async () => {
  await device.press("set-start")
  await device.expectTree((tree) =>
    assert.equal(tree.get("start-day")?.value, "25")
  )
  await device.saveTree("set")
})

test("no audit issues at first", async () => {
  assert.deepEqual(await device.audit(), [])
})
