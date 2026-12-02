import { keyWhileBound } from "../../foundation/kernel/bound-keys"
import { withSource } from "../../foundation/kernel/details"
import type { NativeBehavior } from "../../foundation/kernel/native-host"
import type { Part } from "../../foundation/kernel/primitive-types"
import { registerItem } from "../../foundation/lists/listbox-parts"
import {
  announceHighlight,
  nativeItem,
} from "../../foundation/lists/listbox-native"
import type { CommandApi } from "./command-api"

/**
 * Hands the field's new text to a command list from the native host.
 * @experimental
 */
function typeCommand(api: CommandApi, text: string) {
  reported.delete(api)
  withSource("keyboard", () => api.setQuery(text, { reason: "input-change" }))
}

/**
 * The field's return key from the native host, as Enter on the web: it runs
 * the highlighted command.
 * @experimental
 */
function submitCommand(api: CommandApi) {
  if (api.getValue() !== null) {
    withSource("keyboard", () => api.run())
  }
}

/**
 * VoiceOver's escape gesture on the field, as Escape on the web: it empties
 * the field, then goes back a page.
 * @experimental
 */
function escapeCommand(api: CommandApi) {
  withSource("virtual", () =>
    api.getQuery()
      ? api.setQuery("", { reason: "escape-key" })
      : api.pop({ reason: "escape-key" })
  )
}

// An on-screen keyboard's Backspace sent as a key event comes as a key
// press, then again as a key event once the app turns on key events.
const reported = new WeakSet<CommandApi>()

function back(api: CommandApi) {
  if (!api.getQuery()) {
    withSource("keyboard", () => api.pop({ reason: "back" }))
  }
}

/**
 * Backspace the field reports from the native host: in the empty field it
 * goes back a page, and puts back the text typed there.
 * @experimental
 */
function backCommand(api: CommandApi) {
  reported.add(api)
  back(api)
}

/**
 * A key event, which Android sends only once the app turns on key events: a
 * hardware Backspace in the empty field goes back a page.
 * @experimental
 */
function keyCommand(api: CommandApi, key: string) {
  const pressed = reported.delete(api)
  if (key === "Backspace" && !pressed) {
    back(api)
  }
}

/**
 * Keyboard focus from the native host, on the field or on a command: a
 * focused command is highlighted, and says itself, so the highlight it moves
 * isn't announced too.
 * @experimental
 */
function focusCommand(part: Part<any, CommandApi>) {
  const inList = part.slot === "item"
  part.store.set({ focusInList: inList })
  if (inList) {
    withSource("keyboard", () =>
      part.api.setValue(part.key, { reason: "list-navigation" })
    )
  }
}

/**
 * Command's behavior on the native host. Each command registers with the
 * listbox engine while it's mounted. While focus stays in the field, the
 * highlighted command is announced once the text or the page has changed,
 * not as the list first mounts.
 * @experimental
 */
const commandNative: NativeBehavior<CommandApi> = {
  list(part) {
    const { store, api } = part
    let changed = false
    const { query, pages } = store.get()
    const unwatch = store.subscribe(() => {
      const state = store.get()
      changed ||= state.query !== query || state.pages !== pages
    })
    const unannounce = announceHighlight(store, api.internal.listbox, {
      virtual: () => !store.get().focusInList,
      quiet: () => !changed,
    })
    let active = true
    queueMicrotask(() => active && store.set({ settled: true }))
    return () => {
      active = false
      unwatch()
      unannounce()
      store.set({ settled: false })
    }
  },
  item: (part) =>
    registerItem(nativeItem(part), {
      api: part.api,
      key: part.key,
      props: part.props,
    }),
  "group-label": (part) =>
    keyWhileBound(part.store, "groupLabels", part.props.group),
}

export {
  backCommand,
  commandNative,
  escapeCommand,
  focusCommand,
  keyCommand,
  submitCommand,
  typeCommand,
}
