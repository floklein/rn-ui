import {
  createWaterfallController,
  visibleWaterfallRows,
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallColumnHeader,
  WaterfallHeaderRow,
  WaterfallIndicator,
  WaterfallRow,
  type WaterfallRowState,
  WaterfallRowHeader,
  type WaterfallTimeState,
  WaterfallTick,
  type WaterfallData,
} from "@ui-sdk/react-native/waterfall"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { useLog } from "../../../shared/react/log"

const trace: WaterfallData = [
  {
    value: "checkout",
    label: "POST /checkout",
    start: 0,
    duration: 920,
    children: [
      { value: "auth", label: "auth.verify", start: 12, duration: 64 },
      {
        value: "cart",
        label: "cart.load",
        start: 80,
        duration: 310,
        children: [
          {
            value: "cart-db",
            label: "db.query carts",
            start: 96,
            duration: 140,
          },
          {
            value: "prices",
            label: "pricing.quote",
            start: 240,
            duration: 136,
          },
        ],
      },
      {
        value: "payment",
        label: "payments.charge",
        start: 400,
        duration: 470,
        children: [
          { value: "fraud", label: "fraud.score", start: 410, duration: 120 },
          {
            value: "gateway",
            label: "gateway.capture",
            start: 540,
            duration: 310,
          },
        ],
      },
      { value: "email", label: "email.enqueue", start: 880, duration: 30 },
    ],
  },
]

const milliseconds = {
  style: "unit",
  unit: "millisecond",
  unitDisplay: "narrow",
} as const

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={styles.action}
    >
      <Text>{label}</Text>
    </Pressable>
  )
}

function Example() {
  const log = useLog()
  const [spans] = useState(() => createWaterfallController())
  const [expanded, setExpanded] = useState(["checkout"])
  const [value, setValue] = useState<string | null>(null)
  const rows = visibleWaterfallRows(trace, expanded)
  return (
    <View style={styles.stack}>
      <View style={styles.actions}>
        <Action label="Expand All" onPress={() => spans.expandAll()} />
        <Action label="Collapse All" onPress={() => spans.collapseAll()} />
      </View>
      <Waterfall
        aria-label="Checkout trace"
        items={trace}
        controller={spans}
        expanded={expanded}
        onExpandedChange={setExpanded}
        value={value}
        onValueChange={(next) => {
          setValue(next)
          log(`Selected ${next}`)
        }}
        format={milliseconds}
        style={styles.waterfall}
      >
        <WaterfallHeaderRow style={styles.row}>
          <WaterfallColumnHeader style={styles.name}>
            <Text style={styles.heading}>Span</Text>
          </WaterfallColumnHeader>
          <WaterfallColumnHeader style={styles.timeline}>
            <WaterfallAxis maxTicks={4} style={styles.axis}>
              {({ ticks }) =>
                ticks.map((tick) => (
                  <WaterfallTick
                    key={tick.time}
                    time={tick.time}
                    style={tickStyle}
                  />
                ))
              }
            </WaterfallAxis>
          </WaterfallColumnHeader>
        </WaterfallHeaderRow>
        {rows.map(({ item }) => (
          <WaterfallRow key={item.value} value={item.value} style={rowStyle}>
            <WaterfallRowHeader style={nameStyle}>
              {item.children ? (
                <WaterfallIndicator hitSlop={8} style={styles.indicator}>
                  {(state) => <View style={chevronStyle(state)} />}
                </WaterfallIndicator>
              ) : (
                <View style={styles.indicator} />
              )}
              <Text numberOfLines={1} style={styles.label}>
                {item.label}
              </Text>
            </WaterfallRowHeader>
            <WaterfallBar style={styles.timeline}>
              {(state) => <View style={barStyle(state)} />}
            </WaterfallBar>
          </WaterfallRow>
        ))}
      </Waterfall>
    </View>
  )
}

const tickStyle = (state: WaterfallTimeState) => [
  styles.tick,
  { start: `${state.position}%` } as const,
]

const rowStyle = (state: WaterfallRowState) => [
  styles.row,
  state.selected && styles.selected,
]

const nameStyle = (state: WaterfallRowState) => [
  styles.name,
  styles.header,
  { paddingStart: (state.level - 1) * 12 },
]

const chevronStyle = (state: WaterfallRowState) => [
  styles.chevron,
  state.expanded && styles.chevronOpen,
]

const barStyle = (state: WaterfallRowState) => [
  styles.bar,
  { start: `${state.start}%`, width: `${state.size}%` } as const,
]

const styles = StyleSheet.create({
  stack: { gap: 16, alignItems: "flex-start" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  action: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    borderRadius: 8,
  },
  waterfall: { width: 360, maxWidth: "100%" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingHorizontal: 8,
    gap: 8,
    borderBottomWidth: 1,
    borderColor: "#e4e4e7",
  },
  selected: { backgroundColor: "#f4f4f5" },
  name: { width: 150 },
  header: { flexDirection: "row", alignItems: "center", gap: 6 },
  timeline: { flex: 1, alignSelf: "stretch", justifyContent: "center" },
  heading: { fontSize: 13, fontWeight: "500", color: "#71717a" },
  label: { flexShrink: 1 },
  indicator: {
    width: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  chevron: {
    width: 7,
    height: 7,
    borderEndWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: "#71717a",
    transform: [{ rotate: "-45deg" }],
  },
  chevronOpen: { transform: [{ rotate: "45deg" }] },
  axis: { height: 20 },
  tick: {
    position: "absolute",
    top: 2,
    fontSize: 11,
    color: "#71717a",
    borderStartWidth: 1,
    borderColor: "#d4d4d8",
    paddingStart: 2,
  },
  bar: {
    position: "absolute",
    height: 10,
    borderRadius: 2,
    backgroundColor: "#18181b",
  },
})

export { Example }
