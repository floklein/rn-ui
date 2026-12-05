import {
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  type MenuTriggerState,
} from "@ui-sdk/react-native/menu"
import { Menubar } from "@ui-sdk/react-native/menubar"
import { StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

function Example() {
  const log = useLog()
  return (
    <Menubar orientation="vertical" style={[styles.bar, styles.vertical]}>
      {["Inbox", "Drafts", "Archive"].map((label) => (
        <Menu key={label} onAction={(value) => log(`Chose ${value}`)}>
          <MenuTrigger style={triggerStyle}>
            <Text style={styles.triggerText}>{label}</Text>
          </MenuTrigger>
          <MenuContent style={styles.content}>
            <MenuItem value={`Open ${label}`} style={itemStyle}>
              <Text style={styles.itemText}>Open {label}</Text>
            </MenuItem>
            <MenuItem value={`Mark ${label} as read`} style={itemStyle}>
              <Text style={styles.itemText}>Mark all as read</Text>
            </MenuItem>
          </MenuContent>
        </Menu>
      ))}
    </Menubar>
  )
}

const triggerStyle = (
  state: MenuTriggerState,
  { pressed }: { pressed: boolean }
) => [
  styles.trigger,
  (state.open || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const itemStyle = (
  state: { highlighted?: boolean; open?: boolean; disabled: boolean },
  { pressed }: { pressed: boolean }
) => [
  styles.item,
  (state.highlighted || state.open || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignSelf: "flex-start",
    gap: 2,
    padding: 4,
    borderWidth: 1,
    borderRadius: 10,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  content: {
    minWidth: 200,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  disabled: { opacity: 0.4 },
  highlighted: { backgroundColor: "#f4f4f5" },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
  },
  itemText: { fontSize: 16 },
  trigger: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  triggerText: { fontSize: 16, fontWeight: "500" },
  vertical: { flexDirection: "column", alignItems: "stretch", width: 140 },
})

export { Example }
