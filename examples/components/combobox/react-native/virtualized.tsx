import { useRef } from "react"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  type ComboboxItemState,
  ComboboxLabel,
  ComboboxList,
  type ComboboxPlacementState,
  ComboboxTrigger,
} from "@ui-sdk/react-native/combobox"
import { FlatList, StyleSheet, Text, View } from "react-native"

const manyItems = Array.from({ length: 10_000 }, (_, index) => ({
  value: `item-${index + 1}`,
  label: `Item ${index + 1}`,
}))

const row = 44

function Example() {
  const list = useRef<FlatList<(typeof manyItems)[number]>>(null)
  return (
    <Combobox
      items={manyItems}
      onHighlight={(value, { index }) => {
        if (index >= 0) {
          list.current?.scrollToIndex({ index, viewPosition: 0.5 })
        }
      }}
    >
      <View style={styles.field}>
        <ComboboxLabel style={styles.label}>Item</ComboboxLabel>
        <View style={styles.row}>
          <ComboboxInput
            style={styles.input}
            placeholder="Search 10,000 items…"
          />
          <ComboboxTrigger aria-label="Show items" style={styles.trigger}>
            <Text aria-hidden style={styles.chevron}>
              ▾
            </Text>
          </ComboboxTrigger>
        </View>
      </View>
      <ComboboxContent style={styles.content}>
        <ComboboxEmpty>
          <Text style={styles.empty}>No items found.</Text>
        </ComboboxEmpty>
        <ComboboxList>
          {(state) => (
            <FlatList
              ref={list}
              style={styles.virtual}
              keyboardShouldPersistTaps="handled"
              data={state.items as typeof manyItems}
              keyExtractor={(item) => item.value}
              getItemLayout={(_, index) => ({
                length: row,
                offset: row * index,
                index,
              })}
              renderItem={({ item, index }) => (
                <ComboboxItem
                  value={item.value}
                  label={item.label}
                  index={index}
                  style={(state, interaction) => [
                    itemStyle(state, interaction),
                    { height: row },
                  ]}
                >
                  <Text style={styles.itemText}>{item.label}</Text>
                </ComboboxItem>
              )}
            />
          )}
        </ComboboxList>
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
  virtual: { height: 264 },
})

export { Example }
