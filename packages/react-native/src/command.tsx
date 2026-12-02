import {
  backCommand,
  commandNative,
  escapeCommand,
  focusCommand,
  keyCommand,
  submitCommand,
  typeCommand,
} from "@ui-sdk/core/native"
import {
  command,
  type CommandDataItem as CoreCommandDataItem,
  type CommandEmptyState,
  type CommandInputState,
  type CommandItemProps as CoreCommandItemProps,
  type CommandItemState,
  type CommandItemTextState,
  type CommandListState,
  type CommandOptions as CoreCommandOptions,
  type CommandPageProps,
  type CommandPrimitive,
  type CommandState,
} from "@ui-sdk/core/command"
import type { ListData, ListGroup } from "@ui-sdk/core/listbox"
import * as React from "react"
import {
  type KeyDownEvent,
  Platform,
  Pressable,
  Text,
  TextInput,
  type TextInputKeyPressEvent,
  View,
} from "react-native"
import { carry } from "./carried-context"
import {
  hasChild,
  itemLabel,
  notLabel,
  Placed,
  usePlaceContent,
  usePlacedContent,
} from "./children"
import { useControllerEntry } from "./controller-target"
import { useFieldControl } from "./field-context"
import { mergeProps, renderElement } from "./render-element"
import {
  createParts,
  type PartProps,
  type Parts,
  useAround,
  useHandle,
  usePart,
  usePrimitive,
} from "./use-primitive"

/**
 * A command as data. `shortcut` is absent on native.
 * @experimental
 */
type CommandDataItem = Omit<CoreCommandDataItem, "shortcut" | "items"> & {
  /** Commands on a page of their own. Choosing this command opens the page, and Backspace in the empty field goes back. */
  items?: CommandData
}

/**
 * A labelled group of commands, as data.
 * @experimental
 */
type CommandDataGroup = ListGroup<string, CommandDataItem>

/**
 * Commands as data: commands, plain strings, groups and separators.
 * @experimental
 */
type CommandData = ListData<string, CommandDataItem>

/**
 * The options `Command` takes, without the web's shortcuts.
 * @experimental
 */
type CommandOptions = Omit<CoreCommandOptions, "items" | "emptyItems"> & {
  /** The commands as data. Renders them for you, ranked as the user types, with pages for commands that have `items`. */
  items?: CommandData
  /** Commands shown instead of `items` on the first page while the search is empty, like recent or suggested ones. Needs `items`. */
  emptyItems?: CommandData
}

/**
 * Props of a command. `shortcut` is absent on native.
 * @experimental
 */
type CommandItemProps = Omit<CoreCommandItemProps, "shortcut">

type CommandParts = Parts<
  CommandPrimitive,
  {
    "item-icon": typeof View
    group: typeof View
    "group-label": typeof Text
    separator: typeof View
    status: typeof View
  }
>

const parts: CommandParts = createParts(
  command,
  {
    "item-icon": View,
    group: View,
    "group-label": Text,
    separator: View,
    status: View,
  },
  commandNative
)

// The page parts sit on: `null` for the first page, undefined outside any page.
const PageContext = carry(
  "CommandPage",
  React.createContext<string | null | undefined>(undefined)
)

type Clashing = "value" | "defaultValue" | "onChange" | "onSelect"

/**
 * The props of `Command`.
 * @experimental
 */
type CommandProps = CommandOptions &
  Omit<PartProps<typeof View, CommandState>, Clashing>

/**
 * A search field over an always-open list of commands, in a `View`. Typing
 * filters and ranks the commands, the highlighted one is announced, and the
 * return key runs it.
 * @experimental
 */
function Command({
  value,
  defaultValue,
  onValueChange,
  query,
  defaultQuery,
  onQueryChange,
  pages,
  defaultPages,
  onPagesChange,
  onAction,
  pendingAnnouncement,
  items,
  emptyItems,
  filter,
  autoHighlight,
  loop,
  status,
  onLoadMore,
  announcement,
  controller,
  debug,
  children,
  ...props
}: CommandProps) {
  const handle = usePrimitive(
    command,
    {
      value,
      defaultValue,
      onValueChange,
      query,
      defaultQuery,
      onQueryChange,
      pages,
      defaultPages,
      onPagesChange,
      onAction,
      pendingAnnouncement,
      items,
      emptyItems,
      filter,
      autoHighlight,
      loop,
      status,
      onLoadMore,
      announcement,
      controller,
      debug,
    },
    commandNative
  )
  useControllerEntry(controller, handle)
  const found =
    typeof children !== "function" && hasChild(children, CommandList)
  const [placed, place] = usePlacedContent(
    typeof children !== "function" && !!items && !found
  )
  const own = placed || found
  const content = (state: CommandState, interaction: never) =>
    typeof children === "function" ? (
      <Placed value={place}>{children(state, interaction)}</Placed>
    ) : (
      <>
        <Placed value={place}>{children}</Placed>
        <Placed value={null}>{items && !own && <CommandList />}</Placed>
      </>
    )
  return usePart(
    handle,
    "root",
    {},
    { ...props, children: content } as Record<string, unknown>,
    View
  )
}

