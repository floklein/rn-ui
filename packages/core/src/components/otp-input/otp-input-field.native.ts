import { isDisabled } from "../../foundation/forms/form"
import type { Twin } from "../../foundation/kernel/twin"
import type * as Mirrored from "./otp-input-field"
import type { NativeFieldContext } from "./otp-input-field"
import type * as Native from "./otp-input-field.native"
import {
  focusSelection,
  insertCode,
  isValidCode,
  pastedCode,
  pressSelection,
  type Selection,
  slotSelection,
} from "./otp-input-model"

// The api methods a native TextInput's events and a slot's press call, where
// the web's `bind` reads the <input>.
function nativeField({
  store,
  change,
  complete,
  isControlled,
  focus,
}: NativeFieldContext) {
  let afterDelete = false
  // Where a press on a slot puts the selection once the field has focus.
  let pressed: Selection | undefined
  // Native selection reports the state overrides: the caret of refused text,
  // and Android's caret at the end when a press on a slot focused the field.
  let refused = false
  let focusCaret: Selection | undefined
  // After a tap, the caret put under the finger loses to the slot pressed;
  // Android echoes the slot's selection first. Android reports typing's caret
  // before its text, so after the echo the edit takes back the caret it left.
  let tapped = false
  let echoed = false
  let held: Selection | undefined

  function follow(current: Selection) {
    const deleted = afterDelete && current.start === current.end
    afterDelete = false
    const { selection, value, maxLength } = store.get()
    // A controlled owner may not have taken the text the caret is in.
    if (current.end > value.length) {
      store.set({ selection: focusSelection(value.length, maxLength) })
      return
    }
    const next = deleted
      ? null
      : slotSelection(current, selection, value.length, maxLength)
    store.set({
      selection: next ? { start: next.start, end: next.end } : current,
    })
  }

  return {
    // Only the whole new text arrives, so what was inserted is found against
    // the value and the selection, then cleaned as `insertMany` does.
    typeText(text: string) {
      const { pattern, maxLength, value: previous, selection } = store.get()
      afterDelete = text.length < previous.length
      tapped = false
      const missed = held
      held = undefined
      let next = text
      if (next !== previous && !isValidCode(next, pattern, maxLength)) {
        const inserted = text.slice(
          selection.start,
          text.length - (previous.length - selection.end)
        )
        const code = pastedCode(inserted, pattern)
        next = code
          ? insertCode(previous, selection, code, maxLength)
          : previous
      }
      refused =
        next === previous || !change("value", next, { reason: "input-change" })
      if (refused) {
        return
      }
      if (!isControlled()) {
        store.set({ value: next })
      }
      const caret = text.length - (previous.length - selection.end)
      if (next === text && missed?.start === caret && missed.end === caret) {
        follow(missed)
      }
      complete(next, "input-change")
    },
    // As `syncSelection` does, a deletion's caret stays where the character was.
    selectText(current: Selection) {
      const expected = focusCaret
      focusCaret = undefined
      if (
        !store.get().focused ||
        refused ||
        (expected?.start === current.start && expected.end === current.end)
      ) {
        refused = false
        return
      }
      held = undefined
      if (tapped) {
        const { selection } = store.get()
        tapped =
          current.start === selection.start && current.end === selection.end
        held = !tapped && echoed ? current : undefined
        echoed = tapped
        return
      }
      follow(current)
    },
    focusText(focused: boolean) {
      const { value, maxLength } = store.get()
      if (focused === store.get().focused) {
        return
      }
      tapped &&= focused
      store.set(
        focused
          ? {
              focused,
              selection: pressed ?? focusSelection(value.length, maxLength),
            }
          : { focused }
      )
      focusCaret =
        focused && pressed
          ? { start: value.length, end: value.length }
          : undefined
      pressed = undefined
    },
    pressSlot(index: number) {
      afterDelete = false
      focusCaret = undefined
      const { value, maxLength, focused } = store.get()
      if (isDisabled(store.get())) {
        return
      }
      tapped = true
      echoed = false
      const selection = pressSelection(index, value.length, maxLength)
      if (focused) {
        store.set({ selection })
      } else {
        pressed = selection
        focus()
      }
    },
  }
}

true satisfies Twin<typeof Mirrored, typeof Native, "nativeField">

export { nativeField }
export type { NativeField, NativeFieldContext } from "./otp-input-field"
