import {
  Menu,
  MenuContent,
  MenuItem,
  type MenuItemState,
  MenuTrigger,
  type MenuTriggerState,
} from "@ui-sdk/react-native/menu"
import { Menubar } from "@ui-sdk/react-native/menubar"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

const itemStyle = (state: MenuItemState) => [
  styles.item,
  state.highlighted && styles.highlighted,
  state.disabled && styles.disabled,
]

const triggerStyle = (state: MenuTriggerState) => [
  styles.trigger,
  state.open && styles.highlighted,
  state.disabled && styles.disabled,
]

const menus = [
  { label: "File", items: ["New", "Open"] },
  { label: "Edit", items: ["Undo", "Redo"], disabled: true },
  { label: "View", items: ["Zoom in", "Zoom out"] },
]

function Bar({
  name,
  modal,
  orientation,
  onChanges,
}: {
  name: string
  modal?: boolean
  orientation?: "vertical"
  onChanges: (change: string) => void
}) {
  return (
    <Menubar
      testID={`${name}-bar`}
      aria-label={`${name} menubar`}
      modal={modal}
      orientation={orientation}
      style={[styles.bar, orientation && styles.vertical]}
    >
      {menus.map((menu) => {
        const id = `${name}-${menu.label.toLowerCase()}`
        return (
          <Menu
            key={menu.label}
            onOpenChange={(open, details) =>
              onChanges(`${id}:${open}:${details.reason}`)
            }
            onAction={(value) => onChanges(`${id}>${value}`)}
          >
            <MenuTrigger
              testID={id}
              disabled={menu.disabled && name === "modal"}
              style={triggerStyle}
            >
              <Text>{menu.label}</Text>
            </MenuTrigger>
            <MenuContent testID={`${id}-content`} style={styles.content}>
              {menu.items.map((item) => (
                <MenuItem
                  key={item}
                  testID={`${id}-${item.toLowerCase().replace(" ", "-")}`}
                  value={item}
                  style={itemStyle}
                >
                  <Text>{item}</Text>
                </MenuItem>
              ))}
            </MenuContent>
          </Menu>
        )
      })}
    </Menubar>
  )
}

function Fixture() {
  const [changes, setChanges] = useState<string[]>([])
  const [presses, setPresses] = useState(0)
  const onChanges = (change: string) =>
    setChanges((current) => [...current.slice(-5), change])

  return (
    <View style={styles.fixture}>
      <Text testID="changes">{changes.join(" ") || "none"}</Text>
      <Pressable
        accessibilityRole="button"
        testID="under"
        onPress={() => setPresses(presses + 1)}
        style={styles.action}
      >
        <Text testID="presses">{presses}</Text>
      </Pressable>
      <Bar name="modal" onChanges={onChanges} />
      <Bar name="plain" modal={false} onChanges={onChanges} />
      <Bar name="side" orientation="vertical" onChanges={onChanges} />
    </View>
  )
}

const styles = StyleSheet.create({
  fixture: { alignSelf: "stretch", paddingHorizontal: 16, gap: 8 },
  action: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: "#f4f4f5",
  },
  bar: {
    flexDirection: "row",
    alignSelf: "flex-start",
    gap: 4,
    padding: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#d4d4d8",
  },
  vertical: { flexDirection: "column", alignItems: "stretch", width: 120 },
  trigger: {
    minWidth: 72,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  content: {
    width: 160,
    padding: 4,
    borderRadius: 8,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d4d4d8",
  },
  item: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  highlighted: { backgroundColor: "#f4f4f5" },
  disabled: { opacity: 0.4 },
})

export { Fixture }
