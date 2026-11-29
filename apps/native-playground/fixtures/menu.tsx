import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroupLabel,
  MenuItem,
  type MenuItemState,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ui-sdk/react-native/menu"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

const itemStyle = (state: MenuItemState) => [
  styles.item,
  state.highlighted && styles.highlighted,
  state.disabled && styles.disabled,
]

function Edit({
  name,
  modal,
  onChanges,
}: {
  name: string
  modal?: boolean
  onChanges: (change: string) => void
}) {
  return (
    <Menu
      modal={modal}
      onOpenChange={(open, details) =>
        onChanges(`${name}:${open}:${details.reason}`)
      }
      onAction={(value) => onChanges(`${name}>${value}`)}
      onCheckedChange={(checked, details) =>
        onChanges(`${name}:${details.value}=${checked}`)
      }
      onValueChange={(value) => onChanges(`${name}:sort=${value}`)}
    >
      <MenuTrigger testID={`${name}-trigger`} style={styles.trigger}>
        <Text>Edit {name}</Text>
      </MenuTrigger>
      <MenuContent testID={`${name}-content`} style={styles.content}>
        <MenuItem testID={`${name}-cut`} value="cut" style={itemStyle}>
          <Text>Cut</Text>
        </MenuItem>
        <MenuItem
          testID={`${name}-copy`}
          value="copy"
          disabled
          style={itemStyle}
        >
          <Text>Copy</Text>
        </MenuItem>
        <MenuCheckboxItem
          testID={`${name}-wrap`}
          value="wrap"
          style={styles.item}
        >
          <Text>Wrap lines</Text>
          <MenuItemIndicator style={styles.indicator} />
        </MenuCheckboxItem>
        <MenuSeparator style={styles.separator} />
        <MenuRadioGroup defaultValue="name">
          <MenuGroupLabel style={styles.label}>Sort by</MenuGroupLabel>
          <MenuRadioItem
            testID={`${name}-name`}
            value="name"
            style={styles.item}
          >
            <Text>Name</Text>
            <MenuItemIndicator style={styles.indicator} />
          </MenuRadioItem>
          <MenuRadioItem
            testID={`${name}-date`}
            value="date"
            style={styles.item}
          >
            <Text>Date</Text>
            <MenuItemIndicator style={styles.indicator} />
          </MenuRadioItem>
        </MenuRadioGroup>
        <MenuSeparator style={styles.separator} />
        <MenuSub
          onOpenChange={(open, details) =>
            onChanges(`${name}-share:${open}:${details.reason}`)
          }
        >
          <MenuSubTrigger testID={`${name}-share`} style={styles.item}>
            <Text>Share</Text>
            <Text aria-hidden>›</Text>
          </MenuSubTrigger>
          <MenuSubContent
            testID={`${name}-share-content`}
            style={styles.content}
          >
            <MenuItem testID={`${name}-mail`} value="mail" style={itemStyle}>
              <Text>Mail</Text>
            </MenuItem>
            <MenuItem testID={`${name}-link`} value="link" style={itemStyle}>
              <Text>Copy link</Text>
            </MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>
  )
}

function Fixture() {
  const [changes, setChanges] = useState<string[]>([])
  const [presses, setPresses] = useState(0)
  const onChanges = (change: string) =>
    setChanges((current) => [...current, change])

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
      <View style={styles.row}>
        <Edit name="modal" onChanges={onChanges} />
        <Edit name="plain" modal={false} onChanges={onChanges} />
      </View>
      <Menu
        modal={false}
        onOpenChange={(open, details) =>
          onChanges(`area:${open}:${details.reason}`)
        }
        onAction={(value) => onChanges(`area>${value}`)}
      >
        <MenuContextTrigger testID="area" style={styles.area}>
          <Text>Long press here</Text>
        </MenuContextTrigger>
        <MenuContent testID="area-content" style={styles.content}>
          <MenuItem testID="area-rename" value="rename" style={itemStyle}>
            <Text>Rename</Text>
          </MenuItem>
          <MenuItem testID="area-delete" value="delete" style={itemStyle}>
            <Text>Delete</Text>
          </MenuItem>
        </MenuContent>
      </Menu>
    </View>
  )
}

const styles = StyleSheet.create({
  fixture: { alignSelf: "stretch", paddingHorizontal: 16, gap: 8 },
  row: { flexDirection: "row", gap: 12 },
  action: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: "#f4f4f5",
  },
  trigger: {
    minWidth: 120,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#d4d4d8",
  },
  area: {
    height: 120,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#a1a1aa",
  },
  content: {
    width: 180,
    padding: 4,
    borderRadius: 8,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d4d4d8",
  },
  item: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  highlighted: { backgroundColor: "#f4f4f5" },
  disabled: { opacity: 0.4 },
  label: { paddingHorizontal: 8, paddingVertical: 4, color: "#71717a" },
  separator: { height: 1, marginVertical: 4, backgroundColor: "#e4e4e7" },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#18181b",
  },
})

export { Fixture }
