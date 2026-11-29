import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import {
  createTokenInputController,
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  TokenInputTokenRemove,
} from "@ui-sdk/react-native/token-input"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

const people = [
  { value: "hollis", label: "Hollis Grant" },
  { value: "ines", label: "Inès Moreau" },
  { value: "kofi", label: "Kofi Mensah" },
]

function Example() {
  const [message] = useState(createTokenInputController)

  return (
    <View style={styles.stack}>
      <Field style={styles.field}>
        <FieldLabel style={styles.label}>Message</FieldLabel>
        <TokenInput
          controller={message}
          renderToken={(token) => (
            <TokenInputToken style={styles.token}>
              <Text>{token.label}</Text>
              <TokenInputTokenRemove style={styles.remove}>
                <Text>×</Text>
              </TokenInputTokenRemove>
            </TokenInputToken>
          )}
        >
          <View style={styles.input}>
            <TokenInputEditor
              placeholder="Mention someone…"
              style={styles.editor}
            />
          </View>
        </TokenInput>
      </Field>
      <View style={styles.actions}>
        {people.map((person) => (
          <Pressable
            key={person.value}
            accessibilityRole="button"
            onPress={() =>
              message.insert({ type: "mention", ...person }, { at: "end" })
            }
            style={styles.action}
          >
            <Text>@{person.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  stack: { alignSelf: "stretch", gap: 16 },
  field: { alignSelf: "stretch", gap: 6 },
  label: { fontSize: 14, fontWeight: "500" },
  input: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    padding: 6,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    borderRadius: 8,
  },
  editor: { flexGrow: 1, minWidth: 120, minHeight: 32, fontSize: 16 },
  token: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 8,
    borderRadius: 6,
    backgroundColor: "#e0e7ff",
  },
  remove: { paddingHorizontal: 8, paddingVertical: 4 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  action: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    borderRadius: 8,
  },
})

export { Example }
