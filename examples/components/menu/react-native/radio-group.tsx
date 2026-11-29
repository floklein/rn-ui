import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  type MenuRadioItemState,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react-native/menu"
import { StyleSheet, Text, View } from "react-native"
import { useLog } from "../../../shared/react/log"

function Dot() {
  return (
    <View style={styles.indicator}>
      <MenuItemIndicator style={styles.dot} />
    </View>
  )
}

function Example() {
  const log = useLog()
  return (
    <Menu>
      <MenuTrigger style={styles.trigger}>
        <Text style={styles.triggerText}>Panel</Text>
      </MenuTrigger>
      <MenuContent style={styles.content}>
        <MenuRadioGroup
          name="position"
          defaultValue="bottom"
          onValueChange={(value) => log(`Panel at the ${value}`)}
        >
          <MenuGroupLabel style={styles.groupLabel}>Position</MenuGroupLabel>
          {["Top", "Bottom", "Right"].map((option) => (
            <MenuRadioItem
              key={option}
              value={option.toLowerCase()}
              style={itemStyle}
            >
              <Dot />
              <Text style={styles.itemText}>{option}</Text>
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
        <MenuSeparator style={styles.separator} />
        <MenuRadioGroup
          defaultValue="comfortable"
          onValueChange={(value) => log(`${value} density`)}
        >
          <MenuGroupLabel style={styles.groupLabel}>Density</MenuGroupLabel>
          {["Compact", "Comfortable"].map((option) => (
            <MenuRadioItem
              key={option}
              value={option.toLowerCase()}
              style={itemStyle}
            >
              <Dot />
              <Text style={styles.itemText}>{option}</Text>
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  )
}

const itemStyle = (
  state: MenuRadioItemState,
  { pressed }: { pressed: boolean }
) => [
  styles.item,
  (state.highlighted || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const styles = StyleSheet.create({
  content: {
    minWidth: 200,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  disabled: { opacity: 0.4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#18181b" },
  groupLabel: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    fontWeight: "500",
    color: "#71717a",
  },
  highlighted: { backgroundColor: "#f4f4f5" },
  indicator: { width: 16, alignItems: "center" },
  item: {
    flexDirection: "row",
    alignItems: "center",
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
