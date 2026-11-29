import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPage,
} from "@ui-sdk/react-native/command"
import { useState } from "react"
import { StyleSheet, Text, View } from "react-native"

const suggestions = [
  { value: "calendar", label: "Calendar" },
  { value: "calculator", label: "Calculator", disabled: true },
  { value: "emoji", label: "Search Emoji" },
]

const themes = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
]

// The readouts sit above the field: the Android keyboard covers what's below
// it, and UiAutomator then reads it empty.
function Fixture() {
  const [ran, setRan] = useState<string[]>([])
  const [pages, setPages] = useState<string[]>([])
  return (
    <View style={styles.fixture}>
      <Text testID="ran">{ran.join(" ") || "none"}</Text>
      <Text testID="pages">{pages.join(" ") || "first"}</Text>
      <Command
        pages={pages}
        onPagesChange={(next) => setPages(next)}
        onAction={(value) => setRan((current) => [...current, value])}
        style={styles.command}
      >
        <CommandInput
          testID="input"
          aria-label="Search commands"
          style={styles.input}
        />
        <CommandEmpty testID="empty">
          <Text>No results found.</Text>
        </CommandEmpty>
        <CommandList testID="list">
          <CommandPage>
            <CommandGroup>
              <CommandGroupLabel style={styles.groupLabel}>
                Suggestions
              </CommandGroupLabel>
              {suggestions.map((item) => (
                <CommandItem
                  key={item.value}
                  testID={`item-${item.value}`}
                  value={item.value}
                  disabled={item.disabled}
                  style={(state) => [
                    styles.item,
                    state.highlighted && styles.highlighted,
                    state.disabled && styles.disabled,
                  ]}
                >
                  <Text>{item.label}</Text>
                </CommandItem>
              ))}
              <CommandItem
                testID="item-theme"
                value="theme"
                page="theme"
                style={(state) => [
                  styles.item,
                  state.highlighted && styles.highlighted,
                ]}
              >
                <Text>Change theme</Text>
              </CommandItem>
            </CommandGroup>
          </CommandPage>
          <CommandPage value="theme">
            {themes.map((item) => (
              <CommandItem
                key={item.value}
                testID={`item-${item.value}`}
                value={item.value}
                style={(state) => [
                  styles.item,
                  state.highlighted && styles.highlighted,
                ]}
              >
                <Text>{item.label}</Text>
              </CommandItem>
            ))}
          </CommandPage>
        </CommandList>
      </Command>
    </View>
  )
}

const styles = StyleSheet.create({
  fixture: { alignSelf: "stretch", paddingHorizontal: 16, gap: 8 },
  command: {
    padding: 4,
    gap: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#d4d4d8",
  },
  input: {
    minHeight: 44,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderColor: "#d4d4d8",
  },
  groupLabel: { paddingHorizontal: 8, paddingVertical: 4, color: "#52525b" },
  item: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  highlighted: { backgroundColor: "#f4f4f5" },
  disabled: { opacity: 0.4 },
})

export { Fixture }
