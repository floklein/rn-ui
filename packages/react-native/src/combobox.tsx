import {
  backspaceCombobox,
  comboboxNative,
  fitComboboxChips,
  pressComboboxTrigger,
  submitCombobox,
  typeCombobox,
} from "@ui-sdk/core/native"
import {
  type ComboboxApi,
  type ComboboxArrowState,
  combobox,
  type ComboboxChipProps,
  type ComboboxChipState,
  type ComboboxChipsOverflowState,
  type ComboboxClearState,
  type ComboboxContentProps,
  type ComboboxContentState,
  type ComboboxCreateProps,
  type ComboboxCreateState,
  type ComboboxEmptyState,
  type ComboboxInputState,
  type ComboboxItemIconProps,
  type ComboboxItemIconState,
  type ComboboxItemProps,
  type ComboboxItemState,
  type ComboboxItemTextState,
  type ComboboxOptions,
  type ComboboxPrimitive,
  type ComboboxSelectAllState,
  type ComboboxTriggerState,
  type ComboboxValueProps,
  type ComboboxValueState,
  type ListData,
} from "@ui-sdk/core/combobox"
import {
  comboboxChips,
  comboboxCreate,
  comboboxItemIcons,
  comboboxSelectAll,
  type PresenceState,
  selectAllKey,
  withSource,
} from "@ui-sdk/core/renderer"
import * as React from "react"
import {
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputKeyPressEvent,
  View,
} from "react-native"
import {
  hasChild,
  itemLabel,
  learnLabels,
  notLabel,
  Placed as PlacedProvider,
  usePlaceContent,
  usePlacedContent,
} from "./children"
import { carry } from "./carried-context"
import { useControllerEntry } from "./controller-target"
import { useFieldControl, useInheritedDisabled } from "./field-context"
import { layerInput, pressSource } from "./native-host"
import { landIn, useHost } from "./overlay-host"
import {
  fromLeft,
  type NativeAnchor,
  placementOf,
  usePlaced,
  usePlacement,
} from "./placement"
import {
  createOutlet,
  type Outlet,
  OutletContext,
  PopupLayer,
  presentsAsSheet,
  sheetExit,
  SheetHeader,
  SheetInput,
  useOutlet,
  useSheetInput,
} from "./popup-parts"
import { mergeProps, withState } from "./render-element"
import {
  createParts,
  type ExitProps,
  HandleScope,
  type PartProps,
  type Parts,
  type PrimitiveHandle,
  useAround,
  useHandle,
  useNearest,
  usePart,
  usePressedPart,
  usePrimitive,
} from "./use-primitive"

type ComboboxParts = Parts<
  ComboboxPrimitive,
  {
    label: typeof Text
    clear: typeof Pressable
    "item-indicator": typeof View
    group: typeof View
    "group-label": typeof Text
    separator: typeof View
    status: typeof View
  }
>

const parts: ComboboxParts = createParts(
  combobox,
  {
    label: Text,
    clear: Pressable,
    "item-indicator": View,
    group: View,
    "group-label": Text,
    separator: View,
    status: View,
  },
  comboboxNative
)

/**
 * The fields placement adds to the content's state, as the web's CSS
 * variables and data attributes. Undefined until it's first placed.
 * @experimental
 */
type ComboboxPlacementState = {
  /** The side it opened on, after flipping. */
  side?: "top" | "right" | "bottom" | "left"
  /** How it lines up with the input. */
  align?: "start" | "center" | "end"
  /** The width of the input, or of the chips around it, or of the anchor it's placed against. */
  anchorWidth?: number
  /** The height of the input, or of the chips around it, or of the anchor it's placed against. */
  anchorHeight?: number
  /** The width it has before reaching the edge of the space it may use. */
  availableWidth?: number
  /** The height it has before reaching the edge of the space it may use, for a list that scrolls past it. */
  availableHeight?: number
  /** The point facing the input, as a `transformOrigin` style, like `"0px 0px"`. */
  transformOrigin?: string
  /** Where the input's center falls along the edge facing it, kept clear of the corners. */
  arrowOffset?: number
}

