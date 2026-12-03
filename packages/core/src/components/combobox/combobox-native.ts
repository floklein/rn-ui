import {
  flagWhileBound,
  keyWhileBound,
} from "../../foundation/kernel/bound-keys"
import {
  type ChangeSource,
  resolveSource,
  withSource,
} from "../../foundation/kernel/details"
import {
  type NativeBehavior,
  nativeHost,
} from "../../foundation/kernel/native-host"
import type { Part } from "../../foundation/kernel/primitive-types"
import { bindItem } from "../../foundation/lists/listbox-parts"
import {
  announceHighlight,
  nativeItem,
} from "../../foundation/lists/listbox-native"
import {
  openerBySource,
  partIn,
  popupNative,
} from "../../foundation/popups/popup-native"
import { CREATE, type ComboboxApi } from "./combobox-api"
import { chipsThatFit } from "./combobox-chips"

// A screen reader's press on the trigger moves focus into the list, as a
// touch screen reader's tap does on the web. Opening sets the highlight
// without announcing it, since focus moving says it. The list mounts a
// render after it opens, so the press is kept until it focuses.
const intoList = new WeakSet<ComboboxApi>()
let opening = false

// `any`: Combobox's api keeps its own internals, the popup's under `popupCore`.
const popup: NativeBehavior<ComboboxApi> = popupNative<any>({
  focus(api: ComboboxApi) {
    const { store } = api.internal
    opening = true
    try {
      if (intoList.delete(api)) {
        store.set({ focusInList: true })
      }
      api.internal.initialFocus()
    } finally {
      opening = false
    }
    const { highlighted, focusInList } = store.get()
    if (!focusInList) {
      return null
    }
    const internal = api.internal.popupCore
    return (
      (highlighted !== null && partIn(internal, "item", highlighted)) ||
      partIn(internal, "content")
    )
  },
})

/**
 * Hands the input's new text to a combobox from the native host, as typing
 * on the web: it filters the list and opens it.
 * @experimental
 */
function typeCombobox(api: ComboboxApi, text: string) {
  withSource("keyboard", () => api.internal.typed(text))
}

/**
 * The input's return key from the native host, as Enter on the web: in the
 * open list it chooses the highlighted item, else the item whose label is
 * the text, else the create option, else the text with `allowCustomValue`.
 * @experimental
 */
function submitCombobox(api: ComboboxApi) {
  if (api.internal.store.get().open) {
    withSource("keyboard", () => api.internal.enter())
  }
}

/**
 * The input's Backspace from the native host, as on the web: in an empty
 * input it removes the last chip.
 * @experimental
 */
function backspaceCombobox(api: ComboboxApi) {
  if (api.internal.store.get().query === "") {
    withSource("keyboard", () => api.internal.removeLast())
  }
}

/**
 * Presses a combobox's trigger from the native host: opens the list, with
 * focus moving into it for a screen reader, or closes it.
 * @experimental
 */
function pressComboboxTrigger(
  part: Part<any, ComboboxApi>,
  source: ChangeSource
) {
  const { api, store } = part
  withSource(source, () => {
    if (store.get().open) {
      return api.internal.hide({ reason: "trigger-press" })
    }
    if (source === "virtual") {
      intoList.add(api)
    }
    api.internal.show({
      by: openerBySource[source] ?? "imperative",
      reason: "trigger-press",
    })
    if (!store.get().open) {
      intoList.delete(api)
    }
  })
}

/**
 * Collapses the chips that don't fit beside the input into the overflow
 * part, from widths the native host measured, as a ResizeObserver reports
 * them on the web.
 * @experimental
 */
function fitComboboxChips(
  api: ComboboxApi,
  layout: Parameters<typeof chipsThatFit>[0]
) {
  const visible = chipsThatFit(layout)
  api.internal.setVisibleChips(visible >= layout.widths.length ? null : visible)
}

/**
 * Combobox's behavior on the native host: the list's layer, back, escape and
 * outside press, focus left in the input as it opens, unless a screen
 * reader's press on the trigger moves it into the list. Each item and the
 * create option register with the listbox engine while they're mounted.
 * While focus stays in the input, the highlighted item is announced.
 * @experimental
 */
const comboboxNative: NativeBehavior<ComboboxApi> = {
  label: (part) => flagWhileBound(part.store, "labeled"),
  input(part) {
    const { api } = part
    // A value whose label or icon only its item knows: render the list
    // hidden so the item says it.
    const { items, itemToLabel } = api.internal.options()
    if (!items && !itemToLabel) {
      queueMicrotask(
        () =>
          api.internal.selection.needsItems(api.internal.hasValueIcon()) &&
          api.internal.prepare()
      )
    }
  },
  content(part) {
    const { store, api } = part
    // A screen reader in the list, choosing or escaping, goes back to the input.
    let open = store.get().open
    let inList = false
    const unwatch = store.subscribe(() => {
      if (store.get().open === open) {
        inList ||= store.get().focusInList
        return
      }
      open = store.get().open
      const input = partIn(api.internal.popupCore, "input")
      if (
        !open &&
        input &&
        (inList || resolveSource("item-press") === "virtual")
      ) {
        nativeHost()?.focus(input)
      }
      inList = false
    })
    const unannounce = announceHighlight(store, api.internal.listbox, {
      virtual: () => !store.get().focusInList,
      quiet: () => opening,
    })
    let active = true
    queueMicrotask(() => active && store.set({ settled: true }))
    const unbind = popup.content!(part)
    return () => {
      active = false
      unwatch()
      unannounce()
      unbind?.()
      store.set({ settled: false })
    }
  },
  list: (part) => flagWhileBound(part.store, "listed"),
  item: (part) => bindItem(nativeItem(part), part),
  "select-all": (part) =>
    part.api.internal.listbox.register(part.key, nativeItem(part), () => ({
      value: part.key,
      label: "",
      pinned: true,
    })),
  create: (part) =>
    part.api.internal.listbox.register(CREATE, nativeItem(part), () => ({
      value: CREATE,
      label: nativeHost()?.seen(part)?.text ?? "",
      pinned: true,
    })),
  "group-label": (part) =>
    keyWhileBound(part.store, "groupLabels", part.props.group),
  "item-icon": (part) =>
    part.props.item === undefined
      ? undefined
      : // The adapter renders the part's own children where the value shows it.
        part.api.internal.icons.register(
          part.props.item,
          part as unknown as Element
        ),
}

export {
  backspaceCombobox,
  comboboxNative,
  fitComboboxChips,
  pressComboboxTrigger,
  submitCombobox,
  typeCombobox,
}
