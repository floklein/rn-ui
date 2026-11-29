import { useState } from "react"
import { useLog } from "../../../shared/react/log"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  type ComboboxItemState,
  ComboboxLabel,
  ComboboxList,
  type ComboboxPlacementState,
} from "@ui-sdk/react-native/combobox"
import { ScrollView, StyleSheet, Text, View } from "react-native"

const titles = [
  "Designer",
  "Engineer",
  "Engineering manager",
  "Product manager",
  "Researcher",
]

function Example() {
  const log = useLog()
  const [value, setValue] = useState<string | null>(null)
  return (
    <Combobox
      allowCustomValue
      value={value}
      onValueChange={(next, details) => {
        setValue(next)
        log(`${next ? `“${next}”` : "No title"} (${details.reason})`)
      }}
    >
      <View style={styles.field}>
        <ComboboxLabel style={styles.label}>Job title</ComboboxLabel>
        <ComboboxInput style={styles.input} placeholder="Type any title…" />
      </View>
      <ComboboxContent style={contentStyle}>
        <ComboboxEmpty>
          {(state) =>
            state.empty ? (
              <Text style={styles.empty}>
                Press return to use “{state.query}”.
              </Text>
            ) : null
          }
        </ComboboxEmpty>
        <ScrollView keyboardShouldPersistTaps="handled">
          <ComboboxList>
            {titles.map((title) => (
              <ComboboxItem key={title} value={title} style={itemStyle}>
                <Text style={styles.itemText}>{title}</Text>
                <ComboboxItemIndicator>
                  <View style={styles.check} />
                </ComboboxItemIndicator>
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ScrollView>
      </ComboboxContent>
    </Combobox>
  )
}

const itemStyle = (
  state: ComboboxItemState,
  { pressed }: { pressed: boolean }
) => [
  styles.item,
  (state.highlighted || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const contentStyle = (state: ComboboxPlacementState) => [
  styles.content,
  { maxHeight: Math.min(280, state.availableHeight ?? 280) },
]

const styles = StyleSheet.create({
  check: {
    width: 6,
    height: 11,
    marginTop: -2,
    marginRight: 4,
    borderColor: "#18181b",
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: "45deg" }],
  },
  content: {
    width: 260,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  disabled: { opacity: 0.4 },
  empty: { padding: 10, fontSize: 14, color: "#71717a" },
  field: { width: 260, gap: 6 },
  highlighted: { backgroundColor: "#f4f4f5" },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
    backgroundColor: "#ffffff",
    fontSize: 16,
    color: "#18181b",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
  },
  itemText: { fontSize: 16 },
  label: { fontSize: 14, fontWeight: "500" },
})

export { Example }