/**
 * The fields placement adds to the arrow's state.
 * @experimental
 */
type ComboboxArrowPlacementState = {
  /** The side the list opened on. */
  side?: "top" | "right" | "bottom" | "left"
  /** How the list lines up with the input. */
  align?: "start" | "center" | "end"
  /** Whether the arrow stopped short of the input's center at a corner. */
  arrowClamped?: boolean
}

type Clashing = "value" | "defaultValue" | "onChange" | "onSelect"

/**
 * The props of `Combobox`.
 * @experimental
 */
type ComboboxProps<
  T = string,
  Multiple extends boolean | undefined = false,
> = ComboboxOptions<T, Multiple> & {
  /** The list renders in the app's `OverlayHost`, so focus and the keyboard stay in the input. */
  modal?: never
  container?: never
  name?: never
  form?: never
  required?: never
  children?: React.ReactNode
}

/**
 * A text input that filters a list of options and holds the chosen one, or
 * several with `multiple`. `T` is inferred from `value`, `defaultValue`,
 * `items` or `onValueChange`. Renders no view of its own; its list renders
 * in the app's `OverlayHost`.
 * @experimental
 */
function Combobox<T = string, Multiple extends boolean | undefined = false>({
  children,
  ...options
}: ComboboxProps<T, Multiple>) {
  const disabled = useInheritedDisabled()
  const handle = usePrimitive(
    combobox,
    {
      ...(options as ComboboxOptions<any, any>),
      disabled: options.disabled || disabled,
    },
    comboboxNative
  )
  useControllerEntry(options.controller, handle)
  learnLabels(handle.api.internal, children)
  const [outlet] = React.useState(createOutlet)
  // A data combobox renders its list, unless the app placed a ComboboxContent.
  const found = hasChild(children, ComboboxContent)
  const [placed, place] = usePlacedContent(!!options.items && !found)
  return (
    <HandleScope handle={handle as unknown as PrimitiveHandle<never>}>
      <OutletContext.Provider value={outlet}>
        <PlacedProvider value={place}>{children}</PlacedProvider>
        <PlacedProvider value={null}>
          {options.items && !placed && !found && <ComboboxContent />}
        </PlacedProvider>
        <ComboboxLayer handle={handle} outlet={outlet} />
      </OutletContext.Provider>
    </HandleScope>
  )
}

// The list renders nowhere while it's closed, so a combobox whose value
// needs its items' labels keeps the prepared content in place, hidden.
function ComboboxLayer({
  handle,
  outlet,
}: {
  handle: PrimitiveHandle<ComboboxPrimitive>
  outlet: Outlet
}) {
  const { content } = React.useSyncExternalStore(outlet.subscribe, outlet.get)
  const parked = React.useSyncExternalStore(
    handle.instance.subscribe,
    () => !handle.state.mounted && handle.state.prepared
  )
  return (
    <>
      {parked && content}
      <PopupLayer handle={handle} outlet={outlet} modal={false} />
    </>
  )
}

// Placement reads the popup's internals, which Combobox's api keeps under
// `popupCore`; one object per combobox, since placement is kept by api.
const popupApis = new WeakMap<object, { internal: unknown }>()
function popupApiOf(api: ComboboxApi) {
  let popupApi = popupApis.get(api)
  if (!popupApi) {
    popupApis.set(api, (popupApi = { internal: api.internal.popupCore }))
  }
  return popupApi as never
}

const anchors = ["chips", "input"]

// What the chips overflow decides from: the widths the chips' views report,
// as a ResizeObserver does on the web.
type ChipsLayout = {
  available: number
  gap: number
  overflow: number
  reserve: number
  widths: Map<string, number>
  active: boolean
}

const chipsLayouts = new WeakMap<object, ChipsLayout>()
function chipsLayoutOf(api: ComboboxApi) {
  let layout = chipsLayouts.get(api)
  if (!layout) {
    layout = {
      available: 0,
      gap: 0,
      overflow: 0,
      reserve: 0,
      widths: new Map(),
      active: false,
    }
    chipsLayouts.set(api, layout)
  }
  return layout
}

