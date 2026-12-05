import { triggerMenuEditor, triggerMenuNative } from "@ui-sdk/core/native"
import { type PresenceState, withSource } from "@ui-sdk/core/renderer"
import {
  triggerMenu,
  type TriggerMenuContentProps,
  type TriggerMenuContentState,
  type TriggerMenuData,
  type TriggerMenuEmptyState,
  type TriggerMenuHintState,
  type TriggerMenuInputState,
  type TriggerMenuItemProps,
  type TriggerMenuItemState,
  type TriggerMenuOptions,
  type TriggerMenuPrimitive,
  type TriggerMenuStatusState,
} from "@ui-sdk/core/trigger-menu"
import * as React from "react"
import {
  type AccessibilityActionEvent,
  Pressable,
  Text,
  TextInput,
  type TextInputSelectionChangeEvent,
  View,
} from "react-native"
import {
  hasChild,
  itemLabel,
  notLabel,
  Placed as PlacedProvider,
  usePlaceContent,
  usePlacedContent,
} from "./children"
import { useControllerEntry } from "./controller-target"
import { useFieldControl } from "./field-context"
import { layerInput } from "./native-host"
import { landIn, useHost } from "./overlay-host"
import {
  fromLeft,
  type NativeAnchor,
  usePlaced,
  usePlacement,
} from "./placement"
import {
  createOutlet,
  OutletContext,
  PopupLayer,
  useOutlet,
} from "./popup-parts"
import { mergeProps, withState } from "./render-element"
import {
  createParts,
  HandleScope,
  type PartProps,
  type Parts,
  type PrimitiveHandle,
  useAround,
  useHandle,
  usePart,
  usePrimitive,
} from "./use-primitive"

type TriggerMenuParts = Parts<
  TriggerMenuPrimitive,
  {
    "item-icon": typeof View
    group: typeof View
    "group-label": typeof Text
    separator: typeof View
  }
>

const parts: TriggerMenuParts = createParts(
  triggerMenu,
  {
    "item-icon": View,
    group: View,
    "group-label": Text,
    separator: View,
  },
  triggerMenuNative
)

/**
 * The fields placement adds to the content's state, as the web's CSS
 * variables and data attributes. Undefined until it's first placed.
 * @experimental
 */
type TriggerMenuPlacementState = {
  /** The side of the field it opened on, after flipping. */
  side?: "top" | "right" | "bottom" | "left"
  /** How it lines up with the field. */
  align?: "start" | "center" | "end"
  /** The width of the field, or of the anchor it's placed against. */
  anchorWidth?: number
  /** The height of the field, or of the anchor it's placed against. */
  anchorHeight?: number
  /** The width it has before reaching the edge of the space it may use. */
  availableWidth?: number
  /** The height it has before reaching the edge of the space it may use, for a list that scrolls past it. */
  availableHeight?: number
  /** The point facing the field, as a `transformOrigin` style, like `"0px 0px"`. */
  transformOrigin?: string
}

type Clashing = "value" | "defaultValue" | "onChange" | "onSelect"

/**
 * The props of `TriggerMenu`.
 * @experimental
 */
type TriggerMenuProps<T = string> = TriggerMenuOptions<T> & {
  /** The suggestions render in the app's `OverlayHost`, so focus and the keyboard stay in the field. */
  container?: never
  /** A `TextInput` reports no modifier keys, so there's no shortcut to reopen a dismissed match. */
  shortcut?: never
  children?: React.ReactNode
}

/**
 * Suggestions opened by a trigger like `@` or `/` in text. Render a
 * `TriggerMenuInput`, or pass `editor`. Renders no view of its own; its
 * suggestions render in the app's `OverlayHost`.
 * @experimental
 */
function TriggerMenu<T = string>({
  children,
  ...options
}: TriggerMenuProps<T>) {
  const handle = usePrimitive(
    triggerMenu,
    options as TriggerMenuOptions<any>,
    triggerMenuNative
  )
  useControllerEntry(options.controller, handle)
  const [outlet] = React.useState(createOutlet)
  const found = hasChild(children, TriggerMenuContent)
  const [placed, place] = usePlacedContent(!found)
  return (
    <HandleScope handle={handle as unknown as PrimitiveHandle<never>}>
      <OutletContext.Provider value={outlet}>
        <PlacedProvider value={place}>{children}</PlacedProvider>
        <PlacedProvider value={null}>
          {!placed && !found && <TriggerMenuContent />}
        </PlacedProvider>
        <PopupLayer handle={handle} outlet={outlet} modal={false} />
      </OutletContext.Provider>
    </HandleScope>
  )
}

