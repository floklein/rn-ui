import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  type TriggerMenuItemState,
  TriggerMenuList,
  type TriggerMenuPlacementState,
  TriggerMenuSeparator,
} from "@ui-sdk/react-native/trigger-menu"
import { ScrollView, StyleSheet, Text, View } from "react-native"

const people = [
  { value: "hollis", label: "Hollis Grant" },
  { value: "ines", label: "Inès Moreau" },
  { value: "kofi", label: "Kofi Mensah" },
  { value: "wren", label: "Wren Takahashi" },
  { value: "tomasz", label: "Tomasz Wójcik", disabled: true },
]

function Example() {
  return (
    <TriggerMenu
      triggers={[
        {
          char: "@",
          spaces: 2,
          maxLength: 30,
          pattern: /[\p{L}.'-]/u,
          filter: "startsWith",
          insert: (item) => `@${item.label.split(" ")[0]} `,
        },
      ]}
    >
      <Field style={styles.field}>
        <FieldLabel style={styles.label}>Message</FieldLabel>
        <TriggerMenuInput
          placeholder="Type @ and a first name…"
          style={styles.input}
        />
      </Field>
      <TriggerMenuContent style={contentStyle}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <TriggerMenuList>
            <TriggerMenuGroup>
              <TriggerMenuGroupLabel style={styles.groupLabel}>
                People
              </TriggerMenuGroupLabel>
              {people.map((person) => (
                <TriggerMenuItem
                  key={person.value}
                  value={person.value}
                  label={person.label}
                  disabled={person.disabled}
                  style={itemStyle}
                >
                  <View>
                    <Text style={styles.itemText}>{person.label}</Text>
                    <Text style={styles.hint}>
                      {person.disabled ? "Deactivated" : `@${person.value}`}
                    </Text>
                  </View>
                </TriggerMenuItem>
              ))}
            </TriggerMenuGroup>
            <TriggerMenuSeparator style={styles.separator} />
            <TriggerMenuItem
              value="here"
              label="here"
              keywords={["everyone", "channel"]}
              onSelect={(_, details) => details.insert("@here ")}
              style={itemStyle}
            >
              <TriggerMenuItemIcon>
                <Text style={styles.icon}>☺</Text>
              </TriggerMenuItemIcon>
              <Text style={styles.itemText}>Notify everyone here</Text>
            </TriggerMenuItem>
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
  groupLabel: { padding: 8, fontSize: 12, fontWeight: "600", color: "#71717a" },
  highlighted: { backgroundColor: "#f4f4f5" },
  hint: { fontSize: 14, color: "#71717a" },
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
  separator: { height: 1, marginVertical: 4, backgroundColor: "#e4e4e7" },
})

export { Example }
