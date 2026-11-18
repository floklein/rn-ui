import assert from "node:assert/strict"
import { readdirSync } from "node:fs"
import path from "node:path"
import { beforeEach, test } from "node:test"
import { useDevice } from "./device.ts"

const device = useDevice("tree")

const expectText = (id: string, text: string) =>
  device.expectTree((tree) => assert.equal(tree.get(id)?.text, text))

beforeEach(() => device.open("fixture-tree"))

test("pressing a branch selects it and shows its items, and pressing it again hides them", async () => {
  await device.press("src")
  await device.expectTree((tree) => assert.ok(tree.has("index")))
  await device.press("src")
  await device.expectTree((tree) => assert.equal(tree.has("index"), false))
  await expectText(
    "changes",
    "value=src:item-press expanded=src:item-press expanded=:item-press"
  )
})

test("pressing the indicator expands without selecting", async () => {
  await device.press("src-indicator")
  await device.expectTree((tree) => assert.ok(tree.has("lib")))
  await expectText("changes", "expanded=src:trigger-press")
})

test("a disabled item can't be selected", async () => {
  await device.press("readme")
  await device.press("src")
  await expectText("changes", "value=src:item-press expanded=src:item-press")
})

test("checking a leaf leaves its branch mixed, and checking the branch checks both leaves", async () => {
  await device.press("react-check")
  await device.press("frontend-check")
  await expectText("changes", "checked=react checked=react+vue")
})

test("the controller expands every branch", async () => {
  await device.press("expand-all")
  await device.expectTree((tree) => assert.ok(tree.has("util")))
})

test("each example opens", async () => {
  const folder = path.join(
    import.meta.dirname,
    "../../examples/components/tree/react-native"
  )
  for (const file of readdirSync(folder)) {
    await device.open(`screen-tree-${path.basename(file, ".tsx")}`)
    await device.expectTree((tree) => assert.ok(tree.size > 1))
  }
})
