import { resolveSource, withSource } from "../../foundation/kernel/details"
import type { TextSelection } from "../../foundation/text/corrected-edit"
import type { TokenInputApi } from "./token-input-api"
import { tokensOf, type TokenInputValue } from "./token-input-model"

const textOf = (value: TokenInputValue) =>
  value.filter((segment) => typeof segment === "string").join("")

// Whether `text` is `previous` with one range taken out and nothing put in.
function isDeletion(previous: string, text: string) {
  let start = 0
  while (start < text.length && previous[start] === text[start]) {
    start++
  }
  return (
    text.length < previous.length &&
    previous.slice(start + previous.length - text.length) === text.slice(start)
  )
}

function createField(api: TokenInputApi, platform: "ios" | "android") {
  const { internal } = api
  // Backspace comes before its deletion on iOS, and on Android either side
  // of it, so each deletion pairs with the Backspace that made it. Only an
  // unpaired Backspace in an empty field reaches the tokens.
  let keyFirst = false
  let deletionFirst = false
  // An on-screen keyboard's Backspace sent as a key event comes as a key
  // press, then again as a key event once the app turns on key events.
  let reported = false
  // The token a first Backspace selected, for `tokenDeletion: "select"`.
  let armed: string | null = null

  function disarm() {
    if (armed) {
      armed = null
      internal.setSelection(null)
    }
  }

  function backspace() {
    if (textOf(internal.latest())) {
      keyFirst = true
    } else {
      withSource("keyboard", removeLastToken)
    }
  }

  // Removes the last token, selects it first, or turns it back into its text.
  function removeLastToken() {
    const tokens = tokensOf(internal.latest())
    const token = tokens[tokens.length - 1]
    if (!token) {
      return
    }
    const deletion = internal.options().tokenDeletion
    if (deletion === "select" && armed !== token.id) {
      armed = token.id!
      internal.setSelection({ start: tokens.length - 1, end: tokens.length })
      internal.say(
        `${token.label}, ${internal.describe(token)}, selected. Press Backspace again to remove it`
      )
      return
    }
    disarm()
    const text =
      deletion === "revert"
        ? `${(token.data?.trigger as string | undefined) ?? ""}${token.label}`
        : ""
    internal.commit([...tokens.slice(0, -1), text], {
      reason: "input-change",
      inputType: "deleteContentBackward",
      selection: internal.caretAt(tokens.length - 1 + text.length),
    })
  }

  return {
    /** The text the field shows: the value's text, which follows its tokens. */
    text: () => textOf(api.getValue()),
    /** Takes the field's text after an edit, as typing does on the web. */
    type(text: string) {
      if (!internal.editable()) {
        return
      }
      reported = false
      const value = internal.latest()
      const previous = textOf(value)
      const deleted = text.length < previous.length
      deletionFirst =
        platform === "android" && !keyFirst && isDeletion(previous, text)
      keyFirst = false
      disarm()
      withSource("keyboard", () =>
        internal.commit([...tokensOf(value), text], {
          reason: "input-change",
          inputType: deleted ? "deleteContentBackward" : "insertText",
          group: deleted ? "delete" : "insert",
        })
      )
    },
    /** Takes a key the field reports: Backspace in the empty field reaches the last token. */
    pressKey(key: string) {
      if (key !== "Backspace" || !internal.editable()) {
        return
      }
      if (deletionFirst) {
        deletionFirst = false
        return
      }
      reported = true
      backspace()
    },
    /**
     * Takes a key event, which Android sends only once the app turns on key
     * events: a hardware Backspace in the empty field reaches the last token.
     */
    keyEvent(key: string) {
      const pressed = reported
      reported = false
      if (key === "Backspace" && !pressed && internal.editable()) {
        backspace()
      }
    },
    /** Takes the selection the field reports, counted in its text. */
    select(selection: TextSelection) {
      if (armed) {
        return
      }
      const before = tokensOf(internal.latest()).length
      internal.setSelection({
        start: before + selection.start,
        end: before + selection.end,
      })
    },
    /** Takes the field gaining or losing focus. */
    focus(focused: boolean) {
      keyFirst = deletionFirst = false
      if (!focused) {
        disarm()
      }
      internal.setFocused(focused)
    },
    /** A press on a token's remove button, or a screen reader's remove action on the token, with the host's source. A screen reader goes on to the field, as the token it was on leaves. */
    remove(id: string) {
      if (!internal.editable()) {
        return
      }
      internal.removeToken(id, { reason: "remove-press" })
      if (resolveSource("remove-press") === "virtual") {
        api.focus()
      }
    },
    /** Takes the field's return key, as the submit shortcut on the web. */
    submit: () => withSource("keyboard", () => internal.submit()),
  }
}

const fields = new WeakMap<TokenInputApi, ReturnType<typeof createField>>()

/**
 * What a native token input's `TextInput` reports, for the token input's
 * api: its text, keys, key events, selection, focus and return key, and a
 * token's remove action. `platform` says when Backspace is reported: before its
 * deletion on iOS, either side of it on Android. The same object for an api
 * each time.
 * @experimental
 */
function nativeTokenInput(api: TokenInputApi, platform: "ios" | "android") {
  let field = fields.get(api)
  if (!field) {
    fields.set(api, (field = createField(api, platform)))
  }
  return field
}

export { nativeTokenInput }