// Placement reads the popup's internals, which the trigger menu's api keeps
// under `popupCore`; one object per menu, since placement is kept by api.
const popupApis = new WeakMap<object, { internal: unknown }>()
function popupApiOf(api: PrimitiveHandle<TriggerMenuPrimitive>["api"]) {
  let popupApi = popupApis.get(api)
  if (!popupApi) {
    popupApis.set(api, (popupApi = { internal: api.internal.popupCore }))
  }
  return popupApi as never
}

const anchors = ["input"]

type Selection = { start: number; end: number }

type InputProps = Omit<
  PartProps<typeof TextInput, TriggerMenuInputState>,
  "value" | "defaultValue" | "children" | "selection"
> & {
  /** The text, to own it with `onChangeText`. The menu's insertions come through `onChangeText` too. */
  value?: string
  /** The text it starts with, when you don't own it. */
  defaultValue?: string
  /** Runs with the text when it's sent: the return key of a single-line field while the menu doesn't take it, and an item with `after: "submit"`. */
  onSubmit?: (text: string) => void
}

/**
 * The text field the menu suggests into: a multiline `TextInput`, or a
 * single-line one with the combobox role through `multiline={false}`. The
 * return key chooses the highlighted suggestion while the list is open.
 * @experimental
 */
function TriggerMenuInput({
  value,
  defaultValue = "",
  onChangeText,
  onSubmit,
  multiline = true,
  ...props
}: InputProps) {
  const handle = useHandle(triggerMenu)
  const [text, setText] = React.useState(defaultValue)
  // Set only until the caret next moves, so it never fights the keyboard.
  const [selection, setSelection] = React.useState<Selection>()
  const latest = React.useRef({ onChangeText, onSubmit })
  React.useLayoutEffect(() => {
    latest.current = { onChangeText, onSubmit }
  })
  // eslint-disable-next-line react-hooks/refs -- The closure reads the ref when it runs, never during render.
  const [editor] = React.useState(() => {
    const editor = triggerMenuEditor(handle.instance.part("input", {}, true), {
      write(next, written) {
        setText(next)
        setSelection(written)
        latest.current.onChangeText?.(next)
      },
      submit: () => latest.current.onSubmit?.(editor.text()),
    })
    return editor
  })
  React.useLayoutEffect(() => {
    handle.api.internal.setOwnEditor(editor, multiline ? "multiline" : "input")
    return () => handle.api.internal.setOwnEditor(undefined)
  }, [handle.api, editor, multiline])
  React.useLayoutEffect(() => {
    if (value !== undefined) {
      editor.setText(value)
    }
  }, [editor, value])
  const user = useFieldControl(props as Record<string, unknown>, () =>
    handle.api.focus()
  )
  return usePart(
    handle,
    "input",
    {},
    mergeProps(
      {
        value: value ?? text,
        selection,
        multiline,
        submitBehavior: multiline ? undefined : "submit",
        onTouchStart: landIn(handle.api),
        onChangeText: editor.typeText,
        onSelectionChange(event: TextInputSelectionChangeEvent) {
          if (editor.selectText(event.nativeEvent.selection)) {
            setSelection(undefined)
          }
        },
        onFocus: editor.focusText,
        onSubmitEditing() {
          if (!editor.submitText()) {
            onSubmit?.(editor.text())
          }
        },
        onAccessibilityAction(event: AccessibilityActionEvent) {
          const { actionName } = event.nativeEvent
          withSource("virtual", () => {
            if (actionName === "expand") {
              void handle.api.open()
            } else if (actionName === "collapse") {
              handle.api.close()
            }
          })
        },
      },
      user
    ),
    TextInput
  )
}

type ContentPartProps = PartProps<
  typeof View,
  TriggerMenuContentState & PresenceState & TriggerMenuPlacementState
> &
  Omit<TriggerMenuContentProps, "container" | "anchor" | "arrowPadding"> & {
    /** Places the list against this instead of the field: a view, like a ref's `current`, or a point in window coordinates. */
    anchor?: NativeAnchor | null
  }

