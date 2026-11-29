import { useState } from "react"
import { useLog } from "../../../shared/react/log"
import {
  Combobox,
  ComboboxClear,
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

const frameworks = [
  { value: "next", label: "Next.js" },
  { value: "sveltekit", label: "SvelteKit" },
  { value: "nuxt", label: "Nuxt" },
  { value: "remix", label: "Remix" },
  { value: "astro", label: "Astro" },
  { value: "solidstart", label: "SolidStart" },
  { value: "qwik", label: "Qwik City" },
]

const frameworkLabel = (value: string) =>
  frameworks.find((framework) => framework.value === value)?.label ?? value

function Example() {
  const log = useLog()
  const [value, setValue] = useState<string | null>("sveltekit")
  return (
    <Combobox
      value={value}
      onValueChange={(next, details) => {
        setValue(next)
        log(`${next ? frameworkLabel(next) : "Cleared"} (${details.reason})`)
      }}
      itemToLabel={frameworkLabel}
    >
      <View style={styles.field}>
        <ComboboxLabel style={styles.label}>Framework</ComboboxLabel>
        <View style={styles.row}>
          <ComboboxInput
            style={styles.input}
            placeholder="Select a framework"
          />
          <ComboboxClear aria-label="Clear framework" style={styles.trigger}>
            <Text aria-hidden style={styles.chevron}>
              ×
            </Text>
          </ComboboxClear>
          <ComboboxTrigger aria-label="Show frameworks" style={styles.trigger}>
            <Text aria-hidden style={styles.chevron}>
              ▾
            </Text>
          </ComboboxTrigger>
        </View>
      </View>
      <ComboboxContent style={contentStyle}>
        <ComboboxEmpty>
          <Text style={styles.empty}>No frameworks found.</Text>
        </ComboboxEmpty>
        <ScrollView keyboardShouldPersistTaps="handled">
          <ComboboxList>
            {frameworks.map((framework) => (
              <ComboboxItem
                key={framework.value}
                value={framework.value}
                label={framework.label}
                style={itemStyle}
              >
                <Text style={styles.itemText}>{framework.label}</Text>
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
})

export { Example }
