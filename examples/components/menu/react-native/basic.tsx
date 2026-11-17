import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  type MenuItemState,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react-native/menu"
import { StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

function Example() {
  const log = useLog()
  return (
    <Menu onAction={(value) => log(`Chose ${value}`)}>
      <MenuTrigger style={styles.trigger}>
        <Text style={styles.triggerText}>Open Menu</Text>
      </MenuTrigger>
      <MenuContent style={styles.content}>
        <MenuGroup>
          <MenuGroupLabel style={styles.groupLabel}>Project</MenuGroupLabel>
          <MenuItem value="overview" style={itemStyle}>
            <Text style={styles.itemText}>Overview</Text>
          </MenuItem>
          <MenuItem value="members" style={itemStyle}>
            <Text style={styles.itemText}>Members</Text>
          </MenuItem>
          <MenuItem value="settings" style={itemStyle}>
            <Text style={styles.itemText}>Settings</Text>
          </MenuItem>
        </MenuGroup>
        <MenuSeparator style={styles.separator} />
        <MenuGroup>
          <MenuGroupLabel style={styles.groupLabel}>Help</MenuGroupLabel>
          <MenuItem value="docs" style={itemStyle}>
            <Text style={styles.itemText}>Documentation</Text>
          </MenuItem>
          <MenuItem value="feedback" style={itemStyle}>
            <Text style={styles.itemText}>Send feedback</Text>
          </MenuItem>
        </MenuGroup>
      </MenuContent>
    </Menu>
  )
}

const itemStyle = (state: MenuItemState, { pressed }: { pressed: boolean }) => [
  styles.item,
  (state.highlighted || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const styles = StyleSheet.create({
  content: {
    minWidth: 200,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  disabled: { opacity: 0.4 },
  groupLabel: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    fontWeight: "500",
    color: "#71717a",
  },
  highlighted: { backgroundColor: "#f4f4f5" },
  item: { paddingHorizontal: 10, paddingVertical: 10, borderRadius: 8 },
  itemText: { fontSize: 16 },
  separator: { height: 1, marginVertical: 4, backgroundColor: "#e4e4e7" },
  trigger: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
    backgroundColor: "#ffffff",
  },
  triggerText: { fontSize: 16 },
})

export { Example }
