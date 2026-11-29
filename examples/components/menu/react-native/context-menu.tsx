import {
  Menu,
  MenuContent,
  MenuContextTrigger,
  MenuItem,
  MenuSeparator,
} from "@ui-sdk/react-native/menu"
import { StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

function Example() {
  const log = useLog()
  return (
    <Menu onAction={(value) => log(`Chose ${value}`)}>
      <MenuContextTrigger style={styles.area}>
        <Text style={styles.areaText}>Long-press here</Text>
      </MenuContextTrigger>
      <MenuContent style={styles.content}>
        <MenuItem value="back" style={itemStyle}>
          <Text style={styles.itemText}>Back</Text>
        </MenuItem>
        <MenuItem value="forward" disabled style={itemStyle}>
          <Text style={styles.itemText}>Forward</Text>
        </MenuItem>
        <MenuItem value="reload" style={itemStyle}>
          <Text style={styles.itemText}>Reload</Text>
        </MenuItem>
        <MenuSeparator style={styles.separator} />
        <MenuItem value="save" style={itemStyle}>
          <Text style={styles.itemText}>Save page as…</Text>
        </MenuItem>
        <MenuItem value="print" style={itemStyle}>
          <Text style={styles.itemText}>Print…</Text>
        </MenuItem>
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
  area: {
    alignItems: "center",
    justifyContent: "center",
    height: 160,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 12,
    borderColor: "#a1a1aa",
  },
  areaText: { fontSize: 15, color: "#71717a" },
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
})

export { Example }
