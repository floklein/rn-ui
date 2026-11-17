import {
  Menu,
  MenuCheckboxItem,
  type MenuCheckboxItemState,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItemIndicator,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react-native/menu"
import { StyleSheet, Text, View } from "react-native"
import { useLog } from "../../../shared/react/log"

function Check() {
  return (
    <MenuItemIndicator
      keepMounted
      style={(state) => [styles.indicator, { opacity: state.checked ? 1 : 0 }]}
    >
      <View style={styles.check} />
    </MenuItemIndicator>
  )
}

function Example() {
  const log = useLog()
  return (
    <Menu
      onCheckedChange={(checked, details) =>
        log(`${details.value} ${checked ? "on" : "off"}`)
      }
    >
      <MenuTrigger style={styles.trigger}>
        <Text style={styles.triggerText}>View</Text>
      </MenuTrigger>
      <MenuContent style={styles.content}>
        <MenuGroup>
          <MenuGroupLabel style={styles.groupLabel}>Appearance</MenuGroupLabel>
          <MenuCheckboxItem value="status-bar" defaultChecked style={itemStyle}>
            <Check />
            <Text style={styles.itemText}>Status bar</Text>
          </MenuCheckboxItem>
          <MenuCheckboxItem value="minimap" style={itemStyle}>
            <Check />
            <Text style={styles.itemText}>Minimap</Text>
          </MenuCheckboxItem>
        </MenuGroup>
        <MenuSeparator style={styles.separator} />
        <MenuCheckboxItem value="line-numbers" defaultChecked style={itemStyle}>
          <Check />
          <Text style={styles.itemText}>Line numbers</Text>
        </MenuCheckboxItem>
        <MenuCheckboxItem value="word-wrap" style={itemStyle}>
          <Check />
          <Text style={styles.itemText}>Word wrap</Text>
        </MenuCheckboxItem>
      </MenuContent>
    </Menu>
  )
}

const itemStyle = (
  state: MenuCheckboxItemState,
  { pressed }: { pressed: boolean }
) => [
  styles.item,
  (state.highlighted || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const styles = StyleSheet.create({
  check: {
    width: 6,
    height: 11,
    marginTop: -2,
    borderColor: "#18181b",
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: "45deg" }],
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
  groupLabel: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    fontWeight: "500",
    color: "#71717a",
  },
  highlighted: { backgroundColor: "#f4f4f5" },
  indicator: { width: 16, alignItems: "center" },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
  },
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
