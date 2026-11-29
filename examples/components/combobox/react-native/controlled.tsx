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
  ComboboxTrigger,
} from "@ui-sdk/react-native/combobox"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"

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
  const [value, setValue] = useState<string | null>("fr")
  const [query, setQuery] = useState("France")
  const [open, setOpen] = useState(false)
  const log = useLog()
  return (
    <View style={styles.stack}>
      <View style={styles.controls}>
        <Pressable style={styles.button} onPress={() => setValue("jp")}>
          <Text>Choose Japan</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={() => setOpen(true)}>
          <Text>Open</Text>
        </Pressable>
      </View>
      <Combobox
        value={value}
        onValueChange={(next, details) => {
          setValue(next)
          log(`value: ${next} (${details.reason})`)
        }}
        query={query}
        onQueryChange={(next, details) => {
          setQuery(next)
          log(`query: “${next}” (${details.reason})`)
        }}
        open={open}
        onOpenChange={(next, details) => {
          setOpen(next)
          log(`open: ${next} (${details.reason})`)
        }}
        itemToLabel={countryLabel}
      >
        <View style={styles.field}>
          <ComboboxLabel style={styles.label}>Country</ComboboxLabel>
          <View style={styles.row}>
            <ComboboxInput
              style={styles.input}
              placeholder="Search countries…"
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
  button: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: "#d4d4d8",
  },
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
