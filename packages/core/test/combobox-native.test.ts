import { afterEach, expect, test, vi } from "vitest"
import {
  combobox,
  type ComboboxOptions,
} from "../src/components/combobox/combobox"
import {
  comboboxNative,
  backspaceCombobox,
  fitComboboxChips,
  pressComboboxTrigger,
  submitCombobox,
  typeCombobox,
} from "../src/components/combobox/combobox-native"
import {
  comboboxChips,
  comboboxCreate,
} from "../src/components/combobox/combobox-parts"
import { withSource } from "../src/foundation/kernel/details"
import { keep } from "../src/foundation/kernel/keep"
import {
  type NativeInput,
  type NativeSeen,
  setNativeHost,
} from "../src/foundation/kernel/native-host"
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
  "../src/foundation/forms/form",
  () => import("../src/foundation/forms/form.native")
)

const unmounts: (() => void)[] = []
afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount?.())
  setNativeHost(undefined)
})

function host() {
  const focused: Part[] = []
  const announced: string[] = []
  const rendered: Part[] = []
  let input: NativeInput | undefined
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
    listen: (given) => {
      input = given
      return () => {}
    },
    seen: (part) =>
      part.slot === "create"
        ? ({ text: "Create “Kiwi”" } as NativeSeen)
        : undefined,
    scrollNear: vi.fn(),
    screenReader: () => () => {},
    reducedMotion: () => () => {},
  })
  return { focused, announced, rendered, back: () => input?.back() }
}

const fruits = ["Apple", "Banana", "Cherry", "Kumquat"]

// Mounts the parts a native adapter would: the label, input and trigger at
// once, and the content with its items, and a create option while it shows.
function mount(
  options: ComboboxOptions<any, any> = {},
  {
    create,
    later = false,
  }: { create?: Record<string, unknown>; later?: boolean } = {}
) {
  const instance = combobox({ id: "c", ...options })
  keep(instance)
  if (create) {
    instance.use(comboboxCreate)
  }
  const always = {} as Record<"label" | "input" | "trigger", Part>
  for (const slot of ["label", "input", "trigger"] as const) {
    const part = instance.part(slot, {})
    always[slot] = part
    unmounts.push(comboboxNative[slot]?.(part) ?? (() => {}))
  }
  let mounted = false
  let cleanups: ((() => void) | void)[] = []
  const parts: Record<string, Part> = {}
  const render = () => {
    if (instance.get().mounted && !mounted) {
      mounted = true
      for (const value of fruits) {
        const part = instance.part("item", { id: value, value, label: value })
        parts[value] = part
        cleanups.push(comboboxNative.item!(part))
      }
      if (create) {
        const part = instance.part("create" as never, create as never)
        parts.create = part
        cleanups.push(comboboxNative.create!(part))
      }
      const content = instance.part("content", {})
      cleanups.push(comboboxNative.content!(content))
    } else if (!instance.get().mounted && mounted) {
      mounted = false
      cleanups.forEach((cleanup) => cleanup?.())
      cleanups = []
    }
  }
  // An adapter mounts the content in a render after the list opens.
  instance.subscribe(later ? () => queueMicrotask(render) : render)
  render()
  unmounts.push(() => cleanups.forEach((cleanup) => cleanup?.()))
  return { instance, ...always, parts }
}

const slots = (parts: Part[]) =>
  parts.map((part) => (part.slot === "item" ? part.key : part.slot))

test("typing filters the list and opens it with focus left in the input", () => {
  const { focused } = host()
  const { instance } = mount()
  typeCombobox(instance.api, "an")
  expect(instance.get().query).toBe("an")
  expect(instance.get().open).toBe(true)
  expect(
    instance.api.internal.listbox.entries().map((entry) => entry.key)
  ).toEqual(["Banana"])
  expect(focused).toEqual([])
})

test("the highlight that typing moves is announced, and selected stays the committed value", () => {
  const { announced } = host()
  const { instance } = mount({ items: fruits, autoHighlight: true })
  typeCombobox(instance.api, "c")
  typeCombobox(instance.api, "b")
  expect(instance.get().highlighted).toBe("Banana")
  expect(announced).toContain("Banana")
  expect(instance.get().value).toBe(null)
})

