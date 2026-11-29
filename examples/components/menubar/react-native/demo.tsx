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
  type MenuTriggerState,
} from "@ui-sdk/react-native/menu"
import { Menubar } from "@ui-sdk/react-native/menubar"
import { StyleSheet, Text, View } from "react-native"
import { useLog } from "../../../shared/react/log"

const recent = ["Q3 roadmap", "Launch checklist", "Offsite notes"]
const formats = ["PDF", "Markdown", "HTML"]
const appearances = ["Light", "Dark", "System"]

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
          <MenuItem value="New document" style={itemStyle}>
            <Text style={styles.itemText}>New Document</Text>
          </MenuItem>
          <MenuItem value="Open" style={itemStyle}>
            <Text style={styles.itemText}>Open…</Text>
          </MenuItem>
          <MenuSub>
            <MenuSubTrigger style={itemStyle}>
              <Text style={styles.itemText}>Open Recent</Text>
              <Chevron />
            </MenuSubTrigger>
            <MenuSubContent style={styles.content}>
              {recent.map((name) => (
                <MenuItem key={name} value={name} style={itemStyle}>
                  <Text style={styles.itemText}>{name}</Text>
                </MenuItem>
              ))}
            </MenuSubContent>
          </MenuSub>
          <MenuSeparator style={styles.separator} />
          <MenuSub>
            <MenuSubTrigger style={itemStyle}>
              <Text style={styles.itemText}>Export</Text>
              <Chevron />
            </MenuSubTrigger>
            <MenuSubContent style={styles.content}>
              {formats.map((format) => (
                <MenuItem
                  key={format}
                  value={`Export as ${format}`}
                  style={itemStyle}
                >
                  <Text style={styles.itemText}>{format}</Text>
                </MenuItem>
              ))}
            </MenuSubContent>
          </MenuSub>
          <MenuItem value="Print" style={itemStyle}>
            <Text style={styles.itemText}>Print…</Text>
          </MenuItem>
        </MenuContent>
      </Menu>
      <Menu onAction={chose}>
        <MenuTrigger style={triggerStyle}>
          <Text style={styles.triggerText}>Edit</Text>
        </MenuTrigger>
        <MenuContent style={styles.content}>
          <MenuItem value="Undo" disabled style={itemStyle}>
            <Text style={styles.itemText}>Undo</Text>
          </MenuItem>
          <MenuItem value="Redo" style={itemStyle}>
            <Text style={styles.itemText}>Redo</Text>
          </MenuItem>
          <MenuSeparator style={styles.separator} />
          <MenuItem value="Cut" style={itemStyle}>
            <Text style={styles.itemText}>Cut</Text>
          </MenuItem>
          <MenuItem value="Copy" style={itemStyle}>
            <Text style={styles.itemText}>Copy</Text>
          </MenuItem>
          <MenuItem value="Paste" style={itemStyle}>
            <Text style={styles.itemText}>Paste</Text>
          </MenuItem>
        </MenuContent>
      </Menu>
      <Menu
        onCheckedChange={(checked, details) =>
          log(`${details.value} ${checked ? "on" : "off"}`)
        }
        onValueChange={(value) => log(`${value} appearance`)}
      >
        <MenuTrigger style={triggerStyle}>
          <Text style={styles.triggerText}>View</Text>
        </MenuTrigger>
        <MenuContent style={styles.content}>
          <MenuCheckboxItem value="Ruler" style={itemStyle}>
            <Check />
            <Text style={styles.itemText}>Show Ruler</Text>
          </MenuCheckboxItem>
          <MenuCheckboxItem value="Word count" defaultChecked style={itemStyle}>
            <Check />
            <Text style={styles.itemText}>Show Word Count</Text>
          </MenuCheckboxItem>
          <MenuSeparator style={styles.separator} />
          <MenuRadioGroup defaultValue="System">
            <MenuGroupLabel style={styles.groupLabel}>
              Appearance
            </MenuGroupLabel>
            {appearances.map((appearance) => (
              <MenuRadioItem
                key={appearance}
                value={appearance}
                style={itemStyle}
              >
                <MenuItemIndicator
                  keepMounted
                  style={(state) => [
                    styles.indicator,
                    { opacity: state.checked ? 1 : 0 },
                  ]}
                >
                  <View style={styles.dot} />
                </MenuItemIndicator>
                <Text style={styles.itemText}>{appearance}</Text>
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
    </Menubar>
  )
}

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
  chevron: { marginLeft: "auto", fontSize: 18, color: "#71717a" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#18181b" },
  groupLabel: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    fontWeight: "500",
    color: "#71717a",
  },
  indicator: { width: 16, alignItems: "center" },
  separator: { height: 1, marginVertical: 4, backgroundColor: "#e4e4e7" },
})

export { Example }
