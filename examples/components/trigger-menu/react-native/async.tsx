import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import {
  type TriggerMenuData,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItems,
  type TriggerMenuItemState,
  TriggerMenuList,
  type TriggerMenuPlacementState,
  TriggerMenuStatus,
} from "@ui-sdk/react-native/trigger-menu"
import { ScrollView, StyleSheet, Text } from "react-native"

const channels = [
  "announcements",
  "design",
  "design-reviews",
  "engineering",
  "general",
  "launches",
  "support",
]

function searchChannels(query: string, { signal }: { signal: AbortSignal }) {
  return new Promise<{ value: string; label: string }[]>((resolve, reject) => {
    const timer = setTimeout(
      () =>
        resolve(
          channels
            .filter((channel) => channel.includes(query.toLowerCase()))
            .map((channel) => ({ value: channel, label: channel }))
        ),
      600
    )
    signal.addEventListener("abort", () => {
      clearTimeout(timer)
      reject(signal.reason)
    })
  })
}

function Example() {
  return (
    <TriggerMenu
      triggers={[{ char: "#", type: "channel", items: searchChannels }]}
    >
      <Field style={styles.field}>
        <FieldLabel style={styles.label}>Message</FieldLabel>
        <TriggerMenuInput
          placeholder="Type # to link a channel…"
          style={styles.input}
        />
      </Field>
      <TriggerMenuContent style={contentStyle}>
        <TriggerMenuStatus>
          {(state) =>
            state.loading ? (
              <Text style={styles.status}>Loading channels…</Text>
            ) : null
          }
        </TriggerMenuStatus>
        <TriggerMenuEmpty>
          {(state) =>
            state.empty && !state.loading ? (
              <Text style={styles.empty}>
                No channels match “{state.query}”
              </Text>
            ) : null
          }
        </TriggerMenuEmpty>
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
  empty: { padding: 10, fontSize: 14, color: "#71717a" },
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
  status: { padding: 8, fontSize: 12, color: "#71717a" },
})

export { Example }
