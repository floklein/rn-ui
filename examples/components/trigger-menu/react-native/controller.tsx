import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import {
  createTriggerMenuController,
  type TriggerMenuData,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItems,
  type TriggerMenuItemState,
  TriggerMenuList,
  type TriggerMenuPlacementState,
} from "@ui-sdk/react-native/trigger-menu"
import { useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useLog } from "../../../shared/react/log"

const people = [
  { value: "hollis", label: "Hollis Grant" },
  { value: "ines", label: "Inès Moreau" },
  { value: "kofi", label: "Kofi Mensah" },
  { value: "wren", label: "Wren Takahashi" },
  { value: "tomasz", label: "Tomasz Wójcik" },
]

function Example() {
  const log = useLog()
  const [menu] = useState(createTriggerMenuController)
  return (
    <View style={styles.stack}>
      <View style={styles.controls}>
        <Pressable
          style={styles.button}
          onPress={async () => {
            const closed = await menu.open({ trigger: "@" })
            log(`Closed (${closed.reason})`)
          }}
        >
          <Text>Mention</Text>
        </Pressable>
        <Pressable
          style={styles.button}
          onPress={() =>
            menu.insert(
              new Date().toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
              })
            )
          }
        >
          <Text>Insert Date</Text>
        </Pressable>
      </View>
      <TriggerMenu controller={menu} triggers={[{ char: "@", items: people }]}>
        <Field style={styles.field}>
          <FieldLabel style={styles.label}>Message</FieldLabel>
          <TriggerMenuInput
            placeholder="Write a message…"
            style={styles.input}
          />
        </Field>
        <TriggerMenuContent style={contentStyle}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <TriggerMenuList>
              {(state) =>
                (state.items as TriggerMenuData).map((entry, index) => {
                  if (typeof entry !== "string" && "type" in entry) {
                    return (
                      <TriggerMenuItems
                        key={`${entry.type}-${index}`}
                        items={[entry]}
                      />
                    )
                  }
                  const item =
                    typeof entry === "string"
                      ? { value: entry, label: entry }
                      : entry
                  return (
                    <TriggerMenuItem
                      key={item.value}
                      value={item.value}
                      label={item.label}
                      style={itemStyle}
                    >
                      <Text style={styles.itemText}>{item.label}</Text>
                    </TriggerMenuItem>
                  )
                })
              }
            </TriggerMenuList>
          </ScrollView>
        </TriggerMenuContent>
      </TriggerMenu>
    </View>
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
  button: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: "#d4d4d8",
  },
  content: {
    width: 260,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  controls: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  disabled: { opacity: 0.4 },
  field: { width: 300, gap: 6 },
  highlighted: { backgroundColor: "#f4f4f5" },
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
  stack: { gap: 12 },
})

export { Example }