function fitChips(api: ComboboxApi) {
  const { available, gap, overflow, reserve, widths, active } =
    chipsLayoutOf(api)
  if (!active || !available) {
    return
  }
  fitComboboxChips(api, {
    available,
    gap,
    overflow,
    reserve,
    widths: api.internal.selection.keys().map((key: string) => widths.get(key)),
  })
}

// A style's own number, when it's a plain style and not a function of state.
function styleNumber(style: unknown, ...names: string[]) {
  if (typeof style === "function") {
    return 0
  }
  const flat = (StyleSheet.flatten(style as never) ?? {}) as Record<
    string,
    unknown
  >
  const found = names
    .map((name) => flat[name])
    .find((value) => value !== undefined)
  return typeof found === "number" ? found : 0
}

const insets = (side: string, logical: string) => [
  `padding${logical}`,
  `padding${side}`,
  "paddingHorizontal",
  "padding",
]

const edges = (side: string, logical: string) => [
  `border${logical}Width`,
  `border${side}Width`,
  "borderWidth",
]

/**
 * A visible label for the combobox, a `Text` that names the input. Pressing
 * it starts editing the input.
 * @experimental
 */
const ComboboxLabel: ComboboxParts["Label"] = parts.Label

/**
 * The input, a `TextInput` with the combobox role. Typing filters the list
 * and opens it, the highlighted item is announced, and the return key
 * chooses it.
 * @experimental
 */
function ComboboxInput(
  props: Omit<
    PartProps<typeof TextInput, ComboboxInputState>,
    "value" | "defaultValue" | "children" | "readOnly" | "editable"
  > & { disabled?: never }
) {
  const handle = useHandle(combobox)
  const { query, disabled, readOnly, formDisabled } =
    React.useSyncExternalStore(handle.instance.subscribe, () => handle.state)
  const editable = !disabled && !formDisabled && !readOnly
  // Android reports a key after the text it changed, so a Backspace that
  // emptied the input isn't one in an empty input.
  const changed = React.useRef(false)
  const user = useFieldControl(props as Record<string, unknown>, () =>
    handle.api.focus()
  )
  chipsLayoutOf(handle.api).reserve = styleNumber(user.style, "minWidth")
  const sheet = useSheetInput(handle)
  const input = usePart(
    handle,
    "input",
    {},
    mergeProps(
      // eslint-disable-next-line react-hooks/refs -- mergeProps reads no ref and calls no handler during render.
      {
        value: query,
        editable,
        autoCorrect: false,
        autoCapitalize: "none",
        submitBehavior: "submit",
        accessibilityState: { disabled: !editable },
        onTouchStart: landIn(handle.api),
        onChangeText(text: string) {
          changed.current = true
          typeCombobox(handle.api, text)
        },
        onKeyPress({ nativeEvent }: TextInputKeyPressEvent) {
          const emptied = Platform.OS === "android" && changed.current
          changed.current = false
          if (nativeEvent.key === "Backspace" && !emptied) {
            backspaceCombobox(handle.api)
          }
        },
        onSubmitEditing: () => submitCombobox(handle.api),
        onAccessibilityAction(event: AccessibilityActionEvent) {
          const { actionName } = event.nativeEvent
          withSource("virtual", () => {
            if (actionName === "expand") {
              handle.api.internal.show({
                by: "keyboard",
                reason: "trigger-press",
              })
            } else if (actionName === "collapse") {
              handle.api.internal.hide({ reason: "trigger-press" })
            }
          })
        },
        onFocus: () => handle.api.internal.store.set({ focusInList: false }),
      },
      sheet.props,
      user
    ),
    TextInput
  )
  return <SheetInput inHeader={sheet.inHeader}>{input}</SheetInput>
}

/**
 * A `Pressable` that opens and closes the list. A screen reader's press
 * moves its focus to the selected item, or the first. Name it with
 * `aria-label`.
 * @experimental
 */
