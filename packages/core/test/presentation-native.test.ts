import { afterEach, expect, test, vi } from "vitest"
import { createStore } from "../src/foundation/kernel/store"
import { sheets } from "../src/foundation/popups/native-sheet"
import type { Popup } from "../src/foundation/popups/popup"
import { presentSheets } from "../src/foundation/popups/present-sheets"
import { createPresentation } from "../src/foundation/popups/presentation.native"

afterEach(() => {
  delete sheets.phone
  delete sheets.present
  vi.restoreAllMocks()
})

function presentation(setting: "auto" | "sheet" | "dialog") {
  const store = createStore(
    { open: false, presentation: "dialog" as string },
    []
  )
  const created = createPresentation(
    store,
    () => ({}) as Popup,
    () => setting,
    "dialog"
  )
  return { ...created, store }
}

test("without the sheet entry, sheet and auto resolve to the popup's own form, and sheet warns", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  expect(presentation("auto").resolve()).toBe("dialog")
  expect(presentation("sheet").resolve()).toBe("dialog")
  expect(warn.mock.calls.join("\n")).toMatch(/@ui-sdk\/react-native\/sheet/)
})

test("with the sheet entry, sheet presents as a sheet from the start, and auto follows phone()", () => {
  let phone = true
  presentSheets({ phone: () => phone })
  expect(presentation("sheet").store.get().presentation).toBe("sheet")
  const auto = presentation("auto")
  auto.open()
  expect(auto.store.get().presentation).toBe("sheet")
  phone = false
  auto.open()
  expect(auto.store.get().presentation).toBe("dialog")
  expect(presentation("dialog").resolve()).toBe("dialog")
})
