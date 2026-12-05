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
} from "@ui-sdk/react-native/command"
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react-native/dialog"
import { useState } from "react"
import { StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

const commands = [
  { value: "calendar", label: "Calendar", icon: "▦" },
  { value: "emoji", label: "Search Emoji", icon: "☺" },
  { value: "calculator", label: "Calculator", icon: "±", disabled: true },
  { value: "profile", label: "Profile", icon: "◉" },
  { value: "billing", label: "Billing", icon: "▭" },
  { value: "settings", label: "Settings", icon: "⚙" },
]

function Example() {
  const [open, setOpen] = useState(false)
  const log = useLog()
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger style={styles.button}>
        <Text style={styles.buttonText}>Search…</Text>
      </DialogTrigger>
      <DialogBackdrop style={styles.backdrop} />
      <DialogContent style={styles.content}>
        <DialogTitle style={styles.title}>Command palette</DialogTitle>
        <Command
          onAction={(value) => {
            log(`Ran ${value}`)
            setOpen(false)
          }}
          style={styles.command}
        >
          <CommandInput
            aria-label="Search commands"
            placeholder="Type a command or search…"
            autoFocus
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
              {commands.map((item) => (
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
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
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
  backdrop: { position: "absolute", inset: 0, backgroundColor: "#00000066" },
  content: {
    alignSelf: "center",
    marginTop: 96,
    gap: 12,
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#ffffff",
  },
  title: { fontSize: 18, fontWeight: "600", color: "#18181b" },
})

export { Example }