function ComboboxTrigger(
  props: PartProps<typeof Pressable, ComboboxTriggerState>
) {
  const handle = useHandle(combobox)
  return usePressedPart(
    handle,
    "trigger",
    {},
    mergeProps({ onTouchStart: landIn(handle.api) }, props),
    Pressable,
    (part) => () => pressComboboxTrigger(part, pressSource())
  )
}

/**
 * A `Pressable` that selects nothing and empties the input, shown while
 * there's a value or text to clear, or always with `keepMounted`. Name it
 * with `aria-label`.
 * @experimental
 */
const ComboboxClear: ComboboxParts["Clear"] = parts.Clear

type ContentPartProps = PartProps<
  typeof View,
  ComboboxContentState & PresenceState & ComboboxPlacementState
> &
  Omit<ComboboxContentProps, "container" | "anchor"> & {
    /** Places the list against this instead of the input: a view, like a ref's `current`, or a point in window coordinates. */
    anchor?: NativeAnchor | null
  } & ExitProps

/**
 * The popup that holds the list, a `View` placed against the input, or the
 * chips around it, in the app's `OverlayHost`, with the placement in its
 * state. VoiceOver's escape gesture on it closes the list with the
 * `"escape-key"` reason. Pass `onExit` to keep it on screen while it
 * animates out.
 * @experimental
 */
