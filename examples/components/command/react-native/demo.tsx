import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  type CommandItemState,
  CommandList,
  CommandSeparator,
} from "@ui-sdk/react-native/command"
import { StyleSheet, Text } from "react-native"

const suggestions = [
  { value: "calendar", label: "Calendar", icon: "▦" },
  { value: "emoji", label: "Search Emoji", icon: "☺" },
  { value: "calculator", label: "Calculator", icon: "±", disabled: true },
]

const settings = [
  { value: "profile", label: "Profile", icon: "◉" },
  { value: "billing", label: "Billing", icon: "▭" },
  { value: "settings", label: "Settings", icon: "⚙" },
]

function Example() {
  return (
    <Command style={styles.command}>
      <CommandInput
        aria-label="Search commands"
        placeholder="Type a command or search…"
        style={styles.input}
      />
      <CommandEmpty>
        <Text style={styles.empty}>No results found.</Text>
      </CommandEmpty>
      <CommandList>
        <CommandGroup>
          <CommandGroupLabel style={styles.groupLabel}>
            Suggestions
          </CommandGroupLabel>
          {suggestions.map((item) => (
            <CommandItem
              key={item.value}
              value={item.value}
              disabled={item.disabled}
              style={itemStyle}
            >
              <CommandItemIcon>
                <Text style={styles.icon}>{item.icon}</Text>
              </CommandItemIcon>
              <Text style={styles.itemText}>{item.label}</Text>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator style={styles.separator} />
        <CommandGroup>
          <CommandGroupLabel style={styles.groupLabel}>
            Settings
          </CommandGroupLabel>
          {settings.map((item) => (
            <CommandItem key={item.value} value={item.value} style={itemStyle}>
              <CommandItemIcon>
                <Text style={styles.icon}>{item.icon}</Text>
              </CommandItemIcon>
              <Text style={styles.itemText}>{item.label}</Text>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </Command>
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
  command: {
    width: 300,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  disabled: { opacity: 0.4 },
  empty: { padding: 10, fontSize: 14, color: "#71717a" },
  groupLabel: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    fontWeight: "500",
    color: "#71717a",
  },
  highlighted: { backgroundColor: "#f4f4f5" },
  icon: { width: 20, fontSize: 16, textAlign: "center", color: "#52525b" },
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
  separator: { height: 1, marginVertical: 4, backgroundColor: "#e4e4e7" },
})

export { Example }
