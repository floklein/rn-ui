// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import { autocomplete } from "../src/components/autocomplete/autocomplete"
import { combobox } from "../src/components/combobox/combobox"
import { command } from "../src/components/command/command"
import { select } from "../src/components/select/select"
import { release } from "../src/foundation/kernel/keep"
import { mount } from "../src/testing"

const items = [
  { value: "next", label: "Next.js" },
  { value: "astro", label: "Astro" },
]

// The announcement waits 500 ms; these are the waits of that length still pending.
const waits = new Set<unknown>()
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
  waits.clear()
  const set = globalThis.setTimeout
  const clear = globalThis.clearTimeout
  vi.spyOn(globalThis, "setTimeout").mockImplementation(((
    run: () => void,
    ms?: number
  ) => {
    const handle: unknown = set(() => {
      waits.delete(handle)
      run()
    }, ms)
    if (ms === 500) {
      waits.add(handle)
    }
    return handle
  }) as typeof setTimeout)
  vi.spyOn(globalThis, "clearTimeout").mockImplementation((handle) => {
    waits.delete(handle)
    clear(handle)
  })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  document.body.replaceChildren()
})

const searches = [
  {
    name: "select",
    mount: () =>
      mount(
        select,
        { items },
        "<root><trigger></trigger><content><input><list></list></content></root>"
      ),
    open: (api: any) => api.setOpen(true),
    type: (api: any) => api.setQuery("ne"),
    close: (api: any) => api.setOpen(false),
  },
  {
    name: "combobox",
    mount: () =>
      mount(
        combobox,
        { items },
        "<root><input><content><list></list></content></root>"
      ),
    open: () => {},
    type: (api: any) => api.internal.typed("ne"),
    close: (api: any) => api.setOpen(false),
  },
  {
    name: "autocomplete",
    mount: () =>
      mount(
        autocomplete,
        { items },
        "<root><input><content><list></list></content></root>"
      ),
    open: () => {},
    type: (api: any) => api.internal.typeText("ne", false),
    close: (api: any) => api.setOpen(false),
  },
  {
    name: "command",
    mount: () => mount(command, { items }, "<root><input><list></list></root>"),
    open: () => {},
    type: (api: any) => api.setQuery("ne"),
  },
]

async function typed(search: (typeof searches)[number]) {
  const mounted = search.mount()
  search.open(mounted.api)
  await Promise.resolve()
  search.type(mounted.api)
  await Promise.resolve()
  expect(waits.size).toBe(1)
  return mounted
}

describe("result-count announcement timer", () => {
  test.each(searches)(
    "$name says the count once typing pauses",
    async (search) => {
      const mounted = await typed(search)
      vi.advanceTimersByTime(500)
      expect(mounted.announced).toEqual(["1 result"])
      mounted.unmount()
    }
  )

  test.each(searches)("$name clears it when destroyed", async (search) => {
    const mounted = await typed(search)
    mounted.unmount()
    expect(waits.size).toBe(0)
  })

  test.each(searches.filter((search) => search.close))(
    "$name clears it when the list closes",
    async (search) => {
      const mounted = await typed(search)
      search.close!(mounted.api)
      await Promise.resolve()
      expect(waits.size).toBe(0)
      mounted.unmount()
    }
  )

  test("a hidden instance clears it, like one React's <Activity> hides", () => {
    const instance = combobox({ id: "hidden", items })
    instance.api.internal.typed("ne")
    expect(waits.size).toBe(1)
    release(instance)
    expect(waits.size).toBe(0)
    instance.destroy()
  })
})