/**
 * The popup that holds the suggestions, a `View` placed above or below the
 * field in the app's `OverlayHost`, with the placement in its state: a
 * `TextInput` reports no caret position. VoiceOver's escape gesture on it
 * dismisses the match with the `"escape-key"` reason.
 * @experimental
 */
function TriggerMenuContent(props: ContentPartProps) {
  usePlaceContent()
  return useOutlet("content", <PlacedContent {...props} />)
}

// Rendered where the content renders, so it measures in that host.
function PlacedContent({
  side,
  align = "start",
  sideOffset,
  alignOffset,
  collisionPadding,
  anchor,
  keepMounted,
  children = <TriggerMenuList />,
  ...props
}: ContentPartProps) {
  const handle = useHandle(triggerMenu)
  const mounted = React.useSyncExternalStore(
    handle.instance.subscribe,
    () => handle.state.mounted
  )
  const placement = usePlacement(
    popupApiOf(handle.api),
    useHost(),
    props.style,
    mounted,
    anchors
  )
  const placed = usePlaced(placement)
  return usePart(
    triggerMenu,
    "content",
    {
      side,
      align,
      sideOffset,
      alignOffset,
      collisionPadding,
      anchor: anchor as never,
      keepMounted,
    },
    mergeProps(
      {
        ref: placement.content,
        style: {
          position: "absolute",
          top: placed?.y,
          opacity: placed ? undefined : 0,
          ...(placed && fromLeft(placed.x)),
        },
        onAccessibilityEscape: () => layerInput()?.escape(handle.api),
        onTouchStart: landIn(handle.api),
      },
      {
        ...props,
        ...withState<
          TriggerMenuContentState & PresenceState,
          TriggerMenuPlacementState
        >({ ...props, children }, () => ({ ...placed?.state })),
      }
    ),
    View
  )
}

/**
 * The listbox, a `View`. Without children, it renders the current trigger's
 * items that match.
 * @experimental
 */
function TriggerMenuList({
  children = listItems,
  ...props
}: PartProps<typeof View, TriggerMenuContentState>) {
  return usePart(
    triggerMenu,
    "list",
    {},
    { ...props, children } as Record<string, unknown>,
    View
  )
}

const listItems = (state: TriggerMenuContentState) => (
  <TriggerMenuItems items={state.items} />
)

/**
 * A suggestion: a `Pressable`, its own accessible element. Pressing it
 * inserts it into the text. Its label is its text, or `label`.
 * @experimental
 */
function TriggerMenuItem<T = string>({
  value,
  label,
  keywords,
  disabled,
  onSelect,
  children,
  ...props
}: Omit<PartProps<typeof Pressable, TriggerMenuItemState>, Clashing> &
  TriggerMenuItemProps<T>) {
  const group = useAround(triggerMenu, "group")?.id as string | undefined
  const key = (useHandle(triggerMenu).api.internal.keyOf as (v: T) => string)(
    value
  )
  return usePart(
    triggerMenu,
    "item",
    {
      id: key,
      value,
      label: itemLabel(label, children) ?? key,
      disabled,
      group,
      ...(keywords && { keywords }),
      ...(onSelect && { onSelect }),
    } as never,
    { ...props, children } as Record<string, unknown>,
    Pressable
  )
}

/**
 * An icon inside a suggestion, a `View`. Screen readers and filtering skip
 * it, and `mirror` flips it when the app runs right to left.
 * @experimental
 */
const TriggerMenuItemIcon = notLabel(
  parts.ItemIcon
) as TriggerMenuParts["ItemIcon"]

/**
 * A group of suggestions, a `View`, named by its `TriggerMenuGroupLabel`,
 * and hidden while none of its suggestions shows.
 * @experimental
 */
const TriggerMenuGroup: TriggerMenuParts["Group"] = parts.Group

/**
 * The group's heading, a `Text`, which names the group.
 * @experimental
 */
const TriggerMenuGroupLabel: TriggerMenuParts["GroupLabel"] = parts.GroupLabel

/**
 * A line between suggestions or groups, a `View` hidden from screen readers.
 * @experimental
 */
const TriggerMenuSeparator: TriggerMenuParts["Separator"] = parts.Separator

/**
 * Shown while no suggestion matches, a `View`. Rendering it keeps the menu
 * open with no matches; without it, the menu closes until something matches.
 * @experimental
 */