test("submitting chooses the highlighted item, puts its label in the input and closes the list", () => {
  host()
  const onValueChange = vi.fn()
  const { instance } = mount({
    items: fruits,
    autoHighlight: true,
    onValueChange,
  })
  typeCombobox(instance.api, "ch")
  submitCombobox(instance.api)
  expect(instance.get().value).toBe("Cherry")
  expect(instance.get().query).toBe("Cherry")
  expect(instance.get().open).toBe(false)
  expect(onValueChange).toHaveBeenCalledWith(
    "Cherry",
    expect.objectContaining({ reason: "item-press" })
  )
})

test("submitting with nothing highlighted chooses the item whose label is the text", () => {
  host()
  const { instance } = mount({ items: fruits })
  typeCombobox(instance.api, "banana")
  submitCombobox(instance.api)
  expect(instance.get().value).toBe("Banana")
})

test("with allowCustomValue, submitting text that matches nothing makes it the value", () => {
  host()
  const { instance } = mount({ items: fruits, allowCustomValue: true })
  typeCombobox(instance.api, "Kiwi")
  submitCombobox(instance.api)
  expect(instance.get().value).toBe("Kiwi")
  expect(instance.get().open).toBe(false)
})

test("submitting with the create option shown creates from the text", () => {
  host()
  const onCreate = vi.fn()
  const { instance } = mount({ items: fruits }, { create: { onCreate } })
  typeCombobox(instance.api, "Kiwi")
  submitCombobox(instance.api)
  expect(onCreate).toHaveBeenCalledWith("Kiwi")
})

test("the create option says its text when it's highlighted", () => {
  const { announced } = host()
  const { instance } = mount(
    { items: fruits, autoHighlight: true },
    { create: {} }
  )
  typeCombobox(instance.api, "K")
  typeCombobox(instance.api, "Kiwi")
  expect(announced).toContain("Create “Kiwi”")
})

test("submitting while the list is closed does nothing", () => {
  host()
  const { instance } = mount({ items: fruits, defaultValue: "Apple" })
  submitCombobox(instance.api)
  expect(instance.get().value).toBe("Apple")
  expect(instance.get().open).toBe(false)
})

test("closing with text nobody chose puts the value's label back", () => {
  host()
  const { instance } = mount({ items: fruits, defaultValue: "Apple" })
  typeCombobox(instance.api, "zz")
  instance.api.internal.hide({ reason: "outside-press" })
  expect(instance.get().query).toBe("Apple")
  expect(instance.get().value).toBe("Apple")
})

test("with multiple, pressing items toggles them and keeps the list open", () => {
  host()
  const { instance, trigger, parts } = mount({ items: fruits, multiple: true })
  pressComboboxTrigger(trigger, "touch")
  press(parts.Apple, parts.Apple.props)!()
  press(parts.Cherry, parts.Cherry.props)!()
  expect(instance.get().value).toEqual(["Apple", "Cherry"])
  expect(instance.get().open).toBe(true)
})

test("a chip's remove button removes its value and says so", () => {
  const { announced } = host()
  const { instance } = mount({
    items: fruits,
    multiple: true,
    defaultValue: ["Apple", "Banana"],
  })
  instance.use(comboboxChips)
  const remove = instance.part(
    "chip-remove" as never,
    {
      id: "Apple",
      value: "Apple",
    } as never
  )
  press(remove, remove.props)!()
  expect(instance.get().value).toEqual(["Banana"])
  expect(announced.join(" ")).toMatch(/Apple/)
})

test("a chip's remove button and Clear send focus back to the input", () => {
  const { focused } = host()
  const { instance } = mount({
    items: fruits,
    multiple: true,
    defaultValue: ["Apple", "Banana"],
  })
  instance.use(comboboxChips)
  const remove = instance.part(
    "chip-remove" as never,
    {
      id: "Apple",
      value: "Apple",
    } as never
  )
  press(remove, remove.props)!()
  const clear = instance.part("clear", {})
  press(clear, clear.props)!()
  expect(instance.get().value).toEqual([])
  expect(slots(focused)).toEqual(["input", "input"])
})

