import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  type CommandItemState,
  CommandList,
} from "@ui-sdk/react-native/command"
import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import {
  Select,
  SelectContent,
  SelectItem,
  type SelectItemState,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react-native/select"
import { useState } from "react"
import { StyleSheet, Text, View } from "react-native"

const commands = [
  { label: "Home" },
  { label: "Inbox", keywords: ["mail", "messages"] },
  { label: "Documents" },
  { label: "Downloads" },
  { label: "New file" },
  { label: "New folder" },
  { label: "Copy" },
  { label: "Paste" },
  { label: "Delete", keywords: ["remove", "trash"] },
  { label: "Zoom in" },
  { label: "Zoom out" },
  { label: "Search emoji", keywords: ["smiley", "face"] },
  { label: "Keyboard shortcuts", keywords: ["hotkeys"] },
  { label: "Settings", keywords: ["preferences"] },
]

const modes = [
  { value: "fuzzy", label: "Fuzzy" },
  { value: "contains", label: "Contains" },
  { value: "startsWith", label: "Starts with" },
  { value: "words", label: "Words" },
]
type Mode = "fuzzy" | "contains" | "startsWith" | "words"

function words(item: { label: string }, query: string) {
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) =>
      item.label
        .toLowerCase()
        .split(" ")
        .some((part) => part.startsWith(word))
    )
}

function Example() {
  const [mode, setMode] = useState<Mode>("fuzzy")
  return (
    <View style={styles.stack}>
      <Field style={styles.controls}>
        <FieldLabel style={styles.buttonText}>Filter</FieldLabel>
        <Select
          items={modes}
          value={mode}
          onValueChange={(next) => next && setMode(next as Mode)}
        >
          <SelectTrigger style={styles.button}>
            <SelectValue style={styles.buttonText} />
          </SelectTrigger>
          <SelectContent style={styles.command}>
            {modes.map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                style={optionStyle}
              >
                <Text style={styles.itemText}>{option.label}</Text>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Command filter={mode === "words" ? words : mode} style={styles.command}>
        <CommandInput
          aria-label="Search commands"
          placeholder="Try “nf”, “zo in” or “smiley”"
          style={styles.input}
        />
        <CommandEmpty>
          <Text style={styles.empty}>No results found.</Text>
        </CommandEmpty>
        <CommandList>
          {commands.map((command) => (
            <CommandItem
              key={command.label}
              value={command.label}
              keywords={command.keywords}
              style={itemStyle}
            >
              <Text style={styles.itemText}>{command.label}</Text>
            </CommandItem>
          ))}
        </CommandList>
      </Command>
    </View>
  )
}

const itemStyle = (
  state: CommandItemState,
  { pressed }: { pressed: boolean }
) => [
  styles.item,
  (state.highlighted || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const optionStyle = (state: SelectItemState) => [
  styles.item,
  state.highlighted && styles.highlighted,
]

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
    backgroundColor: "#ffffff",
  },
  buttonText: { fontSize: 14, color: "#18181b" },
  command: {
    width: 300,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  controls: { flexDirection: "row", flexWrap: "wrap", gap: 8, width: 300 },
  disabled: { opacity: 0.4 },
  empty: { padding: 10, fontSize: 14, color: "#71717a" },
  highlighted: { backgroundColor: "#f4f4f5" },
  input: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: "#e4e4e7",
    fontSize: 16,
    color: "#18181b",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
  },
  itemText: { fontSize: 16, color: "#18181b" },
  stack: { alignItems: "center", gap: 12 },
})

export { Example }
