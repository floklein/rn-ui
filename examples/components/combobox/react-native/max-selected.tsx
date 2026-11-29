import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  type ComboboxItemState,
  ComboboxLabel,
  ComboboxList,
  type ComboboxPlacementState,
  ComboboxValue,
} from "@ui-sdk/react-native/combobox"
import { ScrollView, StyleSheet, Text, View } from "react-native"

const labels = [
  "Bug",
  "Feature",
  "Documentation",
  "Design",
  "Performance",
  "Security",
  "Testing",
]

function Example() {
  return (
    <Combobox multiple maxSelected={3} defaultValue={["Bug", "Design"]}>
      <View style={styles.field}>
        <ComboboxLabel style={styles.label}>Labels (up to 3)</ComboboxLabel>
        <ComboboxChips style={styles.chips}>
          <ComboboxValue>
            {(state) =>
              (state.value as string[]).map((label) => (
                <ComboboxChip key={label} value={label} style={styles.chip}>
                  <Text style={styles.chipText}>{label}</Text>
                  <ComboboxChipRemove
                    aria-label={`Remove ${label}`}
                    style={styles.chipRemove}
                  >
                    <Text aria-hidden style={styles.chevron}>
                      ×
                    </Text>
                  </ComboboxChipRemove>
                </ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxInput style={styles.chipInput} placeholder="Add labels…" />
        </ComboboxChips>
      </View>
      <ComboboxContent style={contentStyle}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <ComboboxList>
            {labels.map((label) => (
              <ComboboxItem key={label} value={label} style={itemStyle}>
                {(state) => (
                  <>
                    <Text style={styles.itemText}>{label}</Text>
                    {state.maxReached && (
                      <Text style={styles.hint}>Limit reached</Text>
                    )}
                    <ComboboxItemIndicator>
                      <View style={styles.check} />
                    </ComboboxItemIndicator>
                  </>
                )}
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
  chevron: { fontSize: 12, color: "#71717a" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 8,
    paddingRight: 4,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "#f4f4f5",
  },
  chipInput: {
    flexGrow: 1,
    minWidth: 80,
    paddingVertical: 4,
    fontSize: 16,
    color: "#18181b",
  },
  chipRemove: { paddingHorizontal: 4 },
  chipText: { fontSize: 14 },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    padding: 6,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
    backgroundColor: "#ffffff",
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
  field: { width: 260, gap: 6 },
  highlighted: { backgroundColor: "#f4f4f5" },
  hint: { fontSize: 13, color: "#71717a" },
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
