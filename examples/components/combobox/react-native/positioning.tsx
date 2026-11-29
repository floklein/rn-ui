import { Checkbox, CheckboxIndicator } from "@ui-sdk/react-native/checkbox"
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
  ComboboxArrow,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  type ComboboxItemState,
  ComboboxList,
  type ComboboxPlacementState,
} from "@ui-sdk/react-native/combobox"
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type HostInstance,
} from "react-native"

const frameworks = [
  { value: "next", label: "Next.js" },
  { value: "sveltekit", label: "SvelteKit" },
  { value: "nuxt", label: "Nuxt" },
  { value: "remix", label: "Remix" },
  { value: "astro", label: "Astro" },
  { value: "solidstart", label: "SolidStart" },
  { value: "qwik", label: "Qwik City" },
]

const sides = [
  { value: "top", label: "Top" },
  { value: "right", label: "Right" },
  { value: "bottom", label: "Bottom" },
  { value: "left", label: "Left" },
]
const aligns = [
  { value: "start", label: "Start" },
  { value: "center", label: "Center" },
  { value: "end", label: "End" },
]
type Side = "top" | "right" | "bottom" | "left"
type Align = "start" | "center" | "end"

function Example() {
  const [side, setSide] = useState<Side>("bottom")
  const [align, setAlign] = useState<Align>("start")
  const [box, setBox] = useState<HostInstance | null>(null)
  const [anchored, setAnchored] = useState(false)
  return (
    <View style={styles.stack}>
      <View style={styles.controls}>
        <Select
          items={sides}
          value={side}
          onValueChange={(next) => next && setSide(next as Side)}
        >
          <SelectLabel style={styles.label}>Side</SelectLabel>
          <SelectTrigger style={styles.select}>
            <SelectValue style={styles.itemText} />
            <Text aria-hidden style={styles.chevron}>
              ▾
            </Text>
          </SelectTrigger>
          <SelectContent style={styles.content}>
            {sides.map((option) => (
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
        <Select
          items={aligns}
          value={align}
          onValueChange={(next) => next && setAlign(next as Align)}
        >
          <SelectLabel style={styles.label}>Align</SelectLabel>
          <SelectTrigger style={styles.select}>
            <SelectValue style={styles.itemText} />
            <Text aria-hidden style={styles.chevron}>
              ▾
            </Text>
          </SelectTrigger>
          <SelectContent style={styles.content}>
            {aligns.map((option) => (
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
        <Checkbox
          checked={anchored}
          onCheckedChange={(next) => setAnchored(next === true)}
          style={styles.row}
        >
          <View style={styles.box}>
            <CheckboxIndicator>
              <View style={styles.check} />
            </CheckboxIndicator>
          </View>
          <Text>Anchor to the box</Text>
        </Checkbox>
      </View>
      <View ref={setBox} collapsable={false} style={styles.card}>
        <Combobox>
          <ComboboxInput
            aria-label="Framework"
            placeholder="Framework"
            style={styles.input}
          />
          <ComboboxContent
            side={side}
            align={align}
            sideOffset={10}
            alignOffset={0}
            collisionPadding={16}
            anchor={anchored ? box : null}
            style={contentStyle}
          >
            <ComboboxArrow style={styles.arrow} />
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
      </View>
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
  arrow: {
    width: 10,
    height: 10,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
    transform: [{ rotate: "45deg" }],
  },
  box: {
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderRadius: 6,
    borderColor: "#a1a1aa",
  },
  card: {
    width: 300,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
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
})

export { Example }
