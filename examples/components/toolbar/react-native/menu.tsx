import {
  Menu,
  MenuContent,
  MenuItem,
  type MenuItemState,
  MenuTrigger,
} from "@ui-sdk/react-native/menu"
import { Toolbar, ToolbarButton } from "@ui-sdk/react-native/toolbar"
import { StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

function Example() {
  const log = useLog()
  return (
    <Toolbar aria-label="Document" style={styles.toolbar}>
      <ToolbarButton style={styles.item} onPress={() => log("Saved")}>
        <Text style={styles.label}>Save</Text>
      </ToolbarButton>
      <Menu onAction={(value) => log(`Shared by ${value}`)}>
        <MenuTrigger style={styles.item}>
          <Text style={styles.label}>Share</Text>
          <Text aria-hidden style={styles.chevron}>
            ▾
          </Text>
        </MenuTrigger>
        <MenuContent style={styles.content}>
          <MenuItem value="email" style={itemStyle}>
            <Text style={styles.label}>Email</Text>
          </MenuItem>
          <MenuItem value="link" style={itemStyle}>
            <Text style={styles.label}>Copy Link</Text>
          </MenuItem>
        </MenuContent>
      </Menu>
      <ToolbarButton style={styles.item} onPress={() => log("Printed")}>
        <Text style={styles.label}>Print</Text>
      </ToolbarButton>
    </Toolbar>
  )
}

const itemStyle = (state: MenuItemState, { pressed }: { pressed: boolean }) => [
  styles.option,
  (state.highlighted || pressed) && styles.highlighted,
]

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 4,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 10,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  label: { fontSize: 15, color: "#18181b" },
  chevron: { fontSize: 12, color: "#71717a" },
  content: {
    minWidth: 160,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  option: { paddingHorizontal: 10, paddingVertical: 10, borderRadius: 8 },
  highlighted: { backgroundColor: "#f4f4f5" },
})

export { Example }
