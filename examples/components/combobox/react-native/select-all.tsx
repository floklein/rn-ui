import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  type ComboboxItemState,
  ComboboxLabel,
  ComboboxList,
  type ComboboxPlacementState,
  ComboboxSelectAll,
  type ComboboxSelectAllState,
  ComboboxValue,
} from "@ui-sdk/react-native/combobox"
import { ScrollView, StyleSheet, Text, View } from "react-native"

const timezones = [
  {
    label: "Americas",
    items: [
      { value: "America/New_York", label: "New York" },
      { value: "America/Chicago", label: "Chicago" },
      { value: "America/Denver", label: "Denver" },
      { value: "America/Los_Angeles", label: "Los Angeles" },
      { value: "America/Sao_Paulo", label: "São Paulo" },
    ],
  },
  {
    label: "Europe",
    items: [
      { value: "Europe/London", label: "London" },
      { value: "Europe/Paris", label: "Paris" },
      { value: "Europe/Berlin", label: "Berlin" },
      { value: "Europe/Madrid", label: "Madrid" },
    ],
  },
  {
    label: "Asia & Pacific",
    items: [
      { value: "Asia/Tokyo", label: "Tokyo" },
      { value: "Asia/Singapore", label: "Singapore" },
      { value: "Asia/Kolkata", label: "Kolkata" },
      { value: "Australia/Sydney", label: "Sydney" },
    ],
  },
]

function Example() {
  return (
    <Combobox multiple defaultValue={["Europe/Paris"]}>
      <View style={styles.field}>
        <ComboboxLabel style={styles.label}>Timezones</ComboboxLabel>
        <ComboboxChips style={styles.chips}>
          <ComboboxValue>
            {(state) =>
              (state.value as string[]).map((value, index) => (
                <ComboboxChip key={value} value={value} style={styles.chip}>
                  <Text style={styles.chipText}>{state.labels[index]}</Text>
                  <ComboboxChipRemove
                    aria-label={`Remove ${state.labels[index]}`}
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
          <ComboboxInput
            style={styles.chipInput}
            placeholder="Add timezones…"
          />
        </ComboboxChips>
      </View>
      <ComboboxContent style={contentStyle}>
        <ComboboxEmpty>
          <Text style={styles.empty}>No timezones found.</Text>
        </ComboboxEmpty>
        <ScrollView keyboardShouldPersistTaps="handled">
          <ComboboxList>
            <ComboboxSelectAll style={selectAllStyle}>
              {(state) => (
                <>
                  <Text style={styles.itemText}>Select all</Text>
                  {state.checked && <View style={styles.check} />}
                  {state.indeterminate && <View style={styles.dash} />}
                </>
              )}
            </ComboboxSelectAll>
            {timezones.map((group) => (
              <ComboboxGroup key={group.label}>
                <ComboboxGroupLabel style={styles.groupLabel}>
                  {group.label}
                </ComboboxGroupLabel>
                <ComboboxSelectAll style={selectAllStyle}>
                  {(state) => (
                    <Text style={styles.itemText}>
                      {state.checked
                        ? `Clear ${group.label}`
                        : `Select all in ${group.label}`}
                    </Text>
                  )}
                </ComboboxSelectAll>
                {group.items.map((zone) => (
                  <ComboboxItem
                    key={zone.value}
                    value={zone.value}
                    label={zone.label}
                    style={itemStyle}
                  >
                    <Text style={styles.itemText}>{zone.label}</Text>
                    <ComboboxItemIndicator>
                      <View style={styles.check} />
                    </ComboboxItemIndicator>
                  </ComboboxItem>
                ))}
              </ComboboxGroup>
            ))}
          </ComboboxList>
        </ScrollView>
      </ComboboxContent>
    </Combobox>
  )
}

const selectAllStyle = (
  state: ComboboxSelectAllState,
  { pressed }: { pressed: boolean }
) => [styles.item, (state.highlighted || pressed) && styles.highlighted]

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
  dash: { width: 10, height: 2, marginRight: 2, backgroundColor: "#18181b" },
  disabled: { opacity: 0.4 },
  empty: { padding: 10, fontSize: 14, color: "#71717a" },
  field: { width: 260, gap: 6 },
  groupLabel: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    fontWeight: "600",
    color: "#71717a",
  },
  highlighted: { backgroundColor: "#f4f4f5" },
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
