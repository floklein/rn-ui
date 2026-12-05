import "@ui-sdk/react-native/sheet"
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

function Example() {
  const log = useLog()
  return (
    <Menu presentation="sheet" onAction={(value) => log(`Chose ${value}`)}>
      <MenuTrigger style={styles.trigger}>
        <Text style={styles.triggerText}>Options</Text>
      </MenuTrigger>
      <MenuContent style={styles.content}>
        <MenuItem value="share" style={itemStyle}>
          <Text style={styles.itemText}>Share</Text>
        </MenuItem>
        <MenuItem value="copy-link" style={itemStyle}>
          <Text style={styles.itemText}>Copy link</Text>
        </MenuItem>
        <MenuSub>
          <MenuSubTrigger style={itemStyle}>
            <Text style={styles.itemText}>Move to</Text>
            <Text aria-hidden style={styles.chevron}>
              ›
            </Text>
          </MenuSubTrigger>
          <MenuSubContent style={styles.content}>
            <MenuItem value="inbox" style={itemStyle}>
              <Text style={styles.itemText}>Inbox</Text>
            </MenuItem>
            <MenuItem value="archive" style={itemStyle}>
              <Text style={styles.itemText}>Archive</Text>
            </MenuItem>
          </MenuSubContent>
        </MenuSub>
        <MenuSeparator style={styles.separator} />
        <MenuItem value="delete" style={itemStyle}>
          <Text style={[styles.itemText, styles.destructive]}>Delete</Text>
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
  chevron: { fontSize: 16, color: "#71717a" },
  content: {
    padding: 8,
    paddingBottom: 32,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: "#ffffff",
  },
  destructive: { color: "#dc2626" },
  disabled: { opacity: 0.4 },
  highlighted: { backgroundColor: "#f4f4f5" },
  item: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 14,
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
