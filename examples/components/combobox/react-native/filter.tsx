import { useState } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  type SelectItemState,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react-native/select"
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
  ComboboxTrigger,
} from "@ui-sdk/react-native/combobox"
import { ScrollView, StyleSheet, Text, View } from "react-native"

const countries = [
  { value: "fr", label: "France" },
  { value: "de", label: "Germany", keywords: ["deutschland"] },
  { value: "jp", label: "Japan", keywords: ["nippon", "日本"] },
  {
    value: "ch",
    label: "Switzerland",
    keywords: ["schweiz", "suisse", "svizzera"],
  },
]

function fuzzy(item: { label: string }, query: string) {
  let at = 0
  for (const char of item.label.toLowerCase()) {
    if (char === query[at]?.toLowerCase()) {
      at++
    }
  }
  return at === query.length
}

const filters = {
  contains: "contains",
  startsWith: "startsWith",
  fuzzy,
} as const
const modes = [
  { value: "contains", label: "Contains" },
  { value: "startsWith", label: "Starts with" },
  { value: "fuzzy", label: "Fuzzy" },
]
type Mode = keyof typeof filters

function Example() {
  const [mode, setMode] = useState<Mode>("contains")
  return (
    <View style={styles.stack}>
      <View style={styles.controls}>
        <Select
          items={modes}
          value={mode}
          onValueChange={(next) => next && setMode(next as Mode)}
        >
          <SelectLabel style={styles.label}>Filter</SelectLabel>
          <SelectTrigger style={styles.select}>
            <SelectValue style={styles.itemText} />
            <Text aria-hidden style={styles.chevron}>
              ▾
            </Text>
          </SelectTrigger>
          <SelectContent style={styles.content}>
            {modes.map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                style={selectItemStyle}
              >
                <Text style={styles.itemText}>{option.label}</Text>
                <SelectItemIndicator>
                  <View style={styles.check} />
                </SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </View>
      <Combobox filter={filters[mode]}>
        <View style={styles.field}>
          <ComboboxLabel style={styles.label}>Country</ComboboxLabel>
          <View style={styles.row}>
            <ComboboxInput
              style={styles.input}
              placeholder="Try “an”, “swd” or “deutschland”"
            />
            <ComboboxTrigger aria-label="Show countries" style={styles.trigger}>
              <Text aria-hidden style={styles.chevron}>
                ▾
              </Text>
            </ComboboxTrigger>
          </View>
        </View>
        <ComboboxContent style={contentStyle}>
          <ComboboxEmpty>
            <Text style={styles.empty}>No countries found.</Text>
          </ComboboxEmpty>
          <ScrollView keyboardShouldPersistTaps="handled">
            <ComboboxList>
              {countries.map((country) => (
                <ComboboxItem
                  key={country.value}
                  value={country.value}
                  label={country.label}
                  keywords={country.keywords}
                  style={itemStyle}
                >
                  <Text style={styles.itemText}>{country.label}</Text>
                  <ComboboxItemIndicator>
                    <View style={styles.check} />
                  </ComboboxItemIndicator>
                </ComboboxItem>
              ))}
            </ComboboxList>
          </ScrollView>
        </ComboboxContent>
      </Combobox>
    </View>
  )
}

const selectItemStyle = (
  state: SelectItemState,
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
  content: {
    width: 260,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  controls: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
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
  select: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    minWidth: 140,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
    backgroundColor: "#ffffff",
  },
  stack: { gap: 12 },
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
