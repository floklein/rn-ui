import { afterEach, expect, test, vi } from "vitest"
import {
  command,
  type CommandData,
  type CommandOptions,
} from "../src/components/command/command"
import {
  backCommand,
  commandNative,
  escapeCommand,
  focusCommand,
  keyCommand,
  submitCommand,
  typeCommand,
} from "../src/components/command/command-native"
import { keep } from "../src/foundation/kernel/keep"
import { setNativeHost } from "../src/foundation/kernel/native-host"
import type { Part } from "../src/foundation/kernel/primitive-types"

vi.mock(
  "../src/foundation/platform/layers",
  () => import("../src/foundation/platform/layers.native")
)
vi.mock(
  "../src/foundation/focus/focus-part",
  () => import("../src/foundation/focus/focus-part.native")
)
vi.mock(
  "../src/foundation/kernel/order",
  () => import("../src/foundation/kernel/order.native")
)
vi.mock(
  "../src/foundation/platform/announce",
  () => import("../src/foundation/platform/announce.native")
)

const unmounts: (() => void)[] = []
afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount())
  setNativeHost(undefined)
})

function host() {
  const focused: Part[] = []
  const rendered: Part[] = []
  const announced: string[] = []
  setNativeHost({
    focus: (part) => focused.push(part),
    field: vi.fn(),
    announce: (text) => announced.push(text),
    activate: vi.fn(),
    compare: (a, b) => rendered.indexOf(a) - rendered.indexOf(b),
    isRTL: () => false,
    box: vi.fn(),
    follow: vi.fn(),
    adjustable: vi.fn(),
    listen: () => () => {},
    seen: () => undefined,
    scrollNear: vi.fn(),
    screenReader: () => () => {},
    reducedMotion: () => () => {},
  })
  return { focused, rendered, announced }
}

const items: CommandData = [
  "Calendar",
  "Calculator",
  { value: "Theme", label: "Theme", items: ["Light", "Dark"] },
]

// Mounts the parts a native adapter would: the field and the list, and the
// current page's commands, which mount and unmount as pages change.
async function mount(options: CommandOptions = {}) {
  const { rendered, focused, announced } = host()
  const instance = command({ id: "c", items, ...options })
  keep(instance)
  for (const slot of ["root", "input", "list"] as const) {
    const part = instance.part(slot, {})
    rendered.push(part)
    const cleanup = commandNative[slot]?.(part)
    unmounts.push(() => cleanup?.())
  }
  let cleanups: (() => void)[] = []
  let shown: unknown
  const render = () => {
    const page = instance.api.getPages().at(-1) ?? null
    if (page === shown) {
      return
    }
    shown = page
    cleanups.forEach((cleanup) => cleanup())
    cleanups = []
    const values =
      page === "Theme" ? ["Light", "Dark"] : ["Calendar", "Calculator", "Theme"]
    for (const value of values) {
      const part = instance.part("item", { id: value, value, label: value })
      rendered.push(part)
      const cleanup = commandNative.item!(part)
      cleanups.push(() => cleanup?.())
    }
  }
  instance.subscribe(render)
  render()
  unmounts.push(() => cleanups.forEach((cleanup) => cleanup()))
  await Promise.resolve()
  await Promise.resolve()
  return { instance, focused, announced }
}

test("typing filters the commands and highlights the best match, from the keyboard", async () => {
  const onQueryChange = vi.fn()
  const { instance } = await mount({ onQueryChange })
  typeCommand(instance.api, "calc")
  expect(onQueryChange).toHaveBeenCalledWith(
    "calc",
    expect.objectContaining({ reason: "input-change", source: "keyboard" })
  )
  expect(instance.api.getValue()).toBe("Calculator")
})

test("the return key runs the highlighted command", async () => {
  const onAction = vi.fn()
  const { instance } = await mount({ onAction })
  typeCommand(instance.api, "calc")
  submitCommand(instance.api)
  expect(onAction).toHaveBeenCalledWith("Calculator", {})
})

test("the return key on a command with a page opens it, with an empty field", async () => {
  const { instance } = await mount()
  typeCommand(instance.api, "them")
  submitCommand(instance.api)
  expect(instance.api.getPages()).toEqual(["Theme"])
  expect(instance.api.getQuery()).toBe("")
})

test("escape empties the field, then goes back a page", async () => {
  const { instance } = await mount({ defaultPages: ["Theme"] })
  typeCommand(instance.api, "da")
  escapeCommand(instance.api)
  expect(instance.api.getQuery()).toBe("")
  expect(instance.api.getPages()).toEqual(["Theme"])
  escapeCommand(instance.api)
  expect(instance.api.getPages()).toEqual([])
})

test("going back puts back the text typed on the page below", async () => {
  const onPagesChange = vi.fn()
  const { instance } = await mount({ onPagesChange })
  typeCommand(instance.api, "them")
  submitCommand(instance.api)
  backCommand(instance.api)
  expect(onPagesChange).toHaveBeenLastCalledWith(
    [],
    expect.objectContaining({ reason: "back" })
  )
  expect(instance.api.getQuery()).toBe("them")
})

test("Backspace goes back only from an empty field", async () => {
  const { instance } = await mount({ defaultPages: ["Theme"] })
  typeCommand(instance.api, "d")
  backCommand(instance.api)
  expect(instance.api.getPages()).toEqual(["Theme"])
})

test("a key event's Backspace goes back from an empty field, unless the field just reported it", async () => {
  const { instance } = await mount({ defaultPages: ["Theme", "Theme"] })
  backCommand(instance.api)
  keyCommand(instance.api, "Backspace")
  expect(instance.api.getPages()).toEqual(["Theme"])
  keyCommand(instance.api, "a")
  expect(instance.api.getPages()).toEqual(["Theme"])
  keyCommand(instance.api, "Backspace")
  expect(instance.api.getPages()).toEqual([])
})

test("typing clears a reported Backspace, so the next key event's goes back", async () => {
  const { instance } = await mount({ defaultPages: ["Theme"] })
  typeCommand(instance.api, "d")
  backCommand(instance.api)
  typeCommand(instance.api, "")
  keyCommand(instance.api, "Backspace")
  expect(instance.api.getPages()).toEqual([])
})

test("the highlighted command is announced once the user types, not as the list mounts", async () => {
  const { instance, announced } = await mount()
  expect(announced).toEqual([])
  typeCommand(instance.api, "calc")
  expect(announced).toEqual(["Calculator"])
})

test("typing and the return key keep focus in the field", async () => {
  const { instance, focused } = await mount()
  typeCommand(instance.api, "cal")
  submitCommand(instance.api)
  expect(focused).toEqual([])
})

test("keyboard focus on a command highlights it and keeps it from being announced", async () => {
  const { instance, announced } = await mount()
  typeCommand(instance.api, "ca")
  announced.length = 0
  focusCommand(
    instance.part("item", { id: "Calculator", value: "Calculator" }, true)
  )
  expect(instance.api.getValue()).toBe("Calculator")
  expect(announced).toEqual([])
  focusCommand(instance.part("input", {}, true))
  typeCommand(instance.api, "cal")
  expect(announced).toEqual(["Calendar"])
})

test("the controller's focus asks the host to focus the field", async () => {
  const { instance, focused } = await mount()
  instance.api.focus()
  expect(focused.map((part) => part.slot)).toEqual(["input"])
})
