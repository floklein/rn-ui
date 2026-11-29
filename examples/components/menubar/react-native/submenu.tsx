import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
  type MenuTriggerState,
} from "@ui-sdk/react-native/menu"
import { Menubar } from "@ui-sdk/react-native/menubar"
import { StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

function Chevron() {
  return (
    <Text aria-hidden style={styles.chevron}>
      ›
    </Text>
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
          <MenuItem value="New File" style={itemStyle}>
            <Text style={styles.itemText}>New File</Text>
          </MenuItem>
          <MenuSub>
            <MenuSubTrigger style={itemStyle}>
              <Text style={styles.itemText}>Share</Text>
              <Chevron />
            </MenuSubTrigger>
            <MenuSubContent style={styles.content}>
              <MenuItem value="Email link" style={itemStyle}>
                <Text style={styles.itemText}>Email link</Text>
              </MenuItem>
              <MenuItem value="Messages" style={itemStyle}>
                <Text style={styles.itemText}>Messages</Text>
              </MenuItem>
            </MenuSubContent>
          </MenuSub>
        </MenuContent>
      </Menu>
      <Menu onAction={chose}>
        <MenuTrigger style={triggerStyle}>
          <Text style={styles.triggerText}>Edit</Text>
        </MenuTrigger>
        <MenuContent style={styles.content}>
          <MenuItem value="Undo" style={itemStyle}>
            <Text style={styles.itemText}>Undo</Text>
          </MenuItem>
          <MenuSub>
            <MenuSubTrigger style={itemStyle}>
              <Text style={styles.itemText}>Find</Text>
              <Chevron />
            </MenuSubTrigger>
            <MenuSubContent style={styles.content}>
              <MenuItem value="Find" style={itemStyle}>
                <Text style={styles.itemText}>Find…</Text>
              </MenuItem>
              <MenuItem value="Find Next" style={itemStyle}>
                <Text style={styles.itemText}>Find Next</Text>
              </MenuItem>
            </MenuSubContent>
          </MenuSub>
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
  chevron: { marginLeft: "auto", fontSize: 18, color: "#71717a" },
})

export { Example }
