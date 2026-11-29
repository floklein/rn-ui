import {
  Menu,
  MenuContent,
  MenuItem,
  MenuItemIcon,
  MenuSeparator,
  MenuTrigger,
  type MenuTriggerState,
} from "@ui-sdk/react-native/menu"
import { Menubar } from "@ui-sdk/react-native/menubar"
import { StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

function Item({
  value,
  icon,
  mirror,
  destructive,
}: {
  value: string
  icon: string
  mirror?: boolean
  destructive?: boolean
}) {
  return (
    <MenuItem value={value} style={itemStyle}>
      <MenuItemIcon mirror={mirror} style={styles.icon}>
        <Text style={styles.iconText}>{icon}</Text>
      </MenuItemIcon>
      <Text style={[styles.itemText, destructive && styles.destructive]}>
        {value}
      </Text>
    </MenuItem>
  )
}

function Example() {
  const log = useLog()
  const chose = (value: string) => log(`Chose ${value}`)
  return (
    <Menubar style={styles.bar}>
      <Menu onAction={chose}>
        <MenuTrigger style={triggerStyle}>
          <Text style={styles.triggerText}>File</Text>
        </MenuTrigger>
        <MenuContent style={styles.content}>
          <Item value="New File" icon="＋" />
          <Item value="Open Folder" icon="▤" />
          <Item value="Save" icon="↓" />
        </MenuContent>
      </Menu>
      <Menu onAction={chose}>
        <MenuTrigger style={triggerStyle}>
          <Text style={styles.triggerText}>Edit</Text>
        </MenuTrigger>
        <MenuContent style={styles.content}>
          <Item value="Undo" icon="↶" mirror />
          <Item value="Redo" icon="↷" mirror />
        </MenuContent>
      </Menu>
      <Menu onAction={chose}>
        <MenuTrigger style={triggerStyle}>
          <Text style={styles.triggerText}>More</Text>
        </MenuTrigger>
        <MenuContent style={styles.content}>
          <Item value="Settings" icon="⚙" />
          <Item value="Help" icon="?" />
          <MenuSeparator style={styles.separator} />
          <Item value="Delete Project" icon="✕" destructive />
        </MenuContent>
      </Menu>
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
  destructive: { color: "#dc2626" },
  icon: { width: 20, alignItems: "center" },
  iconText: { fontSize: 16 },
  separator: { height: 1, marginVertical: 4, backgroundColor: "#e4e4e7" },
})

export { Example }
