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
  createComboboxController,
} from "@ui-sdk/react-native/combobox"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"

const countries = [
  { value: "fr", label: "France" },
  { value: "de", label: "Germany" },
  { value: "jp", label: "Japan" },
  { value: "ch", label: "Switzerland" },
]

const countryLabel = (value: string) =>
  countries.find((country) => country.value === value)?.label ?? value

const country = createComboboxController<string>()

function Example() {
  const log = useLog()
  return (
    <View style={styles.stack}>
      <View style={styles.controls}>
        <Pressable
          style={styles.button}
          onPress={async () => {
            const { reason } = await country.open()
            log(`Closed by ${reason}, with ${country.getValue() ?? "nothing"}`)
          }}
        >
          <Text>Open and Wait</Text>
        </Pressable>
        <Pressable
          style={styles.button}
          onPress={() => {
            country.focus()
            country.setQuery("sw")
            country.open()
          }}
        >
          <Text>Search “sw”</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={() => country.setValue("de")}>
          <Text>Choose Germany</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={() => country.clear()}>
          <Text>Clear</Text>
        </Pressable>
      </View>
      <Combobox controller={country} itemToLabel={countryLabel}>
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
              {countries.map((item) => (
                <ComboboxItem
                  key={item.value}
                  value={item.value}
                  label={item.label}
                  style={itemStyle}
                >
                  <Text style={styles.itemText}>{item.label}</Text>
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
