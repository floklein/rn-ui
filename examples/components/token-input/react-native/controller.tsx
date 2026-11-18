import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import {
  createTokenInputController,
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  type Token,
  type TokenInputTokenState,
  type TokenInputValue,
} from "@ui-sdk/react-native/token-input"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

const draft: TokenInputValue = [
  { type: "file", value: "src/routes.ts", label: "routes.ts" },
  "Compare these",
]

const loadFile = () => new Promise<void>((resolve) => setTimeout(resolve, 800))

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={styles.action}
    >
      <Text>{label}</Text>
    </Pressable>
  )
}

const tokenStyle = (state: TokenInputTokenState) => [
  styles.token,
  state.pending && styles.pending,
]

function Example() {
  const [prompt] = useState(createTokenInputController)
  const firstToken = () =>
    prompt
      .getValue()
      .find((segment): segment is Token => typeof segment !== "string")

  return (
    <View style={styles.stack}>
      <View style={styles.actions}>
        <Action
          label="Attach File"
          onPress={() =>
            prompt.insert(
              { type: "file", value: "package.json", label: "package.json" },
              { at: "end", resolve: loadFile() }
            )
          }
        />
        <Action
          label="Show Path"
          onPress={() => {
            const token = firstToken()
            if (token) {
              prompt.updateToken(token.id!, { label: token.value })
            }
          }}
        />
        <Action
          label="Remove First"
          onPress={() => {
            const token = firstToken()
            if (token) {
              prompt.removeToken(token.id!)
            }
          }}
        />
        <Action label="Undo" onPress={() => prompt.undo()} />
        <Action label="Clear" onPress={() => prompt.clear()} />
      </View>
      <Field style={styles.field}>
        <FieldLabel style={styles.label}>Prompt</FieldLabel>
        <TokenInput
          controller={prompt}
          defaultValue={draft}
          renderToken={(token) => (
            <TokenInputToken style={tokenStyle}>
              <Text>{token.label}</Text>
            </TokenInputToken>
          )}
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
  pending: { opacity: 0.5 },
})

export { Example }
