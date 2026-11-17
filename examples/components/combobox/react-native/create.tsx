import { useState } from "react"
import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxContent,
  ComboboxCreate,
  type ComboboxCreateState,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  type ComboboxItemState,
  ComboboxLabel,
  ComboboxList,
  type ComboboxPlacementState,
  ComboboxValue,
} from "@ui-sdk/react-native/combobox"
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"

const initialLabels = [
  "Bug",
  "Feature",
  "Documentation",
  "Design",
  "Performance",
  "Security",
  "Testing",
]

function saveLabel(name: string) {
  return new Promise<void>((resolve, reject) =>
    setTimeout(
      () =>
        name.length > 20
          ? reject(new Error("Labels are 20 characters at most."))
          : resolve(),
      800
    )
  )
}

function Example() {
  const [labels, setLabels] = useState(initialLabels)
  const [value, setValue] = useState<string[]>(["Bug"])
  return (
    <Combobox multiple value={value} onValueChange={setValue}>
      <View style={styles.field}>
        <ComboboxLabel style={styles.label}>Labels</ComboboxLabel>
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
          <ComboboxInput
            style={styles.chipInput}
            placeholder="Add or create a label…"
          />
        </ComboboxChips>
      </View>
      <ComboboxContent style={contentStyle}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <ComboboxList>
            {labels.map((label) => (
              <ComboboxItem key={label} value={label} style={itemStyle}>
                <Text style={styles.itemText}>{label}</Text>
                <ComboboxItemIndicator>
                  <View style={styles.check} />
                </ComboboxItemIndicator>
              </ComboboxItem>
            ))}
            <ComboboxCreate
              minLength={2}
              onCreate={async (query) => {
                await saveLabel(query)
                setLabels((list) => [...list, query])
                setValue((list) => [...list, query])
              }}
              style={createStyle}
            >
              {(state) =>
                state.pending ? (
                  <>
                    <ActivityIndicator size="small" />
                    <Text style={styles.itemText}>
                      Creating “{state.query}”…
                    </Text>
                  </>
                ) : (
                  <>
                    <Text aria-hidden style={styles.icon}>
                      +
                    </Text>
                    <View style={styles.grow}>
                      <Text style={styles.itemText}>
                        Create “{state.query}”
                      </Text>
                      {state.error ? (
                        <Text style={styles.hint}>
                          {(state.error as Error).message}
                        </Text>
                      ) : null}
                    </View>
                  </>
                )
              }
            </ComboboxCreate>
          </ComboboxList>
        </ScrollView>
      </ComboboxContent>
    </Combobox>
  )
}

const createStyle = (
  state: ComboboxCreateState,
  { pressed }: { pressed: boolean }
) => [
  styles.item,
  styles.create,
  (state.highlighted || pressed) && styles.highlighted,
  state.pending && styles.disabled,
]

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
  create: { justifyContent: "flex-start" },
  disabled: { opacity: 0.4 },
  field: { width: 260, gap: 6 },
  grow: { flex: 1 },
  highlighted: { backgroundColor: "#f4f4f5" },
  hint: { fontSize: 13, color: "#71717a" },
  icon: { fontSize: 16, width: 20, textAlign: "center" },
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
