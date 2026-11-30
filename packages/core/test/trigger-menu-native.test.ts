import { afterEach, expect, test, vi } from "vitest"
import {
  triggerMenu,
  type TriggerMenuOptions,
} from "../src/components/trigger-menu/trigger-menu"
import {
  triggerMenuEditor,
  triggerMenuNative,
} from "../src/components/trigger-menu/trigger-menu-native"
import { withSource } from "../src/foundation/kernel/details"
import { keep } from "../src/foundation/kernel/keep"
import { setNativeHost } from "../src/foundation/kernel/native-host"
import type { Part } from "../src/foundation/kernel/primitive-types"
import { press } from "../src/renderer"

vi.mock(
  "../src/foundation/platform/layers",
  () => import("../src/foundation/platform/layers.native")
)
vi.mock(
  "../src/foundation/focus/focus-part",
  () => import("../src/foundation/focus/focus-part.native")
)
vi.mock(
  "../src/foundation/motion/exit",
  () => import("../src/foundation/motion/exit.native")
)
vi.mock(
  "../src/foundation/kernel/order",
  () => import("../src/foundation/kernel/order.native")
)
vi.mock(
  "../src/foundation/platform/announce",
  () => import("../src/foundation/platform/announce.native")
)
vi.mock(
  "../src/components/trigger-menu/trigger-menu-keys",
  () => import("../src/components/trigger-menu/trigger-menu-keys.native")
)

const unmounts: (() => void)[] = []
afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount?.())
  setNativeHost(undefined)
})

function host() {
  const focused: Part[] = []
  const announced: string[] = []
  let layers: { back: () => boolean } | undefined
  setNativeHost({
    focus: (part) => focused.push(part),
    field: vi.fn(),
    announce: (text) => announced.push(text),
    activate: vi.fn(),
    compare: () => 0,
    isRTL: () => false,
    box: vi.fn(),
    follow: vi.fn(),
    adjustable: vi.fn(),
    listen: (input) => {
      layers = input
      return () => (layers = undefined)
    },
    seen: () => undefined,
    scrollNear: vi.fn(),
    screenReader: () => () => {},
    reducedMotion: () => () => {},
  })
  return { focused, announced, back: () => layers?.back() }
}

const people = [
  { value: "hollis", label: "Hollis Grant" },
  { value: "ines", label: "Inès Moreau" },
]

const commands = [
  {
    value: "status",
    label: "status",
    arguments: [
      { name: "status", required: true, items: ["available", "busy"] },
    ],
  },
  { value: "away", label: "away", after: "submit" as const },
]

// Mounts the parts a native adapter would: the field with its editor at once,
// and the content with the visible data items while it's mounted.
function mount(
  options: Partial<TriggerMenuOptions> = {},
  { field = "input" as "input" | "multiline", submit = vi.fn() } = {}
) {
  const instance = triggerMenu({
    id: "t",
    triggers: [
      { char: "@", items: people },
      { char: "/", boundary: "start", items: commands },
    ],
    ...options,
  })
  keep(instance)
  const input = instance.part("input", {})
  const written: { text: string; selection?: { start: number } }[] = []
  const editor = triggerMenuEditor(input, {
    write: (text, selection) => written.push({ text, selection }),
    submit,
  })
  instance.api.internal.setOwnEditor(editor, field)
  editor.focusText()
  unmounts.push(() => instance.api.internal.setOwnEditor(undefined))
  let cleanups: ((() => void) | void)[] = []
  const parts: Record<string, Part> = {}
  const render = () => {
    cleanups.forEach((cleanup) => cleanup?.())
    cleanups = []
    if (!instance.get().mounted) {
      return
    }
    for (const entry of instance.get().items ?? []) {
      const item =
        typeof entry === "string"
          ? { value: entry, label: entry }
          : (entry as { value: string; label: string })
      const part = instance.part("item", {
        id: item.value,
        value: item.value,
        label: item.label,
      })
      parts[item.value] = part
      cleanups.push(triggerMenuNative.item!(part))
    }
    cleanups.push(triggerMenuNative.content!(instance.part("content", {})))
  }
  let lastItems: unknown
  let lastMounted = false
  instance.subscribe(() => {
    const { items, mounted } = instance.get()
    if (items === lastItems && mounted === lastMounted) {
      return
    }
    lastItems = items
    lastMounted = mounted
    render()
  })
  unmounts.push(() => cleanups.forEach((cleanup) => cleanup?.()))
  return { instance, editor, input, parts, written, submit }
}

const flush = () => new Promise((resolve) => setTimeout(resolve))