test("Backspace in the empty input removes the last chip", () => {
  host()
  const { instance } = mount({
    items: fruits,
    multiple: true,
    defaultValue: ["Apple", "Banana"],
  })
  backspaceCombobox(instance.api)
  expect(instance.get().value).toEqual(["Apple"])
})

test("Backspace with text, or in a single combobox, removes nothing", () => {
  host()
  const multiple = mount({
    items: fruits,
    multiple: true,
    defaultValue: ["Apple"],
  })
  typeCombobox(multiple.instance.api, "b")
  backspaceCombobox(multiple.instance.api)
  expect(multiple.instance.get().value).toEqual(["Apple"])
  const single = mount({ items: fruits, defaultValue: "Apple" })
  single.instance.api.setQuery("")
  backspaceCombobox(single.instance.api)
  expect(single.instance.get().value).toBe("Apple")
})

test("chips that don't fit beside the input collapse into the overflow", () => {
  host()
  const { instance } = mount({
    items: fruits,
    multiple: true,
    defaultValue: ["Apple", "Banana", "Cherry"],
  })
  instance.use(comboboxChips)
  fitComboboxChips(instance.api, {
    available: 200,
    gap: 4,
    widths: [60, 60, 60],
    overflow: 30,
    reserve: 40,
  })
  expect(instance.get().visibleChips).toBe(1)
  fitComboboxChips(instance.api, {
    available: 400,
    gap: 4,
    widths: [60, 60, 60],
    overflow: 30,
    reserve: 40,
  })
  expect(instance.get().visibleChips).toBe(null)
})

test("a screen reader's press on the trigger moves focus to the selected item", () => {
  const { focused } = host()
  const { instance, trigger } = mount({ items: fruits, defaultValue: "Banana" })
  pressComboboxTrigger(trigger, "virtual")
  expect(instance.get().open).toBe(true)
  expect(instance.get().focusInList).toBe(true)
  expect(slots(focused)).toEqual(["Banana"])
})

test("a touch on the trigger opens the list and leaves focus alone, and closes it again", () => {
  const { focused } = host()
  const { instance, trigger } = mount()
  pressComboboxTrigger(trigger, "touch")
  expect(instance.get().open).toBe(true)
  expect(focused).toEqual([])
  pressComboboxTrigger(trigger, "touch")
  expect(instance.get().open).toBe(false)
})

test("a screen reader choosing an item goes back to the input", () => {
  const { focused } = host()
  const { instance, trigger, parts } = mount()
  pressComboboxTrigger(trigger, "virtual")
  focused.length = 0
  withSource("virtual", () => press(parts.Cherry, parts.Cherry.props)!())
  expect(instance.get().value).toBe("Cherry")
  expect(slots(focused)).toEqual(["input"])
})

test("a screen reader's press on the trigger moves focus into a list that mounts after it opens, and Back hands it to the input", async () => {
  const { focused, back } = host()
  const { instance, trigger } = mount(
    { items: fruits, defaultValue: "Banana" },
    { later: true }
  )
  pressComboboxTrigger(trigger, "virtual")
  await Promise.resolve()
  expect(slots(focused)).toEqual(["Banana"])
  back()
  expect(instance.get().open).toBe(false)
  expect(slots(focused)).toEqual(["Banana", "input"])
})

test("Back from a list a touch opened leaves focus alone", async () => {
  const { focused, back } = host()
  const { instance, trigger } = mount({}, { later: true })
  pressComboboxTrigger(trigger, "touch")
  await Promise.resolve()
  back()
  expect(instance.get().open).toBe(false)
  expect(focused).toEqual([])
})

test("the controller's focus and the label's press focus the input", () => {
  const { focused } = host()
  const { instance, label } = mount()
  instance.api.focus()
  press(label, label.props)!()
  expect(slots(focused)).toEqual(["input", "input"])
})

test("a disabled combobox doesn't take typing", () => {
  host()
  const { instance } = mount({ disabled: true })
  typeCombobox(instance.api, "a")
  expect(instance.get().query).toBe("")
  expect(instance.get().open).toBe(false)
})
