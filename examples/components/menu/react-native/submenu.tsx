import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ui-sdk/react-native/menu"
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
  return (
    <Menu onAction={(value) => log(`Chose ${value}`)}>
      <MenuTrigger style={styles.trigger}>
        <Text style={styles.triggerText}>Edit</Text>
      </MenuTrigger>
      <MenuContent style={styles.content}>
        <MenuItem value="undo" style={itemStyle}>
          <Text style={styles.itemText}>Undo</Text>
        </MenuItem>
        <MenuItem value="redo" style={itemStyle}>
          <Text style={styles.itemText}>Redo</Text>
        </MenuItem>
        <MenuSeparator style={styles.separator} />
        <MenuSub>
          <MenuSubTrigger style={itemStyle}>
            <Text style={styles.itemText}>Find</Text>
            <Chevron />
          </MenuSubTrigger>
          <MenuSubContent style={styles.content}>
            <MenuItem value="find" style={itemStyle}>
              <Text style={styles.itemText}>Find…</Text>
            </MenuItem>
            <MenuItem value="find-next" style={itemStyle}>
              <Text style={styles.itemText}>Find next</Text>
            </MenuItem>
            <MenuItem value="find-previous" style={itemStyle}>
              <Text style={styles.itemText}>Find previous</Text>
            </MenuItem>
          </MenuSubContent>
        </MenuSub>
        <MenuSub>
          <MenuSubTrigger style={itemStyle}>
            <Text style={styles.itemText}>Transform</Text>
            <Chevron />
          </MenuSubTrigger>
          <MenuSubContent style={styles.content}>
            <MenuSub>
              <MenuSubTrigger style={itemStyle}>
                <Text style={styles.itemText}>Case</Text>
                <Chevron />
              </MenuSubTrigger>
              <MenuSubContent style={styles.content}>
                <MenuItem value="uppercase" style={itemStyle}>
                  <Text style={styles.itemText}>Uppercase</Text>
                </MenuItem>
                <MenuItem value="lowercase" style={itemStyle}>
                  <Text style={styles.itemText}>Lowercase</Text>
                </MenuItem>
              </MenuSubContent>
            </MenuSub>
            <MenuItem value="trim" style={itemStyle}>
              <Text style={styles.itemText}>Trim whitespace</Text>
            </MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>
  )
}

const itemStyle = (
  state: { highlighted?: boolean; open?: boolean; disabled: boolean },
  { pressed }: { pressed: boolean }
) => [
  styles.item,
  (state.highlighted || state.open || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const styles = StyleSheet.create({
  chevron: { fontSize: 16, color: "#71717a" },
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
    justifyContent: "space-between",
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
