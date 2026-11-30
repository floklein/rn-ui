import { afterEach, expect, test, vi } from "vitest"
import { tree, type TreeOptions } from "../src/components/tree/tree"
import {
  expandTreeItem,
  focusTreeItem,
  treeNative,
} from "../src/components/tree/tree-native"
import { keep } from "../src/foundation/kernel/keep"
import { setNativeHost } from "../src/foundation/kernel/native-host"
import type { Part } from "../src/foundation/kernel/primitive-types"
import { press } from "../src/renderer"

vi.mock(
  "../src/foundation/focus/focus-part",
  () => import("../src/foundation/focus/focus-part.native")
)
vi.mock(
  "../src/foundation/kernel/order",
  () => import("../src/foundation/kernel/order.native")
)

const unmounts: (() => void)[] = []
afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount())
  setNativeHost(undefined)
})

function host() {
  const focused: Part[] = []
  const rendered: Part[] = []
  setNativeHost({
    focus: (part) => focused.push(part),
    field: vi.fn(),
    announce: vi.fn(),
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
  return { focused, rendered }
}

const flush = () =>
  new Promise((resolve) => queueMicrotask(() => resolve(undefined)))

const files = [
  { value: "src", parent: null, branch: true },
  { value: "src/index.ts", parent: "src" },
  { value: "README.md", parent: null },
]

// Mounts the items a native adapter would, in the order given.
function mount(options: TreeOptions = {}, rendered: Part[] = []) {
  const instance = tree({ id: "t", ...options })
  keep(instance)
  const parts: Record<string, Part> = {}
  for (const item of files) {
    const part = instance.part("item", item)
    parts[item.value] = part
    rendered.push(part)
    const unbind = treeNative.item!(part)
    unmounts.push(() => unbind?.())
  }
  return { instance, parts }
}

const keys = (parts: Part[]) => parts.map((part) => part.key)

test("pressing a branch selects and expands it, with no element", () => {
  host()
  const { instance, parts } = mount()
  press(parts.src, parts.src.props)!()
  expect(instance.get().value).toBe("src")
  expect(instance.get().expanded).toEqual(["src"])
})

test("expanding and collapsing an item acts as its indicator, without selecting", () => {
  host()
  const onExpandedChange = vi.fn()
  const { instance, parts } = mount({ onExpandedChange })
  expandTreeItem(parts.src, true)
  expandTreeItem(parts.src, true)
  expect(onExpandedChange).toHaveBeenCalledTimes(1)
  expect(onExpandedChange).toHaveBeenLastCalledWith(
    ["src"],
    expect.objectContaining({ reason: "trigger-press" })
  )
  expandTreeItem(parts.src, false)
  expect(instance.get().expanded).toEqual([])
  expect(instance.get().value).toBe(null)
})

test("keyboard focus on an item keeps the tab stop there and reports it to onHighlight", async () => {
  const { focused } = host()
  const onHighlight = vi.fn()
  const { instance, parts } = mount({ onHighlight })
  await flush()
  focusTreeItem(parts["README.md"])
  expect(onHighlight).toHaveBeenLastCalledWith(
    "README.md",
    expect.objectContaining({ index: 1 })
  )
  instance.api.focus()
  expect(keys(focused)).toEqual(["README.md"])
})

test("the controller's focus asks the host to focus the selected item", async () => {
  const { focused } = host()
  const { instance } = mount({ defaultValue: "README.md" })
  await flush()
  instance.api.focus()
  expect(keys(focused)).toEqual(["README.md"])
})

test("checking a branch checks the items joined inside it", async () => {
  host()
  const { instance } = mount({ checkable: true, mode: "none" })
  await flush()
  instance.api.setChecked(["src/index.ts"])
  expect(instance.api.checkedState("src")).toBe(true)
})