function ComboboxContent(props: ContentPartProps) {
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
  arrowPadding,
  anchor,
  keepMounted,
  children,
  onExit,
  ...props
}: ContentPartProps) {
  const handle = useHandle(combobox)
  const mounted = React.useSyncExternalStore(
    handle.instance.subscribe,
    () => handle.state.mounted
  )
  const sheet = presentsAsSheet(handle)
  const placement = usePlacement(
    popupApiOf(handle.api),
    useHost(),
    props.style,
    mounted && !sheet,
    anchors
  )
  const placed = usePlaced(placement)
  const body = (
    state: ComboboxContentState & PresenceState & ComboboxPlacementState,
    interaction: never
  ) => (
    <>
      <SheetHeader handle={handle} />
      {typeof children === "function"
        ? children(state, interaction)
        : (children ?? (state.items && handle.state.items && <ComboboxList />))}
    </>
  )
  return usePart(
    combobox,
    "content",
    {
      side,
      align,
      sideOffset,
      alignOffset,
      collisionPadding,
      arrowPadding,
      anchor: anchor as never,
      keepMounted,
    },
    mergeProps(
      {
        ref: placement.content,
        style: sheet
          ? undefined
          : {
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
          ComboboxContentState & PresenceState,
          ComboboxPlacementState
        >({ ...props, children: body }, () => ({ ...placed?.state })),
      },
      { onExit: sheetExit(handle, onExit) }
    ),
    View
  )
}

/**
 * The listbox, a `View`. Without children, it renders the combobox's
 * `items` that match.
 * @experimental
 */
function ComboboxList({
  children = listItems,
  ...props
}: PartProps<typeof View, ComboboxContentState>) {
  return usePart(
    combobox,
    "list",
    {},
    { ...props, children } as Record<string, unknown>,
    View
  )
}

const listItems = (state: ComboboxContentState) => (
  <ComboboxItems items={state.items} />
)

type ItemPartProps<T> = Omit<
  PartProps<typeof Pressable, ComboboxItemState>,
  Clashing
> &
  ComboboxItemProps<T>

/**
 * An option: a `Pressable`, its own accessible element, selected while its
 * value is the combobox's value. Pressing it chooses it, or toggles it with
 * `multiple`. Its label is its text, or `label`.
 * @experimental
 */
function ComboboxItem<T = string>({
  value,
  label,
  keywords,
  disabled,
  index,
  children,
  ...props
}: ItemPartProps<T>) {
  const handle = useHandle(combobox)
  const key = handle.api.internal.keyOf(value)
  const group = useAround(combobox, "group")?.id as string | undefined
  return usePart(
    handle,
    "item",
    {
      id: key,
      value,
      label: itemLabel(label, children),
      disabled,
      index,
      group,
      ...(keywords && { keywords }),
    } as never,
    mergeProps(
      {
        // Keyboard focus in the list says the option itself, so the
        // highlight it moves isn't announced too.
        onFocus: () => {
          handle.api.internal.store.set({ focusInList: true })
          handle.api.internal.listbox.highlight(key, { focus: false })
        },
      },
      { ...props, children }
    ),
    Pressable
  )
}

/**
 * The item's text, a `Text`. Its state holds the text in segments, marking
 * what the input's text matched. Without string content, it shows the
 * item's label.
 * @experimental
 */
function ComboboxItemText({
  children,
  ...props
}: PartProps<typeof Text, ComboboxItemTextState>) {
  const item = useAround(combobox, "item")
  if (!item) {
    throw new Error("<ComboboxItemText> must be used inside <ComboboxItem>.")
  }
  const label = (item.label as string | undefined) ?? (item.value as string)
  const text = typeof children === "string" ? children : (label ?? "")
  const content =
    typeof children === "function"
      ? children
      : (state: ComboboxItemTextState) =>
          state.segments.map((segment) => segment.text).join("")
  return usePart(
    combobox,
    "item-text",
    { id: item.value as string, text },
    { ...props, children: content } as Record<string, unknown>,
    Text
  )
}

/**
 * An option that selects every item that matches, with `multiple`: in its
 * group inside a `ComboboxGroup`, or in the whole list. A `Pressable`,
 * checked or mixed.
 * @experimental
 */
function ComboboxSelectAll(
  props: PartProps<typeof Pressable, ComboboxSelectAllState>
) {
  const handle = useHandle(combobox)
  handle.instance.use(comboboxSelectAll)
  const part = {
    id: selectAllKey(useAround(combobox, "group")?.id as string | undefined),
  }
  return usePart(
    handle,
    "select-all" as never,
    part as never,
    props as Record<string, unknown>,
    Pressable
  )
}

/**
 * The check inside a selected item, a `View`. Rendered while it's selected,
 * or always with `keepMounted`. Hidden from screen readers.
 * @experimental
 */
const ComboboxItemIndicator = notLabel(
  parts.ItemIndicator
) as ComboboxParts["ItemIndicator"]

const iconNodes = new WeakMap<object, React.ReactNode>()

/**
 * An icon inside an item, a `View`. `ComboboxValueIcon` shows the selected
 * item's beside the input. Screen readers and filtering skip it, and
 * `mirror` flips it when the app runs right to left.
 * @experimental
 */
const ComboboxItemIcon = notLabel(function ComboboxItemIcon({
  mirror,
  children,
  ...props
}: PartProps<typeof View, ComboboxItemIconState> & ComboboxItemIconProps) {
  const handle = useHandle(combobox)
  handle.instance.use(comboboxItemIcons)
  const part = {
    id: React.useId(),
    mirror,
    item: useAround(combobox, "item")?.value as string | undefined,
  }
  const instancePart = handle.instance.part("item-icon" as never, part as never)
  iconNodes.set(instancePart, children as React.ReactNode)
  return usePart(
    handle,
    "item-icon" as never,
    part as never,
    { ...props, children } as never,
    View
  )
})

/**
 * The selected item's icon, a copy of its `ComboboxItemIcon`'s children in a
 * `View`, like before the input. Rendered while one item is selected and it
 * has an icon.
 * @experimental
 */
function ComboboxValueIcon(props: Omit<PartProps<typeof View>, "children">) {
  return useNearest(combobox) ? <ValueIconPart {...props} /> : null
}

function ValueIconPart(props: Omit<PartProps<typeof View>, "children">) {
  const handle = useHandle(combobox)
  handle.instance.use(comboboxItemIcons)
  React.useSyncExternalStore(
    handle.instance.subscribe,
    () => handle.state.icons
  )
  const keys = handle.api.internal.selection.keys()
  const icon =
    keys.length === 1 ? handle.api.internal.icons.get(keys[0]) : undefined
  return usePart(
    handle,
    "value-icon" as never,
    {} as never,
    { ...props, children: icon && iconNodes.get(icon) } as never,
    View
  )
}

/**
 * A group of items, a `View`, named by its `ComboboxGroupLabel`, and hidden
 * while none of its items shows.
 * @experimental
 */
const ComboboxGroup: ComboboxParts["Group"] = parts.Group

/**
 * The group's heading, a `Text`, which names the group.
 * @experimental
 */
const ComboboxGroupLabel: ComboboxParts["GroupLabel"] = parts.GroupLabel

/**
 * A line between items or groups, a `View` hidden from screen readers.
 * @experimental
 */
const ComboboxSeparator: ComboboxParts["Separator"] = parts.Separator

/**
 * An option that creates an item from the input's text, a `Pressable` shown
 * while the text matches no item's label. Its text defaults to
 * `Create “…”`, and the return key chooses it when nothing is highlighted.
 * @experimental
 */
function ComboboxCreate({
  onCreate,
  minLength,
  children = create,
  ...props
}: Omit<PartProps<typeof Pressable, ComboboxCreateState>, Clashing> &
  ComboboxCreateProps) {
  const handle = useHandle(combobox)
  handle.instance.use(comboboxCreate)
  return usePart(
    handle,
    "create" as never,
    { onCreate, minLength } as never,
    { ...props, children } as never,
    Pressable
  )
}

const create = (state: ComboboxCreateState) => (
  <Text>{`Create “${state.query}”`}</Text>
)

/**
 * Shown while no item matches, a `View`. Its message is announced when it
 * appears.
 * @experimental
 */
function ComboboxEmpty({
  children,
  ...props
}: PartProps<typeof View, ComboboxEmptyState>) {
  const content = (state: ComboboxEmptyState, interaction: never) =>
    typeof children === "function"
      ? children(state, interaction)
      : state.empty
        ? children
        : null
  return usePart(
    combobox,
    "empty",
    {},
    { ...props, children: content } as Record<string, unknown>,
    View
  )
}

/**
 * A polite live region for loading and result counts, a `View`. Its content
 * is yours, usually a function of its state.
 * @experimental
 */
const ComboboxStatus: ComboboxParts["Status"] = parts.Status

/**
 * The selected value's labels, for rendering chips or a summary. Renders no
 * view of its own: its children, a function of its state, or the labels as
 * text.
 * @experimental
 */
function ComboboxValue({
  maxLabels,
  getMoreLabel,
  children,
}: ComboboxValueProps & {
  children?: React.ReactNode | ((state: ComboboxValueState) => React.ReactNode)
}) {
  const value = (_props: unknown, state: ComboboxValueState) => (
    <>
      {typeof children === "function"
        ? children(state)
        : (children ?? state.label)}
    </>
  )
  return usePart(combobox, "value", { maxLabels, getMoreLabel }, {
    render: value,
  } as never)
}

/**
 * The selected values as chips around the input, a `View` with the toolbar
 * role, named by the combobox's label.
 * @experimental
 */
function ComboboxChips(props: PartProps<typeof View>) {
  const handle = useHandle(combobox)
  handle.instance.use(comboboxChips)
  return usePart(
    handle,
    "chips" as never,
    {} as never,
    mergeProps(
      {
        onLayout(event: LayoutChangeEvent) {
          const layout = chipsLayoutOf(handle.api)
          const style = props.style
          // The web measures the content box; a layout is the border box.
          layout.available =
            event.nativeEvent.layout.width -
            styleNumber(style, ...insets("Left", "Start")) -
            styleNumber(style, ...insets("Right", "End")) -
            styleNumber(style, ...edges("Left", "Start")) -
            styleNumber(style, ...edges("Right", "End"))
          layout.gap = styleNumber(style, "columnGap", "gap")
          fitChips(handle.api)
        },
      },
      props
    ) as never,
    View
  )
}

const ChipContext = carry(
  "ComboboxChip",
  React.createContext<{ value: unknown } | null>(null)
)

/**
 * A selected value as a chip, a `View` named by its label. Hidden once it
 * collapses into `ComboboxChipsOverflow`.
 * @experimental
 */
function ComboboxChip<T = string>({
  value,
  children = chipLabel,
  ...props
}: Omit<PartProps<typeof View, ComboboxChipState>, Clashing> &
  ComboboxChipProps<T>) {
  const handle = useHandle(combobox)
  handle.instance.use(comboboxChips)
  const key = handle.api.internal.keyOf(value)
  const chip = React.useMemo(() => ({ value }), [value])
  React.useEffect(
    () => () => {
      chipsLayoutOf(handle.api).widths.delete(key)
      fitChips(handle.api)
    },
    [handle.api, key]
  )
  return (
    <ChipContext.Provider value={chip}>
      {usePart(
        handle,
        "chip" as never,
        { id: key, value } as never,
        mergeProps(
          {
            // One TalkBack stop that reads its label alone, not again with
            // its text, beside its remove button; `accessible` would add a Tab stop.
            screenReaderFocusable: Platform.OS === "android" || undefined,
            onLayout(event: LayoutChangeEvent) {
              const { width } = event.nativeEvent.layout
              // A collapsed chip reports nothing, and keeps the width it had.
              if (width > 0) {
                chipsLayoutOf(handle.api).widths.set(key, width)
                fitChips(handle.api)
              }
            },
          },
          { ...props, children }
        ) as never,
        View
      )}
    </ChipContext.Provider>
  )
}

const chipLabel = (state: ComboboxChipState) => <Text>{state.label}</Text>

/**
 * A `Pressable` inside a chip that removes its value. Name it with
 * `aria-label`.
 * @experimental
 */
function ComboboxChipRemove(
  props: PartProps<typeof Pressable, ComboboxClearState>
) {
  const handle = useHandle(combobox)
  handle.instance.use(comboboxChips)
  const chip = React.useContext(ChipContext)
  if (!chip) {
    throw new Error("<ComboboxChipRemove> must be used inside <ComboboxChip>.")
  }
  return usePart(
    handle,
    "chip-remove" as never,
    { id: handle.api.internal.keyOf(chip.value), value: chip.value } as never,
    props as never,
    Pressable
  )
}

/**
 * How many chips don't fit beside the input, a `Text`: "+2 more". Rendered
 * among the chips, it collapses the ones past the first line's room into it.
 * @experimental
 */
function ComboboxChipsOverflow({
  children = more,
  ...props
}: PartProps<typeof Text, ComboboxChipsOverflowState>) {
  const handle = useHandle(combobox)
  handle.instance.use(comboboxChips)
  React.useEffect(() => {
    const layout = chipsLayoutOf(handle.api)
    layout.active = true
    fitChips(handle.api)
    return () => {
      layout.active = false
      handle.api.internal.setVisibleChips(null)
    }
  }, [handle.api])
  return usePart(
    handle,
    "chips-overflow" as never,
    {} as never,
    mergeProps(
      {
        onLayout(event: LayoutChangeEvent) {
          const { width } = event.nativeEvent.layout
          if (width > 0) {
            chipsLayoutOf(handle.api).overflow = width
            fitChips(handle.api)
          }
        },
      },
      { ...props, children }
    ) as never,
    Text
  )
}

const more = (state: ComboboxChipsOverflowState) => `+${state.count} more`

/**
 * A `View` on the list's edge that points at the input. Hidden from screen
 * readers.
 * @experimental
 */
function ComboboxArrow(
  props: PartProps<
    typeof View,
    ComboboxArrowState & ComboboxArrowPlacementState
  >
) {
  const handle = useHandle(combobox)
  const placement = placementOf(popupApiOf(handle.api))
  const arrow = usePlaced(placement)?.arrow
  const vertical = arrow?.side === "top" || arrow?.side === "bottom"
  return usePart(
    combobox,
    "arrow",
    {},
    mergeProps(
      {
        ref: placement.arrow,
        style: {
          position: "absolute",
          ...(arrow &&
            (vertical ? fromLeft(arrow.offset) : { top: arrow.offset })),
        },
      },
      {
        ...props,
        ...withState<ComboboxArrowState, ComboboxArrowPlacementState>(
          props,
          () => ({
            side: arrow?.side,
            align: arrow?.align,
            arrowClamped: arrow?.arrowClamped,
          })
        ),
      }
    ),
    View
  )
}

/**
 * Renders data items. Used by data comboboxes, and available for custom
 * layouts.
 * @experimental
 */
function ComboboxItems({ items }: { items: ListData<unknown> }) {
  const handle = useHandle(combobox)
  return renderItems(items, handle.api.internal.keyOf)
}

// Keyed by each item's key, and each group by its label, so a filtered list
// keeps its options.
// check-code: allow return-type recursive, so TypeScript cannot infer it.
function renderItems(
  items: readonly ListData<any>[number][],
  keyOf: (value: unknown) => string
): React.ReactNode {
  return items.map((entry, index) => {
    if (typeof entry === "string") {
      return (
        <ComboboxItem key={entry} value={entry}>
          <Text>{entry}</Text>
        </ComboboxItem>
      )
    }
    if ("type" in entry && entry.type === "separator") {
      return <ComboboxSeparator key={`separator-${index}`} />
    }
    if ("type" in entry && entry.type === "group") {
      return (
        <ComboboxGroup key={`group-${entry.label ?? index}`}>
          {entry.label && (
            <ComboboxGroupLabel>{entry.label}</ComboboxGroupLabel>
          )}
          {renderItems(entry.items, keyOf)}
        </ComboboxGroup>
      )
    }
    const { value, label, disabled, keywords } = entry as {
      value: unknown
      label: string
      disabled?: boolean
      keywords?: string[]
    }
    return (
      <ComboboxItem
        key={keyOf(value)}
        value={value}
        label={label}
        disabled={disabled}
        {...(keywords && { keywords })}
      >
        <Text>{label}</Text>
      </ComboboxItem>
    )
  })
}

export { createComboboxController } from "@ui-sdk/core/combobox"
// Core's `ComboboxValue` type ends in `Data` here, since the component has its name.
export type {
  ComboboxApi,
  ComboboxArrowState,
  ComboboxChangeOptions,
  ComboboxChipProps,
  ComboboxChipState,
  ComboboxChipsOverflowState,
  ComboboxClearProps,
  ComboboxClearState,
  ComboboxContentProps,
  ComboboxContentState,
  ComboboxController,
  ComboboxCreateProps,
  ComboboxCreateState,
  ComboboxDismissReason,
  ComboboxEmptyState,
  ComboboxInputState,
  ComboboxItemIconProps,
  ComboboxItemIconState,
  ComboboxItemIndicatorProps,
  ComboboxItemIndicatorState,
  ComboboxItemProps,
  ComboboxItemState,
  ComboboxItemTextState,
  ComboboxOpenChangeReason,
  ComboboxOptions,
  ComboboxPrimitive,
  ComboboxQueryChangeReason,
  ComboboxSelectAllState,
  ComboboxStatusState,
  ComboboxTriggerState,
  ComboboxValue as ComboboxValueData,
  ComboboxValueChangeReason,
  ComboboxValueProps,
  ComboboxValueState,
  ListAnnouncement,
  ListData,
  ListFilter,
  ListGroup,
  ListHighlightDetails,
  ListItem,
  ListSeparator,
  MatchSegment,
} from "@ui-sdk/core/combobox"

export {
  Combobox,
  ComboboxArrow,
  type ComboboxArrowPlacementState,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxChipsOverflow,
  ComboboxClear,
  ComboboxContent,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIcon,
  ComboboxItemIndicator,
  ComboboxItems,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
  type ComboboxPlacementState,
  type ComboboxProps,
  ComboboxSelectAll,
  ComboboxSeparator,
  ComboboxStatus,
  ComboboxTrigger,
  ComboboxValue,
  ComboboxValueIcon,
  type NativeAnchor,
}
