import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuHint,
  TriggerMenuInput,
  type TriggerMenuPlacementState,
} from "@ui-sdk/react-native/trigger-menu"
import { StyleSheet, View } from "react-native"
import { useLog } from "../../../shared/react/log"

const commands = [
  {
    value: "status",
    label: "status",
    arguments: [
      {
        name: "status",
        hint: "<status>",
        required: true,
        items: ["available", "busy", "away"],
      },
      {
        name: "until",
        hint: "[until]",
        items: ["30m", "1h", "4h", "today"],
        allowCustomValue: false,
      },
    ],
  },
  {
    value: "search",
    label: "search",
    arguments: [{ name: "query", hint: "<query>", required: true }],
  },
  { value: "away", label: "away", after: "submit" as const },
  { value: "clear", label: "clear" },
]

function Example() {
  const log = useLog()
  return (
    <TriggerMenu
      triggers={[
        { char: "/", boundary: "start", type: "command", items: commands },
      ]}
      onSelect={(value, details) =>
        log(
          ["Chose", `/${value}`, ...Object.values(details.arguments)].join(" ")
        )
      }
    >
      <View style={styles.stack}>
        <Field style={styles.field}>
          <FieldLabel style={styles.label}>Message</FieldLabel>
          <TriggerMenuInput
            multiline={false}
            placeholder="Type / for commands…"
            onSubmit={(text) => log(`Sent ${text}`)}
            style={styles.input}
          />
        </Field>
        <TriggerMenuHint style={styles.hint} />
      </View>
      <TriggerMenuContent style={contentStyle} />
    </TriggerMenu>
  )
}

const contentStyle = (state: TriggerMenuPlacementState) => [
  styles.content,
  { maxHeight: Math.min(240, state.availableHeight ?? 240) },
]

const styles = StyleSheet.create({
  stack: { gap: 8 },
  content: {
    width: 260,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  field: { width: 300, gap: 6 },
  hint: { fontSize: 14, color: "#71717a" },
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
  label: { fontSize: 14, fontWeight: "500" },
})

export { Example }