function TriggerMenuEmpty({
  children,
  ...props
}: PartProps<typeof View, TriggerMenuEmptyState>) {
  const content = (state: TriggerMenuEmptyState, interaction: never) =>
    typeof children === "function"
      ? children(state, interaction)
      : state.empty
        ? children
        : null
  return usePart(
    triggerMenu,
    "empty",
    {},
    { ...props, children: content } as Record<string, unknown>,
    View
  )
}

/**
 * A polite live region, a `View`, for content of your own, usually a
 * function of its state. Without it, the screen reader still hears the count.
 * @experimental
 */
function TriggerMenuStatus(
  props: PartProps<typeof View, TriggerMenuStatusState>
) {
  return usePart(
    triggerMenu,
    "status",
    {},
    props as Record<string, unknown>,
    View
  )
}

/**
 * The arguments still to type, like `<name>`, a `Text` placed where you
 * render it: a `TextInput` reports no caret position. Without children, the
 * hints.
 * @experimental
 */
function TriggerMenuHint({
  children = hintText,
  ...props
}: PartProps<typeof Text, TriggerMenuHintState>) {
  return usePart(
    triggerMenu,
    "hint",
    {},
    { ...props, children } as Record<string, unknown>,
    Text
  )
}

const hintText = (state: TriggerMenuHintState) => state.hint

/**
 * Renders data items. Used by data menus, and available for custom layouts.
 * @experimental
 */
function TriggerMenuItems({ items }: { items: TriggerMenuData<any> }) {
  return renderItems(items)
}

// Keyed by each suggestion, and each group by its label, so a filtered list
// keeps its suggestions.
// check-code: allow return-type recursive, so TypeScript cannot infer it.
function renderItems(
  items: readonly TriggerMenuData<any>[number][]
): React.ReactNode {
  return items.map((entry, index) => {
    if (typeof entry === "string") {
      return (
        <TriggerMenuItem key={entry} value={entry}>
          <Text>{entry}</Text>
        </TriggerMenuItem>
      )
    }
    if ("type" in entry && entry.type === "separator") {
      return <TriggerMenuSeparator key={`separator-${index}`} />
    }
    if ("type" in entry && entry.type === "group") {
      return (
        <TriggerMenuGroup key={`group-${entry.label ?? index}`}>
          {entry.label && (
            <TriggerMenuGroupLabel>{entry.label}</TriggerMenuGroupLabel>
          )}
          {renderItems(entry.items)}
        </TriggerMenuGroup>
      )
    }
    const { value, label, disabled, keywords } = entry as {
      value: unknown
      label: string
      disabled?: boolean
      keywords?: string[]
    }
    return (
      <TriggerMenuItem
        key={String(value)}
        value={value}
        label={label}
        disabled={disabled}
        {...(keywords && { keywords })}
      >
        <Text>{label}</Text>
      </TriggerMenuItem>
    )
  })
}

export type { TriggerMenuEditor } from "@ui-sdk/core/native"
export { createTriggerMenuController } from "@ui-sdk/core/trigger-menu"
export type {
  EditorChange,
  EditorReplaceOptions,
  ListFilter,
  ListItem,
  ListSeparator,
  TextEditorAdapter,
  TextRange,
  TextRect,
  Token,
  TokenInsert,
  TriggerAfter,
  TriggerArgument,
  TriggerBoundary,
  TriggerDefinition,
  TriggerItemsLoader,
  TriggerMatch,
  TriggerMenuApi,
  TriggerMenuChangeOptions,
  TriggerMenuContentProps,
  TriggerMenuContentState,
  TriggerMenuController,
  TriggerMenuData,
  TriggerMenuDataGroup,
  TriggerMenuDataItem,
  TriggerMenuDismissReason,
  TriggerMenuEmptyState,
  TriggerMenuHintState,
  TriggerMenuInputState,
  TriggerMenuItemIconProps,
  TriggerMenuItemIconState,
  TriggerMenuItemProps,
  TriggerMenuItemState,
  TriggerMenuOpenChangeReason,
  TriggerMenuOptions,
  TriggerMenuPrimitive,
  TriggerMenuQueryChangeReason,
  TriggerMenuSelectDetails,
  TriggerMenuStatusState,
  TriggerRule,
} from "@ui-sdk/core/trigger-menu"

export {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
  TriggerMenuHint,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuItems,
  TriggerMenuList,
  type TriggerMenuPlacementState,
  type TriggerMenuProps,
  TriggerMenuSeparator,
  TriggerMenuStatus,
  type NativeAnchor,
}
