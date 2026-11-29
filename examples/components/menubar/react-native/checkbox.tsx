import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItemIndicator,
  MenuTrigger,
  type MenuTriggerState,
} from "@ui-sdk/react-native/menu"
import { Menubar } from "@ui-sdk/react-native/menubar"
import * as React from "react"
import { StyleSheet, Text, View } from "react-native"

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
  const [statusBar, setStatusBar] = React.useState(true)
  return (
    <View style={styles.stack}>
      <Menubar style={styles.bar}>
        <Menu>
          <MenuTrigger style={triggerStyle}>
            <Text style={styles.triggerText}>View</Text>
          </MenuTrigger>
          <MenuContent style={styles.content}>
            <MenuCheckboxItem
              value="status-bar"
              checked={statusBar}
              onCheckedChange={setStatusBar}
              style={itemStyle}
            >
              <Check />
              <Text style={styles.itemText}>Status Bar</Text>
            </MenuCheckboxItem>
            <MenuCheckboxItem
              value="activity-bar"
              defaultChecked
              style={itemStyle}
            >
              <Check />
              <Text style={styles.itemText}>Activity Bar</Text>
            </MenuCheckboxItem>
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger style={triggerStyle}>
            <Text style={styles.triggerText}>Format</Text>
          </MenuTrigger>
          <MenuContent style={styles.content}>
            <MenuCheckboxItem value="strikethrough" style={itemStyle}>
              <Check />
              <Text style={styles.itemText}>Strikethrough</Text>
            </MenuCheckboxItem>
            <MenuCheckboxItem value="code" style={itemStyle}>
              <Check />
              <Text style={styles.itemText}>Code</Text>
            </MenuCheckboxItem>
          </MenuContent>
        </Menu>
      </Menubar>
      <Text style={styles.output}>
        Status bar {statusBar ? "shown" : "hidden"}
      </Text>
    </View>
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
  check: {
    width: 6,
    height: 11,
    marginTop: -2,
    borderColor: "#18181b",
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: "45deg" }],
  },
  indicator: { width: 16, alignItems: "center" },
  output: { fontSize: 14, color: "#52525b" },
  stack: { gap: 12 },
})

export { Example }
