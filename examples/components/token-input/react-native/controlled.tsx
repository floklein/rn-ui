import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import {
  toText,
  TokenInput,
  TokenInputEditor,
  type TokenInputValue,
} from "@ui-sdk/react-native/token-input"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { useLog } from "../../../shared/react/log"

const routes = { type: "file", value: "src/routes.ts", label: "routes.ts" }

const draft: TokenInputValue = [routes, "Explain this in two sentences."]

function Example() {
  const log = useLog()
  const [value, setValue] = useState<TokenInputValue>(draft)

  return (
    <View style={styles.stack}>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setValue(draft)}
          style={styles.action}
        >
          <Text>Reset</Text>
        </Pressable>
      </View>
      <Field style={styles.field}>
        <FieldLabel style={styles.label}>Prompt</FieldLabel>
        <TokenInput
          value={value}
          onValueChange={(next, details) => {
            setValue(next)
            const removed = details.removed
              .map((token) => token.label)
              .join(", ")
            log(
              `${toText(next)} (${details.reason}${removed ? `, removed ${removed}` : ""})`
            )
          }}
          history={{ limit: 50, groupDelay: 1000 }}
          getTokenDescription={(token) =>
            token.type === "file" ? "attached file" : token.type
          }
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
})

export { Example }
