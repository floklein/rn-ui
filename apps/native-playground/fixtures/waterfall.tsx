import {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallColumnHeader,
  WaterfallHeaderRow,
  WaterfallIndicator,
  WaterfallRow,
  WaterfallRowHeader,
  type WaterfallData,
} from "@ui-sdk/react-native/waterfall"
import { useState } from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"

const spans: WaterfallData = [
  {
    value: "document",
    label: "GET /",
    start: 0,
    duration: 1000,
    children: [
      { value: "styles", label: "GET /app.css", start: 120, duration: 340 },
      { value: "script", label: "GET /app.js", start: 120, duration: 480 },
    ],
  },
  ...Array.from({ length: 12 }, (_, index) => ({
    value: `asset-${index + 1}`,
    label: `GET /asset-${index + 1}.png`,
    start: 200 + index * 100,
    duration: 300,
  })),
]

const all = spans.flatMap((span) => [span, ...(span.children ?? [])])

function Fixture() {
  const [scrolled, setScrolled] = useState(0)
  const [value, setValue] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string[]>([])
  return (
    <View style={styles.fixture}>
      <Text testID="waterfall-readout">
        {`Scrolled ${Math.round(scrolled)}, selected ${value ?? "none"}, expanded ${expanded.join(" ") || "none"}`}
      </Text>
      <ScrollView
        testID="waterfall-scroll"
        style={styles.scroll}
        onScroll={(event) => setScrolled(event.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
      >
        <Waterfall
          aria-label="Requests"
          testID="waterfall"
          items={spans}
          locale="en-US"
          value={value}
          onValueChange={setValue}
          expanded={expanded}
          onExpandedChange={setExpanded}
        >
          <WaterfallHeaderRow style={styles.row}>
            <WaterfallColumnHeader style={styles.name}>
              <Text>Name</Text>
            </WaterfallColumnHeader>
            <WaterfallColumnHeader style={styles.timeline}>
              <WaterfallAxis maxTicks={3} style={styles.axis} />
            </WaterfallColumnHeader>
          </WaterfallHeaderRow>
          {all.map((span) => (
            <WaterfallRow
              key={span.value}
              value={span.value}
              testID={span.value}
              style={(state) => [styles.row, state.selected && styles.selected]}
            >
              <WaterfallRowHeader style={styles.name}>
                {"children" in span && span.children && (
                  <WaterfallIndicator style={styles.indicator}>
                    {(state) => <Text>{state.expanded ? "−" : "+"}</Text>}
                  </WaterfallIndicator>
                )}
                <Text>{span.label}</Text>
              </WaterfallRowHeader>
              <WaterfallBar style={styles.timeline}>
                {(state) => (
                  <View
                    style={[
                      styles.bar,
                      { start: `${state.start}%`, width: `${state.size}%` },
                    ]}
                  />
                )}
              </WaterfallBar>
            </WaterfallRow>
          ))}
        </Waterfall>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  fixture: { alignSelf: "stretch", paddingHorizontal: 16, gap: 8 },
  scroll: { height: 320, borderWidth: 1, borderColor: "#d4d4d8" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    paddingHorizontal: 8,
    gap: 8,
  },
  selected: { backgroundColor: "#e4e4e7" },
  name: { width: 170, flexDirection: "row", alignItems: "center", gap: 6 },
  indicator: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  timeline: { flex: 1, alignSelf: "stretch", justifyContent: "center" },
  axis: { height: 20 },
  bar: {
    position: "absolute",
    height: 10,
    borderRadius: 2,
    backgroundColor: "#18181b",
  },
})

export { Fixture }
