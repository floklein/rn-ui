import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ui-sdk/react-native/menu"
import { StyleSheet, Text, View } from "react-native"
import { useLog } from "../../../shared/react/log"

function Check() {
  return (
    <View style={styles.indicator}>
      <MenuItemIndicator>
        <View style={styles.check} />
      </MenuItemIndicator>
    </View>
  )
}

function Example() {
  const log = useLog()
  return (
    <View style={styles.row}>
      <Menu onAction={(value) => log(`Chose ${value}`)}>
        <MenuTrigger style={styles.trigger}>
          <Text style={styles.triggerText}>Document</Text>
        </MenuTrigger>
        <MenuContent style={styles.content}>
          <MenuItem value="undo" disabled style={itemStyle}>
            <Text style={styles.itemText}>Undo</Text>
          </MenuItem>
          <MenuItem value="redo" style={itemStyle}>
            <Text style={styles.itemText}>Redo</Text>
          </MenuItem>
          <MenuSeparator style={styles.separator} />
          <MenuCheckboxItem
            value="autosave"
            defaultChecked
            disabled
            style={itemStyle}
          >
            <Check />
            <Text style={styles.itemText}>Autosave</Text>
          </MenuCheckboxItem>
          <MenuSeparator style={styles.separator} />
          <MenuRadioGroup defaultValue="pdf">
            <MenuGroupLabel style={styles.groupLabel}>Export as</MenuGroupLabel>
            <MenuRadioItem value="pdf" style={itemStyle}>
              <Check />
              <Text style={styles.itemText}>PDF</Text>
            </MenuRadioItem>
            <MenuRadioItem value="docx" disabled style={itemStyle}>
              <Check />
              <Text style={styles.itemText}>Word</Text>
            </MenuRadioItem>
            <MenuRadioItem value="markdown" style={itemStyle}>
              <Check />
              <Text style={styles.itemText}>Markdown</Text>
            </MenuRadioItem>
          </MenuRadioGroup>
          <MenuSeparator style={styles.separator} />
          <MenuSub>
            <MenuSubTrigger disabled style={itemStyle}>
              <Text style={styles.itemText}>Move to</Text>
              <Text aria-hidden style={styles.chevron}>
                ›
              </Text>
            </MenuSubTrigger>
            <MenuSubContent style={styles.content}>
              <MenuItem style={itemStyle}>
                <Text style={styles.itemText}>Archive</Text>
              </MenuItem>
            </MenuSubContent>
          </MenuSub>
        </MenuContent>
      </Menu>
      <Menu>
        <MenuTrigger
          disabled
          style={(state) => [styles.trigger, state.disabled && styles.disabled]}
        >
          <Text style={styles.triggerText}>Locked</Text>
        </MenuTrigger>
        <MenuContent style={styles.content}>
          <MenuItem style={itemStyle}>
            <Text style={styles.itemText}>Unlock</Text>
          </MenuItem>
        </MenuContent>
      </Menu>
    </View>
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
  check: {
    width: 6,
    height: 11,
    marginTop: -2,
    borderColor: "#18181b",
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: "45deg" }],
  },
  groupLabel: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    fontWeight: "500",
    color: "#71717a",
  },
  indicator: { width: 16, alignItems: "center" },
  row: { flexDirection: "row", gap: 8 },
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
