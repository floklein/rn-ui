import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("token-input")

const backspace = ""

// The Android keyboard pushes the fixture's readouts off the screen, where
// UiAutomator can't read them.
async function closeKeyboard() {
  if (
    device.platform === "android" &&
    (await device.driver.isKeyboardShown())
  ) {
    await device.driver.hideKeyboard()
  }
}

// The iOS keyboard stays up over the focus button, where a press would type
// a letter. On Android, focus() skips a field still focused after its
// keyboard was hidden, and only a tap on the field brings the keyboard back.
async function startEditing() {
  if (!(await device.driver.isKeyboardShown())) {
    await device.press((await device.focused()) === "to" ? "to" : "focus-to")
    await device.driver.waitUntil(() => device.driver.isKeyboardShown())
  }
  await device.driver.waitUntil(async () => (await device.focused()) === "to", {
    timeoutMsg: "focus isn't on the field",
  })
}

beforeEach(() => device.open("fixture-token-input"))

test("typing goes after the tokens, and Backspace removes a token only once the field is empty", async () => {
  await startEditing()
  await device.type("h")
  await device.type("i")
  await device.type(backspace)
  await device.type(backspace)
  await closeKeyboard()
  await device.expectTree((tree) => {
    assert.ok(tree.get("token-lin"), "Lin is still there")
    assert.match(
      tree.get("changes")?.text ?? "",
      /value:\[Ada\]\[Lin\]:input-change:keyboard$/
    )
  })
  await startEditing()
  await device.type(backspace)
  await closeKeyboard()
  await device.expectTree((tree) => {
    assert.equal(tree.get("token-lin"), undefined)
    assert.ok(tree.get("token-ada"))
    assert.match(
      tree.get("changes")?.text ?? "",
      /value:\[Ada\]:input-change:keyboard$/
    )
  })
})

test("a token's remove button removes it", async () => {
  const box = await device.rect("token-ada")
  await device.tapAt(box.x + box.width - 12, box.y + box.height / 2)
  await device.expectTree((tree) => {
    assert.equal(tree.get("token-ada"), undefined)
    assert.ok(tree.get("token-lin"))
    assert.match(
      tree.get("changes")?.text ?? "",
      /value:\[Lin\]:remove-press:touch$/
    )
  })
})

test("a controller adds a token to the row", async () => {
  await device.press("add-wren")
  await device.expectTree((tree) => {
    assert.ok(tree.get("token-wren"))
    assert.match(
      tree.get("changes")?.text ?? "",
      /value:\[Ada\]\[Lin\]\[Wren\]:/
    )
  })
})

test("the return key submits the value", async () => {
  await startEditing()
  await device.type("o")
  await device.type("k")
  await device.type("\n")
  await closeKeyboard()
  await device.expectTree((tree) =>
    assert.match(tree.get("changes")?.text ?? "", /submit:\[Ada\]\[Lin\]ok$/i)
  )
})
