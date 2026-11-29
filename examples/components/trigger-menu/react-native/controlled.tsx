import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuInput,
  type TriggerMenuPlacementState,
} from "@ui-sdk/react-native/trigger-menu"
import { useState } from "react"
import { StyleSheet } from "react-native"
import { useLog } from "../../../shared/react/log"

const people = [
  { value: "hollis", label: "Hollis Grant" },
  { value: "ines", label: "Inès Moreau" },
  { value: "kofi", label: "Kofi Mensah" },
  { value: "wren", label: "Wren Takahashi" },
  { value: "tomasz", label: "Tomasz Wójcik" },
]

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
    ],
  },
]

function Example() {
  const log = useLog()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")
  return (
    <TriggerMenu
      triggers={[
        { char: "@", items: people },
        { char: "/", boundary: "start", items: commands },
      ]}
      open={open}
      onOpenChange={(next, details) => {
        setOpen(next)
        log(`${next ? "Opening" : "Closing"} (${details.reason})`)
      }}
      onOpenChangeComplete={(next) => log(next ? "Open" : "Closed")}
      onQueryChange={(query, details) =>
        log(
          `Query “${query}”${details.argument ? ` for ${details.argument}` : ""}`
        )
      }
    >
      <Field style={styles.field}>
        <FieldLabel style={styles.label}>Message</FieldLabel>
        <TriggerMenuInput
          value={text}
          onChangeText={setText}
          placeholder="Type @ or /…"
          style={styles.input}
        />
      </Field>
      <TriggerMenuContent style={contentStyle} />
    </TriggerMenu>
  )
}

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
  field: { width: 300, gap: 6 },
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
