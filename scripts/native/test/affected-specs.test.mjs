import assert from "node:assert/strict"
import { test } from "node:test"
import { commands, plan } from "../../affected-specs.mjs"

const planned = (...files) => {
  const changes = plan(files)
  return {
    touched: [...changes.touched.keys()].sort(),
    shared: [...changes.shared.keys()],
    runs: commands(changes),
  }
}

test("a native-only change plans no web spec", () => {
  for (const file of [
    "packages/react-native/src/use-primitive.tsx",
    "packages/react-native/src/button.tsx",
    "packages/react-native/package.json",
    "apps/native-playground/App.tsx",
    "packages/core/src/foundation/focus/focus-part.native.ts",
    "packages/core/src/components/select/select-native.ts",
    "packages/core/src/foundation/kernel/native-element.ts",
  ]) {
    assert.deepEqual(planned(file), { touched: [], shared: [], runs: [] }, file)
  }
})

test("a shared core change still runs the whole react project", () => {
  const { shared, runs } = planned(
    "packages/core/src/foundation/focus/focus-part.ts"
  )
  assert.deepEqual(shared, ["packages/core/src/foundation/focus/focus-part.ts"])
  assert.deepEqual(runs.at(-1), ["--project", "react"])
})

test("a core module named native that web reaches still plans web specs", () => {
  const { touched, shared } = planned(
    "packages/core/src/foundation/motion/presence-native.ts"
  )
  assert.ok(touched.length + shared.length > 0)
})

test("a web component change still plans its specs", () => {
  const { touched, shared } = planned("packages/react/src/button.tsx")
  assert.deepEqual(shared, [])
  assert.ok(touched.includes("button"))
})
