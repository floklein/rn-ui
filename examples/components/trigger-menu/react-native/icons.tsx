import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  type TriggerMenuItemState,
  TriggerMenuList,
  type TriggerMenuPlacementState,
} from "@ui-sdk/react-native/trigger-menu"
import { ScrollView, StyleSheet, Text } from "react-native"

const commands = [
  { value: "reply", icon: "↩", mirror: true },
  { value: "remind", icon: "◷" },
  { value: "search", icon: "⌕" },
  { value: "share", icon: "⇪" },
  { value: "clear", icon: "⌫" },
]

function Example() {
  return (
    <TriggerMenu triggers={[{ char: "/", boundary: "start", type: "command" }]}>
      <Field style={styles.field}>
        <FieldLabel style={styles.label}>Message</FieldLabel>
        <TriggerMenuInput
          placeholder="Type / for commands…"
          style={styles.input}
        />
      </Field>
      <TriggerMenuContent style={contentStyle}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <TriggerMenuList>
            {commands.map((command) => (
              <TriggerMenuItem
                key={command.value}
                value={command.value}
                style={itemStyle}
              >
                <TriggerMenuItemIcon mirror={command.mirror}>
                  <Text style={styles.icon}>{command.icon}</Text>
                </TriggerMenuItemIcon>
                <Text style={styles.itemText}>{command.value}</Text>
              </TriggerMenuItem>
            ))}
          </TriggerMenuList>
        </ScrollView>
      </TriggerMenuContent>
    </TriggerMenu>
  )
}

const itemStyle = (
  state: TriggerMenuItemState,
  { pressed }: { pressed: boolean }
) => [
  styles.item,
  (state.highlighted || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const contentStyle = (state: TriggerMenuPlacementState) => [
  styles.content,
  { maxHeight: Math.min(240, state.availableHeight ?? 240) },
]

const styles = StyleSheet.create({
  content: {
    width: 260,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  disabled: { opacity: 0.4 },
  field: { width: 300, gap: 6 },
  highlighted: { backgroundColor: "#f4f4f5" },
  icon: { width: 20, fontSize: 16 },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
    backgroundColor: "#ffffff",
    fontSize: 16,
    color: "#18181b",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
  },
  itemText: { fontSize: 16 },
  label: { fontSize: 14, fontWeight: "500" },
})

export { Example }
