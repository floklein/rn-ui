import {
  flagWhileBound,
  keyWhileBound,
} from "../../foundation/kernel/bound-keys"
import { resolveSource, withSource } from "../../foundation/kernel/details"
import { nativeElement } from "../../foundation/kernel/native-element"
import type { NativeBehavior } from "../../foundation/kernel/native-host"
import type { Part } from "../../foundation/kernel/primitive-types"
import { nativeItem } from "../../foundation/lists/listbox-native"
import { registerItem } from "../../foundation/lists/listbox-parts"
import { popupNative } from "../../foundation/popups/popup-native"
import { textDiff } from "../../foundation/text/caret"
import type {
  EditorChange,
  TextEditorAdapter,
  TextRange,
} from "../../foundation/text/text-editor"
import type { TriggerMenuApi } from "./trigger-menu-api"

// `any`: the trigger menu's api keeps the popup's internals under `popupCore`.
const popup: NativeBehavior<TriggerMenuApi> = popupNative<any>({
  focus: () => null,
})

// The return key, as Enter on the web: accepts an argument, or chooses the
// highlighted suggestion while the list is open.
function submit(api: TriggerMenuApi) {
  const { levels, store, accept, choose } = api.internal
  const level = levels.current()
  const { open, highlighted } = store.get()
  if (!level || (!open && !level.item)) {
    return false
  }
  withSource("keyboard", () => {
    if (level.item) {
      accept()
    } else if (highlighted !== null) {
      choose(highlighted)
    }
  })
  return true
}

const sameRange = (a: TextRange | null, b: TextRange | null) =>
  a?.start === b?.start && a?.end === b?.end

/**
 * The editor a trigger menu reads and writes on the native host, for the
 * `TextInput` of its `input` part. The adapter hands it the field's text,
 * selection and focus, and shows what it writes: each accepted text, and the
 * caret after an insertion.
 * @experimental
 */
function triggerMenuEditor(
  part: Part<any, TriggerMenuApi>,
  {
    write,
    submit: send,
  }: {
    write: (text: string, selection?: TextRange) => void
    submit?: () => void
  }
) {
  const { api } = part
  const listeners = new Set<(change: EditorChange) => void>()
  let text = ""
  // Kept while focus is in the list, where a keyboard or a screen reader chooses.
  let selection: TextRange | null = null
  // A TextInput reports the caret of the edit before the one written from JS
  // first, which isn't where it is.
  let written: TextRange | null = null

  const emit = (change: EditorChange) =>
    listeners.forEach((listener) => listener(change))

  const element = Object.assign(nativeElement(part), {
    contains: () => false,
    getAttribute: () => null,
  })

  function edit(next: string, user: boolean) {
    const { range, inserted } = textDiff(text, next)
    text = next
    const caret = range.start + inserted.length
    selection = { start: caret, end: caret }
    emit({ type: "input", range, inserted, user })
  }

  const editor = {
    element,
    textBefore(length: number) {
      if (!selection) {
        return null
      }
      const offset = Math.max(0, selection.end - length)
      return { text: text.slice(offset, selection.end), offset }
    },
    selection: () => selection && { ...selection },
    // The list is placed against the field's box: a TextInput reports no caret position.
    rectAt: () => null,
    replace(range, content) {
      const inserted = typeof content === "string" ? content : content.label
      const next = text.slice(0, range.start) + inserted + text.slice(range.end)
      const caret = range.start + inserted.length
      text = next
      selection = written = { start: caret, end: caret }
      write(next, selection)
      emit({ type: "input", range, inserted, user: false })
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    composing: () => false,
    submit: send && (() => send()),
    /** The TextInput's `onChangeText`. A new line typed while the menu takes the return key is that key. */
    typeText(next: string) {
      const { range, inserted } = textDiff(text, next)
      if (inserted === "\n" && range.start === range.end) {
        const before = text
        if (submit(api)) {
          if (text === before) {
            write(text, selection ?? undefined)
          }
          return
        }
      }
      written = null
      write(next)
      withSource("keyboard", () => edit(next, true))
    },
    /** The TextInput's `onSelectionChange`. Returns whether the report is where the caret is. */
    selectText(next: TextRange) {
      if (written) {
        const stale = !sameRange(next, written)
        written = null
        if (stale) {
          return false
        }
      }
      if (!sameRange(next, selection)) {
        selection = { ...next }
        emit({ type: "selection" })
      }
      return true
    },
    text: () => text,
    /** The TextInput's `onFocus`. Blurring keeps the caret, for a keyboard or a screen reader choosing in the list. */
    focusText() {
      selection ??= { start: text.length, end: text.length }
    },
    /** The TextInput's `onSubmitEditing`: returns whether the menu took the return key. */
    submitText: () => submit(api),
    /** Follows text the app set, as a program's edit. */
    setText(next: string) {
      if (next !== text) {
        edit(next, false)
      }
    },
  } satisfies TextEditorAdapter & Record<string, unknown>
  return editor
}

/**
 * The editor `triggerMenuEditor` makes.
 * @experimental
 */
type TriggerMenuEditor = ReturnType<typeof triggerMenuEditor>

/**
 * Trigger Menu's behavior on the native host: the list's layer, back, escape
 * and outside press with focus left in the field, each suggestion registered
 * with the listbox engine while it's mounted, and focus back in the field
 * after a keyboard or a screen reader chooses or escapes in the list.
 * @experimental
 */
const triggerMenuNative: NativeBehavior<TriggerMenuApi> = {
  content(part) {
    const { store, api } = part
    let open = store.get().open
    const unwatch = store.subscribe(() => {
      if (store.get().open === open) {
        return
      }
      open = store.get().open
      if (!open && resolveSource("item-press") === "virtual") {
        api.focus()
      }
    })
    let active = true
    queueMicrotask(() => {
      if (active) {
        store.set({ settled: true })
        api.internal.settle()
      }
    })
    const unbind = popup.content!(part)
    return () => {
      active = false
      unwatch()
      unbind?.()
      store.set({ settled: false })
    }
  },
  list: (part) => flagWhileBound(part.store, "listed"),
  item: (part) =>
    registerItem(nativeItem(part), {
      api: part.api,
      key: part.key,
      props: part.props,
    }),
  "group-label": (part) =>
    keyWhileBound(part.store, "groupLabels", part.props.group),
  empty(part) {
    if (!part.store.get().hasEmpty) {
      queueMicrotask(part.api.internal.markEmptyPart)
    }
  },
}

export { type TriggerMenuEditor, triggerMenuEditor, triggerMenuNative }
