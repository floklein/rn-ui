import { waterfallNative } from "@ui-sdk/core/native"
import {
  waterfall,
  type WaterfallAxisProps,
  type WaterfallAxisState,
  type WaterfallOptions,
  type WaterfallRowProps,
  type WaterfallRowState as WaterfallRowCoreState,
  type WaterfallState,
  type WaterfallTimeState,
} from "@ui-sdk/core/waterfall"
import * as React from "react"
import {
  Platform,
  Pressable,
  Text,
  View,
} from "react-native"
import { withState } from "./render-element"
import {
  createParts,
  type PartProps,
  type Parts,
  useAround,
  useHandle,
  usePressedPart,
  usePrimitive,
  usePart,
} from "./use-primitive"

type Place = {
  /** Where the span's bar starts on the axis, from 0 to 100: the web's `--waterfall-start`. */
  start: number
  /** How much of the axis the span's bar covers, from 0 to 100: the web's `--waterfall-size`. */
  size: number
}

/**
 * The state a row and every part inside it hand `style`, `className`,
 * `children` and `render` functions: core's, with where the span's bar sits
 * on the axis, the web's `--waterfall-start` and `--waterfall-size`.
 * @experimental
 */
type WaterfallRowState = WaterfallRowCoreState & Place

type WaterfallParts = Parts<
  typeof waterfall,
  {
    "header-row": typeof View
    "column-header": typeof View
    axis: typeof View
    tick: typeof Text
    mark: typeof View
    row: typeof Pressable
    "row-header": typeof View
    indicator: typeof Pressable
    cell: typeof View
    bar: typeof View
  }
>

const parts: WaterfallParts = createParts(
  waterfall,
  {
    "header-row": View,
    "column-header": View,
    axis: View,
    tick: Text,
    mark: View,
    row: Pressable,
    "row-header": View,
    indicator: Pressable,
    cell: View,
    bar: View,
  },
  waterfallNative
)

/**
 * A trace's spans on a shared time axis, as rows you expand and collapse, in
 * a `View` with the grid role. Each row is one element a screen reader reads
 * with its bar's times. Without children, it renders a row for every span.
 * @experimental
 */
function Waterfall({
  items,
  range,
  value,
  defaultValue,
  onValueChange,
  expanded,
  defaultExpanded,
  onExpandedChange,
  onHighlight,
  format,
  locale,
  getBarLabel,
  controller,
  debug,
  children,
  ...props
}: WaterfallOptions & PartProps<typeof View, WaterfallState>) {
  const handle = usePrimitive(
    waterfall,
    {
      items,
      range,
      value,
      defaultValue,
      onValueChange,
      expanded,
      defaultExpanded,
      onExpandedChange,
      onHighlight,
      format,
      locale,
      getBarLabel,
      controller,
      debug,
    },
    waterfallNative
  )
  const all = React.useSyncExternalStore(handle.instance.subscribe, () =>
    handle.api.internal.all()
  )
  const content =
    children ??
    all.map((item) => (
      <WaterfallRow key={item.value} value={item.value}>
        <WaterfallRowHeader>
          {item.children && <WaterfallIndicator />}
          <Text>{item.label}</Text>
        </WaterfallRowHeader>
        <WaterfallBar />
      </WaterfallRow>
    ))
  return usePart(
    handle,
    "root",
    {},
    { ...props, children: content } as Record<string, unknown>,
    View
  )
}

// A part inside a row skips the range and the spans in core's state, so it
// follows its bar's place itself.
function usePlace(key: string | undefined) {
  const handle = useHandle(waterfall)
  const placement = () =>
    key === undefined
      ? { start: 0, size: 0 }
      : handle.api.internal.placement(handle.state, key)
  const start = React.useSyncExternalStore(
    handle.instance.subscribe,
    () => placement().start
  )
  const size = React.useSyncExternalStore(
    handle.instance.subscribe,
    () => placement().size
  )
  return { start, size }
}

/**
 * The row of column headers, above the rows.
 * @experimental
 */
const WaterfallHeaderRow: WaterfallParts["HeaderRow"] = parts.HeaderRow

/**
 * A column's header, like "Name" or "Timeline".
 * @experimental
 */
const WaterfallColumnHeader: WaterfallParts["ColumnHeader"] = parts.ColumnHeader

/**
 * The ruler of round times above the bars, hidden from screen readers.
 * Without children, it renders its ticks.
 * @experimental
 */
function WaterfallAxis({
  children = ticks,
  ...props
}: PartProps<typeof View, WaterfallAxisState> & WaterfallAxisProps) {
  return <parts.Axis {...props}>{children}</parts.Axis>
}

const ticks = (state: WaterfallAxisState) =>
  state.ticks.map((tick) => <WaterfallTick key={tick.time} time={tick.time} />)

