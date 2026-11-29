import { useState } from "react"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  type ComboboxItemState,
  ComboboxList,
  type ComboboxPlacementState,
  ComboboxTrigger,
  ComboboxValue,
} from "@ui-sdk/react-native/combobox"
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type HostInstance,
} from "react-native"

const countries = [
  { value: "ar", label: "Argentina" },
  { value: "au", label: "Australia" },
  { value: "at", label: "Austria" },
  { value: "be", label: "Belgium" },
  { value: "br", label: "Brazil" },
  { value: "ca", label: "Canada" },
  { value: "cl", label: "Chile" },
  { value: "dk", label: "Denmark" },
  { value: "fi", label: "Finland" },
  { value: "fr", label: "France" },
  { value: "de", label: "Germany" },
  { value: "gr", label: "Greece" },
  { value: "jp", label: "Japan" },
  { value: "nl", label: "Netherlands" },
  { value: "es", label: "Spain" },
  { value: "se", label: "Sweden" },
  { value: "ch", label: "Switzerland" },
]

const countryLabel = (value: string) =>
  countries.find((country) => country.value === value)?.label ?? value

function Example() {
  const [button, setButton] = useState<HostInstance | null>(null)
  const [query, setQuery] = useState("")
  return (
    <Combobox
      defaultValue="jp"
      itemToLabel={countryLabel}
      query={query}
      onQueryChange={setQuery}
      onOpenChange={(open) => open && setQuery("")}
    >
      <ComboboxTrigger
        ref={setButton}
        aria-label="Country"
        style={styles.select}
      >
        <Text style={styles.itemText}>
          <ComboboxValue>
            {(state) => state.label || "Select a country"}
          </ComboboxValue>
        </Text>
        <Text aria-hidden style={styles.chevron}>
          ▾
        </Text>
      </ComboboxTrigger>
      <ComboboxContent anchor={button} style={contentStyle}>
        <View style={styles.search}>
          <Text aria-hidden style={styles.chevron}>
            ⌕
          </Text>
          <ComboboxInput
            autoFocus
            aria-label="Search countries"
            placeholder="Search…"
            style={styles.searchInput}
          />
        </View>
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
  search: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
    backgroundColor: "#ffffff",
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 16, color: "#18181b" },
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
})

export { Example }
