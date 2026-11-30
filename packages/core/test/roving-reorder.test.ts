// @vitest-environment jsdom
// Items that only move, with none joining or leaving, still reach what depends on their order.
import { afterEach, expect, test, vi } from "vitest"
import { carousel } from "../src/components/carousel/carousel"
import { createRovingFocus } from "../src/foundation/focus/roving-focus"
import { bind, press } from "../src/foundation/kernel/part"
import { createStore } from "../src/foundation/kernel/store"

afterEach(() => document.body.replaceChildren())

const tick = () => new Promise((resolve) => setTimeout(resolve))

test("a roving group hears its items move", async () => {
  const store = createStore({ focused: null as string | null }, [])
  const onItemsChange = vi.fn()
  const roving = createRovingFocus(
    { store, onDestroy: () => {} },
    { slot: "item", key: "focused", onItemsChange }
  )
  const els = ["a", "b", "c"].map((key) => {
    const el = document.body.appendChild(document.createElement("button"))
    roving.bind(el, { key, props: {} })
    return el
  })
  await tick()
  expect(onItemsChange).toHaveBeenCalledTimes(1)
  document.body.prepend(els[2])
  await tick()
  expect(onItemsChange).toHaveBeenCalledTimes(2)
  expect(roving.items().map(({ key }) => key)).toEqual(["c", "a", "b"])
})

test("a change around the items that leaves their order alone isn't a move", async () => {
  const store = createStore({ focused: null as string | null }, [])
  const onItemsChange = vi.fn()
  const roving = createRovingFocus(
    { store, onDestroy: () => {} },
    { slot: "item", key: "focused", onItemsChange }
  )
  for (const key of ["a", "b"]) {
    const el = document.body.appendChild(document.createElement("button"))
    roving.bind(el, { key, props: {} })
  }
  await tick()
  document.body.append(document.createElement("span"))
  await tick()
  expect(onItemsChange).toHaveBeenCalledTimes(1)
})

test("carousel indicators without a page take theirs from their new order", async () => {
  const onPageChange = vi.fn()
  const instance = carousel({ id: "c", onPageChange })
  const list = document.body.appendChild(document.createElement("div"))
  const indicators = ["forest", "lake", "desert"].map((id) => {
    const el = list.appendChild(document.createElement("button"))
    el.textContent = id
    const part = instance.part("indicator", { id })
    bind(part, el)
    return { el, part }
  })
  await tick()
  list.prepend(indicators[2].el)
  await tick()
  press(indicators[1].part)?.()
  expect(onPageChange).toHaveBeenLastCalledWith(3, expect.anything())
  instance.destroy()
})
