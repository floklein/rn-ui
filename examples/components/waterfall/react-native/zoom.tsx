import {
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

const trace: WaterfallData = [
  {
    value: "render",
    label: "render /dashboard",
    start: 0,
    duration: 1200,
    children: [
      { value: "session", label: "session", start: 20, duration: 80 },
      { value: "metrics", label: "metrics", start: 110, duration: 640 },
      { value: "alerts", label: "alerts", start: 110, duration: 260 },
      { value: "html", label: "stream html", start: 760, duration: 420 },
    ],
  },
]

const spans = [trace[0], ...trace[0].children!]
const full: [number, number] = [0, 1200]

function zoomed([start, end]: [number, number], factor: number) {
  const center = (start + end) / 2
  const half = Math.min(((end - start) * factor) / 2, full[1] / 2)
  const from = Math.min(Math.max(full[0], center - half), full[1] - half * 2)
  return [from, from + half * 2] as [number, number]
}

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
  const [range, setRange] = useState(full)
  return (
    <View style={styles.stack}>
      <View style={styles.actions}>
        <Action label="Zoom In" onPress={() => setRange(zoomed(range, 0.5))} />
        <Action label="Zoom Out" onPress={() => setRange(zoomed(range, 2))} />
        <Action label="Reset" onPress={() => setRange(full)} />
      </View>
      <Waterfall
        aria-label="Dashboard render"
        items={trace}
        range={range}
        defaultExpanded={["render"]}
        defaultValue="metrics"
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
                  >
                    {tick.label}
                  </WaterfallTick>
                ))
              }
            </WaterfallAxis>
          </WaterfallColumnHeader>
        </WaterfallHeaderRow>
        {spans.map((span) => (
          <WaterfallRow key={span.value} value={span.value} style={rowStyle}>
            <WaterfallRowHeader style={nameStyle}>
              {span.children ? (
                <WaterfallIndicator hitSlop={8} style={styles.indicator}>
                  {(state) => <View style={chevronStyle(state)} />}
                </WaterfallIndicator>
              ) : (
                <View style={styles.indicator} />
              )}
              <Text numberOfLines={1} style={styles.label}>
                {span.label}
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
  name: { width: 140 },
  header: { flexDirection: "row", alignItems: "center", gap: 6 },
  timeline: {
    flex: 1,
    alignSelf: "stretch",
    justifyContent: "center",
    overflow: "hidden",
  },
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