// The list never closes, and TalkBack would offer a collapse from an
// expanded state, so the field reports none on Android.
const neverCollapses = (props: Record<string, any>) => {
  if (Platform.OS !== "android" || !props.accessibilityState) {
    return props
  }
  const { expanded: _, ...state } = props.accessibilityState
  return {
    ...props,
    accessibilityState: state,
    accessibilityActions: props.accessibilityActions?.filter(
      ({ name }: { name: string }) => name !== "expand" && name !== "collapse"
    ),
  }
}

/**
 * The search field, a `TextInput` with the combobox role. Typing filters
 * the commands, the return key runs the highlighted one, Backspace in the
 * empty field goes back a page, and VoiceOver's escape gesture empties the
 * field, then goes back. Name it with `aria-label`.
 * @experimental
 */
function CommandInput({
  render,
  ...props
}: Omit<
  PartProps<typeof TextInput, CommandInputState>,
  "value" | "defaultValue" | "children"
>) {
  const handle = useHandle(command)
  const { query, pages } = React.useSyncExternalStore(
    handle.instance.subscribe,
    () => handle.state
  )
  const user = useFieldControl(props as Record<string, unknown>, () =>
    handle.api.focus()
  )
  return usePart(
    handle,
    "input",
    {},
    mergeProps(
      {
        value: query,
        autoCorrect: false,
        autoCapitalize: "none",
        submitBehavior: "submit",
        onChangeText: (text: string) => typeCommand(handle.api, text),
        onSubmitEditing: () => submitCommand(handle.api),
        onKeyPress(event: TextInputKeyPressEvent) {
          if (event.nativeEvent.key === "Backspace") {
            backCommand(handle.api)
          }
        },
        onKeyDown:
          Platform.OS === "android"
            ? ({ nativeEvent }: KeyDownEvent) =>
                keyCommand(handle.api, nativeEvent.key)
            : undefined,
        onAccessibilityEscape:
          query || pages.length ? () => escapeCommand(handle.api) : undefined,
        onFocus: () => focusCommand(handle.instance.part("input", {}, true)),
        render: (
          own: Record<string, any>,
          state: CommandInputState,
          interaction: never
        ) =>
          renderElement(
            TextInput,
            neverCollapses(own),
            render,
            state,
            interaction
          ),
      },
      user
    ),
    TextInput
  )
}

/**
 * The listbox, a `View`. Without children, it renders the command's
 * `items`, ranked as the user types.
 * @experimental
 */
function CommandList({
  children,
  ...props
}: PartProps<typeof View, CommandListState>) {
  usePlaceContent()
  const handle = useHandle(command)
  const content = (state: CommandListState, interaction: never) =>
    typeof children === "function"
      ? children(state, interaction)
      : (children ??
        (handle.state.items ? <CommandItems items={state.items} /> : null))
  return usePart(
    handle,
    "list",
    {},
    { ...props, children: content } as Record<string, unknown>,
    View
  )
}

/**
 * A command: a `Pressable`, its own accessible element. Pressing it runs it,
 * with its `value` passed to the command's `onAction`. Its label is its
 * text, or `label`.
 * @experimental
 */
function CommandItem({
  value,
  label,
  keywords,
  disabled,
  page,
  index,
  onSelect,
  children,
  ...props
}: Omit<PartProps<typeof Pressable, CommandItemState>, Clashing> &
  CommandItemProps) {
  const handle = useHandle(command)
  const generated = React.useId()
  const group = useAround(command, "group")?.id as string | undefined
  const inPage = React.useContext(PageContext)
  const key = value ?? generated
  return usePart(
    handle,
    "item",
    {
      id: key,
      value: key,
      label: itemLabel(label, children) || key,
      disabled,
      page,
      index,
      onSelect,
      group,
      inPage,
      ...(keywords && { keywords }),
    } as never,
    mergeProps(
      {
        onFocus: () =>
          focusCommand(
            handle.instance.part("item", { id: key, value: key }, true)
          ),
      },
      { ...props, children }
    ),
    Pressable
  )
}

/**
 * The command's text, a `Text`. Its state holds the text in segments,
 * marking what the search matched. Without string content, it shows the
 * command's label.
 * @experimental
 */