test("typing a trigger opens the menu before the caret is reported", async () => {
  host()
  const { instance, editor } = mount()
  editor.typeText("hi @")
  await flush()
  expect(instance.get().open).toBe(true)
  expect(instance.get().trigger).toBe("@")
  editor.selectText({ start: 4, end: 4 })
  editor.typeText("hi @in")
  await flush()
  expect(instance.get().query).toBe("in")
  expect(
    instance.api.internal.listbox.entries().map((entry) => entry.key)
  ).toEqual(["ines"])
})

test("moving the caret out of the match closes the menu", async () => {
  host()
  const onOpenChange = vi.fn()
  const { instance, editor } = mount({ onOpenChange })
  editor.typeText("hi @")
  await flush()
  editor.selectText({ start: 1, end: 1 })
  expect(instance.get().open).toBe(false)
  expect(onOpenChange).toHaveBeenLastCalledWith(
    false,
    expect.objectContaining({ reason: "caret-move" })
  )
})

test("pressing a suggestion writes it in with the caret after it", async () => {
  host()
  const { instance, editor, parts, written } = mount()
  editor.typeText("hi @")
  await flush()
  press(parts.ines, parts.ines.props)!()
  expect(written.at(-1)).toEqual({
    text: "hi @Inès Moreau ",
    selection: { start: 16, end: 16 },
  })
  expect(editor.selection()).toEqual({ start: 16, end: 16 })
  expect(instance.get().open).toBe(false)
})

test("a tap right after an insertion moves the caret, though iOS never reports the caret it was given", async () => {
  host()
  const { instance, editor, parts } = mount()
  editor.typeText("/")
  editor.selectText({ start: 1, end: 1 })
  await flush()
  press(parts.status, parts.status.props)!()
  await flush()
  expect(instance.get().argument).toBe("status")
  expect(editor.selectText({ start: 1, end: 1 })).toBe(true)
  expect(instance.get().open).toBe(false)
})

test("the caret a refused new line reports is dropped", async () => {
  host()
  const { instance, editor } = mount({}, { field: "multiline" })
  editor.typeText("/")
  await flush()
  editor.typeText("/\n")
  expect(instance.get().argument).toBe("status")
  expect(editor.selectText({ start: 2, end: 2 })).toBe(false)
  expect(instance.get().argument).toBe("status")
  expect(editor.selection()).toEqual({ start: 8, end: 8 })
})

test("the return key chooses the highlighted suggestion", async () => {
  host()
  const { instance, editor, written } = mount()
  expect(editor.submitText()).toBe(false)
  editor.typeText("@h")
  await flush()
  expect(editor.submitText()).toBe(true)
  expect(written.at(-1)?.text).toBe("@Hollis Grant ")
  expect(instance.get().open).toBe(false)
})

test("the return key accepts an argument, and an item can submit", async () => {
  host()
  const onSelect = vi.fn()
  const { editor, written, submit } = mount({ onSelect })
  editor.typeText("/st")
  await flush()
  editor.submitText()
  editor.typeText("/status bu")
  await flush()
  editor.submitText()
  expect(written.at(-1)?.text).toBe("/status busy ")
  expect(onSelect).toHaveBeenCalledWith(
    "status",
    expect.objectContaining({ arguments: { status: "busy" } })
  )
  editor.typeText("/aw")
  await flush()
  editor.submitText()
  expect(submit).toHaveBeenCalled()
})

test("a new line in a multiline field chooses while the menu is open", async () => {
  host()
  const { editor, written } = mount({}, { field: "multiline" })
  editor.typeText("@h")
  await flush()
  editor.typeText("@h\n")
  expect(written.at(-1)?.text).toBe("@Hollis Grant ")
  editor.typeText("@Hollis Grant \n")
  expect(written.at(-1)?.text).toBe("@Hollis Grant \n")
})

test("Back dismisses the match until its trigger is typed again", async () => {
  const { back } = host()
  const onOpenChange = vi.fn()
  const { instance, editor } = mount({ onOpenChange })
  editor.typeText("@")
  await flush()
  expect(back()).toBe(true)
  expect(onOpenChange).toHaveBeenLastCalledWith(
    false,
    expect.objectContaining({ reason: "escape-key" })
  )
  editor.typeText("@h")
  await flush()
  expect(instance.get().open).toBe(false)
})

test("a screen reader choosing a suggestion goes back to the field", async () => {
  const { focused } = host()
  const { editor, parts, input } = mount()
  editor.typeText("@")
  await flush()
  withSource("virtual", () => press(parts.ines, parts.ines.props)!())
  expect(focused).toEqual([input])
})

test("the controller's focus starts editing the field", () => {
  const { focused } = host()
  const { instance, input } = mount()
  instance.api.focus()
  expect(focused).toEqual([input])
})

test("the count is announced without the web's keys", async () => {
  const { announced } = host()
  const { editor } = mount()
  editor.typeText("@")
  await flush()
  expect(announced.at(-1)).toBe("2 suggestions")
})
