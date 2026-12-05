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
  CommandPage,
  createCommandController,
} from "@ui-sdk/react-native/command"
import { useState } from "react"
import { StyleSheet, Text, View } from "react-native"

const themes = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
]

const teams = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "marketing", label: "Marketing" },
]

function Example() {
  const [command] = useState(() => createCommandController())
  const [pages, setPages] = useState<string[]>([])
  return (
    <Command
      controller={command}
      pages={pages}
      onPagesChange={setPages}
      onAction={(value) => {
        if (value === "back") {
          command.pop()
        }
      }}
      style={styles.command}
    >
      <View style={styles.row}>
        {pages.map((page) => (
          <Text key={page} style={styles.badge}>
            {page}
          </Text>
        ))}
      </View>
      <CommandInput
        aria-label="Search commands"
        placeholder={
          pages.length ? "Search… (Backspace to go back)" : "What do you need?"
        }
        style={styles.input}
      />
      <CommandEmpty>
        <Text style={styles.empty}>No results found.</Text>
      </CommandEmpty>
      <CommandList>
        <CommandPage>
          <CommandGroup>
            <CommandGroupLabel style={styles.groupLabel}>
              Workspace
            </CommandGroupLabel>
            <CommandItem value="theme" page="theme" style={itemStyle}>
              <CommandItemIcon>
                <Text style={styles.icon}>☾</Text>
              </CommandItemIcon>
              <Text style={styles.itemText}>Change theme…</Text>
            </CommandItem>
            <CommandItem value="teams" page="teams" style={itemStyle}>
              <CommandItemIcon>
                <Text style={styles.icon}>☷</Text>
              </CommandItemIcon>
              <Text style={styles.itemText}>Switch team…</Text>
            </CommandItem>
          </CommandGroup>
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
        <CommandPage value="teams">
          {teams.map((team) => (
            <CommandItem key={team.value} value={team.value} style={itemStyle}>
              <Text style={styles.itemText}>{team.label}</Text>
            </CommandItem>
          ))}
        </CommandPage>
        {pages.length > 0 && (
          <CommandItem value="back" style={itemStyle}>
            <CommandItemIcon mirror>
              <Text style={styles.icon}>←</Text>
            </CommandItemIcon>
            <Text style={styles.itemText}>Go back</Text>
          </CommandItem>
        )}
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
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: "#f4f4f5",
    fontSize: 12,
    color: "#3f3f46",
  },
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
  row: { flexDirection: "row", gap: 6, paddingHorizontal: 6, minHeight: 4 },
})

export { Example }
