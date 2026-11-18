import { withSource } from "../../foundation/kernel/details"
import type { TextSelection } from "../../foundation/text/corrected-edit"
import type { TokenInputApi } from "./token-input-api"
import { tokensOf, type TokenInputValue } from "./token-input-model"

const textOf = (value: TokenInputValue) =>
  value.filter((segment) => typeof segment === "string").join("")

function createField(api: TokenInputApi) {
  const { internal } = api
  // Backspace comes before its deletion on iOS, and on Android either side
  // of it, so each deletion pairs with the Backspace that made it. Only an
  // unpaired Backspace in an empty field reaches the tokens.
  let keyFirst = false
  let deletionFirst = false
  // The token a first Backspace selected, for `tokenDeletion: "select"`.
  let armed: string | null = null

  function disarm() {
    if (armed) {
      armed = null
      internal.setSelection(null)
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
      const value = internal.latest()
      const deleted = text.length < textOf(value).length
      deletionFirst = deleted && !keyFirst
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
      } else if (textOf(internal.latest())) {
        keyFirst = true
      } else {
        withSource("keyboard", removeLastToken)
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
    /** A screen reader's remove action on a token, in place of its hidden remove button. */
    remove(id: string) {
      if (internal.editable()) {
        withSource("virtual", () =>
          internal.removeToken(id, { reason: "remove-press" })
        )
      }
    },
    /** Takes the field's return key, as the submit shortcut on the web. */
    submit: () => withSource("keyboard", () => internal.submit()),
  }
}

const fields = new WeakMap<TokenInputApi, ReturnType<typeof createField>>()

/**
 * What a native token input's `TextInput` reports, for the token input's
 * api: its text, keys, selection, focus and return key, and a token's
 * remove action. The same object for
 * an api each time.
 * @experimental
 */
function nativeTokenInput(api: TokenInputApi) {
  let field = fields.get(api)
  if (!field) {
    fields.set(api, (field = createField(api)))
  }
  return field
}

export { nativeTokenInput }