/**
 * One time on the axis, as a `Text`, placed by its state's `position`.
 * Without children, it shows the time.
 * @experimental
 */
function WaterfallTick({
  children = label,
  ...props
}: React.ComponentProps<WaterfallParts["Tick"]>) {
  return <parts.Tick {...props}>{children}</parts.Tick>
}

const label = (state: WaterfallTimeState) => state.label

/**
 * A moment across every row, like DOMContentLoaded, placed by its state's
 * `position`.
 * @experimental
 */
const WaterfallMark: WaterfallParts["Mark"] = parts.Mark

const actionLabels = { expand: "Expand", collapse: "Collapse" }

/**
 * One span's row: a `Pressable` with the button role that selects the span,
 * read as one element. A screen reader's expand and collapse actions open
 * and close a span with children.
 * @experimental
 */
function WaterfallRow({
  value,
  accessibilityActions,
  ...props
}: WaterfallRowProps & PartProps<typeof Pressable, WaterfallRowState>) {
  const handle = useHandle(waterfall)
  const place = usePlace(value)
  const action = React.useSyncExternalStore(handle.instance.subscribe, () =>
    !handle.api.internal.isBranch(value)
      ? undefined
      : handle.api.isExpanded(value)
        ? "collapse"
        : "expand"
  )
  const given = accessibilityActions ?? []
  // VoiceOver reaches expand and collapse only as named actions, which
  // TalkBack offers from the expanded state.
  const toggle =
    given.find((other) => other.name === action) ??
    (action && Platform.OS === "ios"
      ? { name: action, label: actionLabels[action] }
      : undefined)
  const others = given.filter(
    (other) => other.name !== "expand" && other.name !== "collapse"
  )
  const actions = toggle ? [toggle, ...others] : others
  return usePressedPart(
    handle,
    "row",
    { value },
    {
      accessibilityRole: "button",
      ...props,
      accessibilityActions: actions.length ? actions : undefined,
      ...withState<WaterfallRowCoreState, Place>(props, () => place),
    } as Record<string, unknown>,
    Pressable,
    undefined,
    () => () => handle.api.internal.pressIndicator(value)
  )
}

type InsideRow<Host extends typeof View | typeof Pressable> = (
  props: PartProps<Host, WaterfallRowState>
) => React.ReactNode

// Cells are read inside their row's one element, so none has a role of its own.
const insideRow = <Host extends typeof View | typeof Pressable>(
  Part: React.ComponentType<PartProps<Host, WaterfallRowCoreState>>,
  role?: "none"
) =>
  function InsideRow(props: PartProps<Host, WaterfallRowState>) {
    const row = useAround(waterfall, "row") as { value?: string } | undefined
    const place = usePlace(row?.value)
    return (
      <Part
        accessibilityRole={role}
        {...(props as PartProps<Host, WaterfallRowCoreState>)}
        {...withState<WaterfallRowCoreState, Place>(props, () => place)}
      />
    )
  }

/**
 * The cell that names the span. Put the indicator and the span's label in it.
 * @experimental
 */
const WaterfallRowHeader: InsideRow<typeof View> = insideRow(parts.RowHeader)

/**
 * The arrow that expands and collapses a span with children: a `Pressable`
 * hidden from screen readers, which open the span from its row.
 * @experimental
 */
const WaterfallIndicator: InsideRow<typeof Pressable> = insideRow(
  parts.Indicator
)

/**
 * A cell of your own, like a status or a size.
 * @experimental
 */
const WaterfallCell: InsideRow<typeof View> = insideRow(parts.Cell, "none")

/**
 * The cell on the time axis, which screen readers hear as the span's start
 * and duration. Place its bar with the state's `start` and `size`.
 * @experimental
 */
const WaterfallBar: InsideRow<typeof View> = insideRow(parts.Bar, "none")

export {
  createWaterfallController,
  visibleWaterfallRows,
} from "@ui-sdk/core/waterfall"
export type {
  ListHighlightDetails,
  NumberFormat,
  WaterfallApi,
  WaterfallAxisProps,
  WaterfallAxisState,
  WaterfallBarLabelDetails,
  WaterfallChangeOptions,
  WaterfallController,
  WaterfallData,
  WaterfallDataItem,
  WaterfallDataRow,
  WaterfallExpandedChangeReason,
  WaterfallOptions,
  WaterfallPrimitive,
  WaterfallRowPartProps,
  WaterfallRowProps,
  WaterfallState,
  WaterfallTickData,
  WaterfallTimeProps,
  WaterfallTimeState,
  WaterfallValueChangeReason,
} from "@ui-sdk/core/waterfall"

export {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallCell,
  WaterfallColumnHeader,
  WaterfallHeaderRow,
  WaterfallIndicator,
  WaterfallMark,
  WaterfallRow,
  WaterfallRowHeader,
  type WaterfallRowState,
  WaterfallTick,
}
