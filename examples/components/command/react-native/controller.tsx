import {
  Command,
  CommandInput,
  CommandItem,
  type CommandItemState,
  CommandList,
  CommandPage,
  createCommandController,
} from "@ui-sdk/react-native/command"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { useLog } from "../../../shared/react/log"

const themes = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
]

const palette = createCommandController()

const controls = [
  { label: "Open Themes", run: () => palette.push("theme") },
  { label: "Back", run: () => palette.pop() },
  { label: "Highlight Dark", run: () => palette.setValue("dark") },
  { label: "Search “li”", run: () => palette.setQuery("li") },
  { label: "Run Highlighted", run: () => palette.run() },
  { label: "Focus", run: () => palette.focus() },
]

function Example() {
  const log = useLog()
  return (
    <View style={styles.stack}>
      <View style={styles.controls}>
        {controls.map((control) => (
          <Pressable
            key={control.label}
            accessibilityRole="button"
            onPress={control.run}
            style={styles.button}
          >
            <Text style={styles.buttonText}>{control.label}</Text>
          </Pressable>
        ))}
      </View>
      <Command
        controller={palette}
        onAction={(value) => log(`Ran ${value}`)}
        style={styles.command}
      >
        <CommandInput aria-label="Search commands" style={styles.input} />
        <CommandList>
          <CommandPage>
            <CommandItem value="theme" page="theme" style={itemStyle}>
              <Text style={styles.itemText}>Change theme…</Text>
            </CommandItem>
          </CommandPage>
          <CommandPage value="theme">
            {themes.map((theme) => (
              <CommandItem
                key={theme.value}
                value={theme.value}
                style={itemStyle}
              >
                <Text style={styles.itemText}>{theme.label}</Text>
              </CommandItem>
            ))}
          </CommandPage>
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
