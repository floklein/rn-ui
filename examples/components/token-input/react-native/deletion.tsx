import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import {
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  type TokenDeletion,
  type TokenInputTokenState,
  type TokenInputValue,
} from "@ui-sdk/react-native/token-input"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { useLog } from "../../../shared/react/log"

const modes: { value: TokenDeletion; label: string }[] = [
  { value: "whole", label: "Whole" },
  { value: "select", label: "Select" },
  { value: "revert", label: "Revert" },
]

const draft: TokenInputValue = [
  { type: "file", value: "README.md", label: "README.md" },
  {
    type: "file",
    value: "src/routes.ts",
    label: "routes.ts",
    data: { trigger: "@" },
  },
]

const tokenStyle = (state: TokenInputTokenState) => [
  styles.token,
  state.selected && styles.selected,
]

function Example() {
  const log = useLog()
  const [deletion, setDeletion] = useState<TokenDeletion>("whole")

  return (
    <View style={styles.stack}>
      <View accessibilityLabel="Backspace" style={styles.actions}>
        {modes.map((mode) => (
          <Pressable
            key={mode.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: deletion === mode.value }}
            onPress={() => setDeletion(mode.value)}
            style={[styles.action, deletion === mode.value && styles.checked]}
          >
            <Text>{mode.label}</Text>
          </Pressable>
        ))}
      </View>
      <Field style={styles.field}>
        <FieldLabel style={styles.label}>Prompt</FieldLabel>
        <TokenInput
          tokenDeletion={deletion}
          defaultValue={draft}
          renderToken={(token) => (
            <TokenInputToken style={tokenStyle}>
              <Text>{token.label}</Text>
            </TokenInputToken>
          )}
          onValueChange={(value, details) => {
            for (const token of details.removed) {
              log(`Removed ${token.label} (${deletion})`)
            }
          }}
        >
          <View style={styles.input}>
            <TokenInputEditor style={styles.editor} />
          </View>
        </TokenInput>
      </Field>
    </View>
  )
}

const styles = StyleSheet.create({
  stack: { alignSelf: "stretch", gap: 16 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  action: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    borderRadius: 8,
  },
  checked: { borderColor: "#4f46e5", backgroundColor: "#eef2ff" },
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
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "#e0e7ff",
  },
  selected: { backgroundColor: "#a5b4fc" },
})

export { Example }