function CommandItemText({
  children,
  ...props
}: PartProps<typeof Text, CommandItemTextState>) {
  const item = useAround(command, "item")
  if (!item) {
    throw new Error("<CommandItemText> must be used inside <CommandItem>.")
  }
  const label = (item.label ?? item.value) as string
  const text = typeof children === "string" ? children : label
  const content =
    typeof children === "function"
      ? children
      : (state: CommandItemTextState) =>
          state.segments.map((segment) => segment.text).join("")
  return usePart(
    command,
    "item-text",
    { id: item.value as string, text },
    { ...props, children: content } as Record<string, unknown>,
    Text
  )
}

/**
 * An icon inside a command, a `View`. Screen readers and filtering skip it,
 * and `mirror` flips it when the app runs right to left.
 * @experimental
 */
const CommandItemIcon = notLabel(parts.ItemIcon) as CommandParts["ItemIcon"]

/**
 * Commands shown while this page is on top. Without `value`, it's the first
 * page. Renders no view.
 * @experimental
 */
function CommandPage({
  value,
  children,
}: CommandPageProps & { children?: React.ReactNode }) {
  const page = () => (
    <PageContext.Provider value={value ?? null}>
      {children}
    </PageContext.Provider>
  )
  return usePart(command, "page", { value }, { render: page })
}

/**
 * A group of commands, a `View`, named by its `CommandGroupLabel`, and
 * hidden while none of its commands matches the search.
 * @experimental
 */
const CommandGroup: CommandParts["Group"] = parts.Group

/**
 * The group's heading, a `Text`, which names the group.
 * @experimental
 */
const CommandGroupLabel: CommandParts["GroupLabel"] = parts.GroupLabel

/**
 * A line between groups, a `View` hidden from screen readers. Composed
 * separators hide while the list is filtered.
 * @experimental
 */
const CommandSeparator: CommandParts["Separator"] = parts.Separator

/**
 * Shown while no command matches, a `View`. Its message is announced when it
 * appears.
 * @experimental
 */
function CommandEmpty({
  children,
  ...props
}: PartProps<typeof View, CommandEmptyState>) {
  const content = (state: CommandEmptyState, interaction: never) =>
    typeof children === "function"
      ? children(state, interaction)
      : state.empty
        ? children
        : null
  return usePart(
    command,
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
const CommandStatus: CommandParts["Status"] = parts.Status

/**
 * Renders data commands. Used by data command lists, and available for
 * custom layouts.
 * @experimental
 */
function CommandItems({ items }: { items: CommandData }) {
  return renderItems(items)
}

// Keyed by each command, and each group by its label, so a filtered list
// keeps its commands.
// check-code: allow return-type recursive, so TypeScript cannot infer it.
function renderItems(items: readonly CommandData[number][]): React.ReactNode {
  return items.map((entry, index) => {
    if (typeof entry === "string") {
      return (
        <CommandItem key={entry} value={entry}>
          <Text>{entry}</Text>
        </CommandItem>
      )
    }
    if ("type" in entry && entry.type === "separator") {
      return <CommandSeparator key={`separator-${index}`} />
    }
    if ("type" in entry && entry.type === "group") {
      return (
        <CommandGroup key={`group-${entry.label ?? index}`}>
          {entry.label && <CommandGroupLabel>{entry.label}</CommandGroupLabel>}
          {renderItems(entry.items)}
        </CommandGroup>
      )
    }
    const { value, label, disabled, keywords } = entry as CommandDataItem
    return (
      <CommandItem
        key={value}
        value={value}
        label={label}
        disabled={disabled}
        {...(keywords && { keywords })}
      >
        <Text>{label}</Text>
      </CommandItem>
    )
  })
}

export { createCommandController } from "@ui-sdk/core/command"
export type {
  CommandActionDetails,
  CommandApi,
  CommandChangeOptions,
  CommandController,
  CommandEmptyState,
  CommandInputState,
  CommandItemIconProps,
  CommandItemIconState,
  CommandItemState,
  CommandItemTextState,
  CommandListState,
  CommandPageProps,
  CommandPagesChangeReason,
  CommandPrimitive,
  CommandQueryChangeReason,
  CommandState,
  CommandStatusState,
  CommandValueChangeDetails,
  CommandValueChangeReason,
  ListAnnouncement,
  ListFilter,
  ListSeparator,
  MatchSegment,
  SearchFilter,
} from "@ui-sdk/core/command"

export {
  Command,
  type CommandData,
  type CommandDataGroup,
  type CommandDataItem,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  type CommandItemProps,
  CommandItems,
  CommandItemText,
  CommandList,
  type CommandOptions,
  CommandPage,
  type CommandProps,
  CommandSeparator,
  CommandStatus,
}
