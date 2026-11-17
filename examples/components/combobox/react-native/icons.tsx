import { useState } from "react"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIcon,
  ComboboxItemIndicator,
  type ComboboxItemState,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
  type ComboboxPlacementState,
  ComboboxTrigger,
  ComboboxValueIcon,
} from "@ui-sdk/react-native/combobox"
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type HostInstance,
} from "react-native"

function Example() {
  const [field, setField] = useState<HostInstance | null>(null)
  return (
    <Combobox>
      <View style={styles.field}>
        <ComboboxLabel style={styles.label}>Status</ComboboxLabel>
        <View ref={setField} collapsable={false} style={styles.row}>
          <ComboboxValueIcon />
          <ComboboxInput style={styles.input} placeholder="Select a status" />
          <ComboboxTrigger aria-label="Show statuses" style={styles.trigger}>
            <Text aria-hidden style={styles.chevron}>
              ▾
            </Text>
          </ComboboxTrigger>
        </View>
      </View>
      <ComboboxContent anchor={field} style={contentStyle}>
        <ComboboxEmpty>
          <Text style={styles.empty}>No statuses found.</Text>
        </ComboboxEmpty>
        <ScrollView keyboardShouldPersistTaps="handled">
          <ComboboxList>
            <ComboboxItem value="backlog" label="Backlog" style={itemStyle}>
              <View style={styles.row}>
                <ComboboxItemIcon>
                  <Text style={styles.icon}>○</Text>
                </ComboboxItemIcon>
                <ComboboxItemText style={styles.itemText} />
              </View>
              <ComboboxItemIndicator>
                <View style={styles.check} />
              </ComboboxItemIndicator>
            </ComboboxItem>
            <ComboboxItem
              value="in-progress"
              label="In progress"
              style={itemStyle}
            >
              <View style={styles.row}>
                <ComboboxItemIcon mirror>
                  <Text style={styles.icon}>→</Text>
                </ComboboxItemIcon>
                <ComboboxItemText style={styles.itemText} />
              </View>
              <ComboboxItemIndicator>
                <View style={styles.check} />
              </ComboboxItemIndicator>
            </ComboboxItem>
            <ComboboxItem value="done" label="Done" style={itemStyle}>
              <View style={styles.row}>
                <ComboboxItemIcon>
                  <Text style={styles.icon}>✓</Text>
                </ComboboxItemIcon>
                <ComboboxItemText style={styles.itemText} />
              </View>
              <ComboboxItemIndicator>
                <View style={styles.check} />
              </ComboboxItemIndicator>
            </ComboboxItem>
            <ComboboxItem value="canceled" label="Canceled" style={itemStyle}>
              <View style={styles.row}>
                <ComboboxItemIcon>
                  <Text style={styles.icon}>✕</Text>
                </ComboboxItemIcon>
                <ComboboxItemText style={styles.itemText} />
              </View>
              <ComboboxItemIndicator>
                <View style={styles.check} />
              </ComboboxItemIndicator>
            </ComboboxItem>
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
  icon: { fontSize: 16, width: 20, textAlign: "center" },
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
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  trigger: {
    alignItems: "center",
    justifyContent: "center",
    width: 40,
    height: 40,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
  },
})

export { Example }
