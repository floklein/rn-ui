import {
  visibleWaterfallRows,
  Waterfall,
  WaterfallBar,
  WaterfallIndicator,
  WaterfallRow,
  type WaterfallRowState,
  WaterfallRowHeader,
  type WaterfallData,
} from "@ui-sdk/react-native/waterfall"
import { useMemo, useRef, useState } from "react"
import { FlatList, StyleSheet, Text, View } from "react-native"

const trace: WaterfallData = Array.from({ length: 2000 }, (_, job) => ({
  value: `job-${job + 1}`,
  label: `job ${job + 1}`,
  start: job * 4,
  duration: 60,
  children: Array.from({ length: 4 }, (_, step) => ({
    value: `job-${job + 1}/step-${step + 1}`,
    label: `step ${step + 1}`,
    start: job * 4 + step * 15,
    duration: 15,
  })),
}))

const range: [number, number] = [0, 400]
const height = 44

function Example() {
  const list = useRef<FlatList>(null)
  const [expanded, setExpanded] = useState(["job-1"])
  const rows = useMemo(() => visibleWaterfallRows(trace, expanded), [expanded])
  return (
    <Waterfall
      aria-label="Build trace"
      items={trace}
      range={range}
      expanded={expanded}
      onExpandedChange={setExpanded}
      onHighlight={(_value, { index }) =>
        list.current?.scrollToIndex({ index, viewPosition: 0.5 })
      }
      style={styles.waterfall}
    >
      <FlatList
        ref={list}
        data={rows}
        keyExtractor={(row) => row.item.value}
        getItemLayout={(_data, index) => ({
          length: height,
          offset: height * index,
          index,
        })}
        renderItem={({ item: { item } }) => (
          <WaterfallRow value={item.value} style={rowStyle}>
            <WaterfallRowHeader style={nameStyle}>
              {item.children ? (
                <WaterfallIndicator hitSlop={8} style={styles.indicator}>
                  {(state) => <View style={chevronStyle(state)} />}
                </WaterfallIndicator>
              ) : (
                <View style={styles.indicator} />
              )}
              <Text numberOfLines={1}>{item.label}</Text>
            </WaterfallRowHeader>
            <WaterfallBar style={styles.timeline}>
              {(state) => <View style={barStyle(state)} />}
            </WaterfallBar>
          </WaterfallRow>
        )}
      />
    </Waterfall>
  )
}

const rowStyle = (state: WaterfallRowState) => [
  styles.row,
  state.selected && styles.selected,
]

const nameStyle = (state: WaterfallRowState) => [
  styles.name,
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
  waterfall: { width: 360, maxWidth: "100%", height: 288 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    height,
    paddingHorizontal: 8,
    gap: 8,
    borderBottomWidth: 1,
    borderColor: "#e4e4e7",
  },
  selected: { backgroundColor: "#f4f4f5" },
  name: { width: 120, flexDirection: "row", alignItems: "center", gap: 6 },
  timeline: {
    flex: 1,
    alignSelf: "stretch",
    justifyContent: "center",
    overflow: "hidden",
  },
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
  bar: {
    position: "absolute",
    height: 10,
    borderRadius: 2,
    backgroundColor: "#18181b",
  },
})

export { Example }
