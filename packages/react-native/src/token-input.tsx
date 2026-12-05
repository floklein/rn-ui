import { nativeTokenInput } from "@ui-sdk/core/native"
import {
  tokenInput,
  type Token,
  type TokenInputEditorProps,
  type TokenInputEditorState,
  type TokenInputOptions,
  type TokenInputTokenState,
} from "@ui-sdk/core/token-input"
import { withSource } from "@ui-sdk/core/renderer"
import * as React from "react"
import {
  type AccessibilityActionEvent,
  Platform,
  Pressable,
  Text,
  TextInput,
  type KeyDownEvent,
  type TextInputKeyPressEvent,
  type TextInputSelectionChangeEvent,
  View,
} from "react-native"
import { carry } from "./carried-context"
import { useFieldControl, useInheritedDisabled } from "./field-context"
import { mergeProps } from "./render-element"
import {
  HandleScope,
  type PartProps,
  type PrimitiveHandle,
  useHandle,
  usePart,
  usePressedPart,
  usePrimitive,
} from "./use-primitive"

const TokenContext = carry(
  "TokenInputToken",
  React.createContext<string | null>(null)
)

const RenderTokenContext = carry(
  "TokenInputRenderToken",
  React.createContext<((token: Token) => React.ReactNode) | undefined>(
    undefined
  )
)

function useTokenId(part: string) {
  const id = React.useContext(TokenContext)
  if (!id) {
    throw new Error(`<${part}> must be used inside renderToken.`)
  }
  return id
}

const platform = Platform.OS === "ios" ? "ios" : "android"

const isToken = (segment: string | Token): segment is Token =>
  typeof segment !== "string"

/**
 * The props of `TokenInput`.
 * @experimental
 */
type TokenInputProps = Omit<
  TokenInputOptions,
  "name" | "form" | "copy" | "submitShortcut"
> & {
  children?: React.ReactNode
  /** Renders a token's content, usually a TokenInputToken. Without it, tokens show their label. */
  renderToken?: (token: Token) => React.ReactNode
}

/**
 * A text field with atomic tokens. It renders no view of its own: the
 * editor shows the tokens in a row before its `TextInput`. It takes part in
 * no form, so it has no hidden input and no `name`.
 * @experimental
 */
function TokenInput({ children, renderToken, ...options }: TokenInputProps) {
  const inherited = useInheritedDisabled()
  const handle = usePrimitive(tokenInput, {
    ...options,
    disabled: options.disabled || inherited,
  })
  return (
    <HandleScope handle={handle as unknown as PrimitiveHandle<never>}>
      <RenderTokenContext value={renderToken}>{children}</RenderTokenContext>
    </HandleScope>
  )
}

/**
 * The tokens, then the `TextInput` that holds the text after them. Lay them
 * out in a row around it. Backspace in the empty field removes the last
 * token, as `tokenDeletion` says, and the return key submits.
 * @experimental
 */
function TokenInputEditor({
  placeholder,
  ...props
}: Omit<
  PartProps<typeof TextInput, TokenInputEditorState>,
  "value" | "defaultValue" | "editable" | "placeholder"
> &
  TokenInputEditorProps) {
  const handle = useHandle(tokenInput)
  const { api } = handle
  const { subscribe, get } = handle.instance
  const { value } = React.useSyncExternalStore(subscribe, get, get)
  const renderToken = React.useContext(RenderTokenContext)
  const editable = api.internal.editable()
  const field = nativeTokenInput(api, platform)
  const editor = usePart(
    handle,
    "editor",
    { placeholder },
    mergeProps(
      useFieldControl(props, () => api.focus()),
      {
        value: field.text(),
        placeholder,
        editable,
        onChangeText: field.type,
        onKeyPress: ({ nativeEvent }: TextInputKeyPressEvent) =>
          field.pressKey(nativeEvent.key),
        onKeyDown:
          platform === "android"
            ? ({ nativeEvent }: KeyDownEvent) => field.keyEvent(nativeEvent.key)
            : undefined,
        onSelectionChange: ({ nativeEvent }: TextInputSelectionChangeEvent) =>
          field.select(nativeEvent.selection),
        onFocus: () => field.focus(true),
        onBlur: () => field.focus(false),
        onSubmitEditing: field.submit,
        // Android enables a read-only TextInput, which then takes typing,
        // when its disabled state is false.
        accessibilityState: {
          disabled: !editable,
          ...props.accessibilityState,
        },
      }
    ),
    TextInput
  )
  return (
    <>
      {value.filter(isToken).map((token) => (
        <TokenContext key={token.id} value={token.id!}>
          {renderToken ? (
            renderToken(token)
          ) : (
            <TokenInputToken>
              <Text>{token.label}</Text>
            </TokenInputToken>
          )}
        </TokenContext>
      ))}
      {editor}
    </>
  )
}

/**
 * A token's content, inside `renderToken`, with its state for styling. A
 * screen reader reads its label and description, and its remove action
 * removes it.
 * @experimental
 */
function TokenInputToken(props: PartProps<typeof View, TokenInputTokenState>) {
  const id = useTokenId("TokenInputToken")
  const { api } = useHandle(tokenInput)
  const token = api
    .getValue()
    .filter(isToken)
    .find((each) => each.id === id)
  const remove = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === "remove") {
      withSource("virtual", () => nativeTokenInput(api, platform).remove(id))
    }
  }
  return usePart(
    tokenInput,
    "token",
    { id, token: id },
    mergeProps(
      {
        accessible: true,
        focusable: false,
        "aria-label": token
          ? `${token.label}, ${api.internal.describe(token)}`
          : undefined,
        accessibilityActions: api.internal.editable()
          ? [{ name: "remove", label: "Remove" }]
          : [],
        onAccessibilityAction: remove,
      },
      props
    ),
    View
  )
}

/**
 * Removes its token when pressed. Hidden from screen readers, which remove
 * a token with its own action.
 * @experimental
 */
function TokenInputTokenRemove(props: PartProps<typeof Pressable>) {
  const id = useTokenId("TokenInputTokenRemove")
  const { api } = useHandle(tokenInput)
  return usePressedPart(
    tokenInput,
    "token-remove",
    { id, token: id },
    mergeProps(
      platform === "android"
        ? { accessible: false, focusable: false }
        : { focusable: false },
      props as Record<string, unknown>
    ),
    Pressable,
    () => () => nativeTokenInput(api, platform).remove(id)
  )
}

export {
  createTokenInputController,
  defaultCodec,
  fromText,
  toLabel,
  toText,
} from "@ui-sdk/core/token-input"
export type {
  UndoStackOptions,
  TextEditorAdapter,
  TextRange,
  Token,
  TokenCodec,
  TokenDeletion,
  TokenInputApi,
  TokenInputChangeOptions,
  TokenInputController,
  TokenInputEditorProps,
  TokenInputEditorState,
  TokenInputOptions,
  TokenInputPrimitive,
  TokenInputTokenProps,
  TokenInputTokenState,
  TokenInputValue,
  TokenInputSubmitDetails,
  TokenInputValueChangeDetails,
  TokenInputValueChangeReason,
  TokenInsert,
} from "@ui-sdk/core/token-input"

export {
  TokenInput,
  TokenInputEditor,
  type TokenInputProps,
  TokenInputToken,
  TokenInputTokenRemove,
}
