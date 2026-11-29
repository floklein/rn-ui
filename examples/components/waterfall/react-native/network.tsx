import {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallCell,
  WaterfallColumnHeader,
  WaterfallHeaderRow,
  WaterfallMark,
  WaterfallRow,
  type WaterfallRowState,
  WaterfallRowHeader,
  type WaterfallTimeState,
  WaterfallTick,
  type WaterfallData,
} from "@ui-sdk/react-native/waterfall"
import { StyleSheet, Text, View } from "react-native"

const requests: WaterfallData = [
  { value: "document", label: "/", start: 0, duration: 182 },
  { value: "styles", label: "app.css", start: 190, duration: 96 },
  { value: "script", label: "app.js", start: 192, duration: 410 },
  { value: "font", label: "inter.woff2", start: 300, duration: 220 },
  { value: "user", label: "api/user", start: 610, duration: 240 },
  { value: "avatar", label: "avatar.png", start: 860, duration: 150 },
]

const sizes: Record<string, string> = {
  document: "14 kB",
  styles: "8 kB",
  script: "212 kB",
  font: "48 kB",
  user: "1 kB",
  avatar: "36 kB",
}

function Example() {
  return (
    <Waterfall
      aria-label="Network requests"
      items={requests}
      getBarLabel={(request, { start, duration }) =>
        `${sizes[request.value]}, starts at ${start}, takes ${duration}`
      }
      style={styles.waterfall}
    >
      <WaterfallHeaderRow style={styles.row}>
        <WaterfallColumnHeader style={styles.name}>
          <Text style={styles.heading}>Name</Text>
        </WaterfallColumnHeader>
        <WaterfallColumnHeader style={styles.size}>
          <Text style={styles.heading}>Size</Text>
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
          <WaterfallMark time={620} style={markStyle} />
        </WaterfallColumnHeader>
      </WaterfallHeaderRow>
      {requests.map((request) => (
        <WaterfallRow
          key={request.value}
          value={request.value}
          style={rowStyle}
        >
          <WaterfallRowHeader style={styles.name}>
            <Text numberOfLines={1}>{request.label}</Text>
          </WaterfallRowHeader>
          <WaterfallCell style={styles.size}>
            <Text style={styles.muted}>{sizes[request.value]}</Text>
          </WaterfallCell>
          <WaterfallBar style={styles.timeline}>
            {(state) => <View style={barStyle(state)} />}
          </WaterfallBar>
        </WaterfallRow>
      ))}
    </Waterfall>
  )
}

const tickStyle = (state: WaterfallTimeState) => [
  styles.tick,
  { start: `${state.position}%` } as const,
]

const markStyle = (state: WaterfallTimeState) => [
  styles.mark,
  { start: `${state.position}%` } as const,
]

const rowStyle = (state: WaterfallRowState) => [
  styles.row,
  state.selected && styles.selected,
]

const barStyle = (state: WaterfallRowState) => [
  styles.bar,
  { start: `${state.start}%`, width: `${state.size}%` } as const,
]

const styles = StyleSheet.create({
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
  name: { width: 96 },
  size: { width: 52 },
  timeline: { flex: 1, alignSelf: "stretch", justifyContent: "center" },
  heading: { fontSize: 13, fontWeight: "500", color: "#71717a" },
  muted: { fontSize: 13, color: "#71717a" },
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
  mark: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "#2563eb",
  },
  bar: {
    position: "absolute",
    height: 10,
    borderRadius: 2,
    backgroundColor: "#18181b",
  },
})

export { Example }
