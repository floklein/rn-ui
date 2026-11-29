import {
  Command,
  type CommandData,
  type CommandDataItem,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  type CommandItemState,
  CommandList,
  CommandSeparator,
} from "@ui-sdk/react-native/command"
import { StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

const commands: CommandData = [
  {
    type: "group",
    label: "Navigation",
    items: [
      { value: "home", label: "Go home", keywords: ["start"] },
      { value: "inbox", label: "Open inbox" },
    ],
  },
  { type: "separator" },
  {
    type: "group",
    label: "Preferences",
    items: [
      {
        value: "theme",
        label: "Change theme…",
        items: [
          { value: "light", label: "Light" },
          { value: "dark", label: "Dark" },
          { value: "system", label: "System" },
        ],
      },
      {
        value: "language",
        label: "Change language…",
        items: ["English", "Français", "Deutsch", "日本語"],
      },
      { value: "sign-out", label: "Sign out" },
    ],
  },
]

function Example() {
  const log = useLog()
  return (
    <Command
      items={commands}
      onAction={(value) => log(`Ran ${value}`)}
      style={styles.command}
    >
      <CommandInput
        aria-label="Search commands"
        placeholder="Type a command…"
        style={styles.input}
      />
      <CommandEmpty>
        <Text style={styles.empty}>No results found.</Text>
      </CommandEmpty>
      <CommandList>
        {(state) => <Commands items={state.items as CommandData} />}
      </CommandList>
    </Command>
  )
}

function Commands({ items }: { items: CommandData }) {
  return items.map((entry, index) => {
    if (typeof entry !== "string" && "type" in entry) {
      if (entry.type === "separator") {
        return (
          <CommandSeparator
            key={`separator-${index}`}
            style={styles.separator}
          />
        )
      }
      return (
        <CommandGroup key={entry.label}>
          <CommandGroupLabel style={styles.groupLabel}>
            {entry.label}
          </CommandGroupLabel>
          <Commands items={entry.items} />
        </CommandGroup>
      )
    }
    const command: CommandDataItem =
      typeof entry === "string" ? { value: entry, label: entry } : entry
    return (
      <CommandItem
        key={command.value}
        value={command.value}
        label={command.label}
        disabled={command.disabled}
        style={itemStyle}
      >
        <Text style={styles.itemText}>{command.label}</Text>
      </CommandItem>
    )
  })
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
