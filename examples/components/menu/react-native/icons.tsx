import {
  Menu,
  MenuContent,
  MenuItem,
  MenuItemIcon,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react-native/menu"
import { StyleSheet, Text, View } from "react-native"
import { useLog } from "../../../shared/react/log"

const actions = [
  { value: "copy-link", label: "Copy link", icon: "🔗" },
  { value: "email", label: "Email", icon: "✉" },
  { value: "reply", label: "Reply", icon: "↩", mirror: true },
]

const more = [
  { value: "download", label: "Download", icon: "↓" },
  { value: "embed", label: "Embed", icon: "</>" },
]

function Item({
  value,
  label,
  icon,
  mirror,
}: {
  value: string
  label: string
  icon: string
  mirror?: boolean
}) {
  return (
    <MenuItem value={value} style={itemStyle}>
      <MenuItemIcon mirror={mirror} style={styles.icon}>
        <Text style={styles.iconText}>{icon}</Text>
      </MenuItemIcon>
      <Text style={styles.itemText}>{label}</Text>
    </MenuItem>
  )
}

function Example() {
  const log = useLog()
  return (
    <Menu onAction={(value) => log(`Chose ${value}`)}>
      <MenuTrigger style={styles.trigger}>
        <View style={styles.triggerRow}>
          <Text aria-hidden style={styles.iconText}>
            ⇪
          </Text>
          <Text style={styles.triggerText}>Share</Text>
        </View>
      </MenuTrigger>
      <MenuContent style={styles.content}>
        {actions.map((action) => (
          <Item key={action.value} {...action} />
        ))}
        <MenuSeparator style={styles.separator} />
        {more.map((action) => (
          <Item key={action.value} {...action} />
        ))}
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
  icon: { width: 20, alignItems: "center" },
  iconText: { fontSize: 15, color: "#52525b" },
  triggerRow: { flexDirection: "row", alignItems: "center", gap: 6 },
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
