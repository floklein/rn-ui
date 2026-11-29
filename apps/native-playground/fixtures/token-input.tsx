import {
  createTokenInputController,
  TokenInput,
  TokenInputEditor,
  type TokenInputOptions,
  TokenInputToken,
  TokenInputTokenRemove,
  type TokenInputValue,
} from "@ui-sdk/react-native/token-input"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

type Change = NonNullable<TokenInputOptions["onValueChange"]>

const mention = (value: string, label: string) => ({
  type: "mention",
  value,
  label,
})

const shown = (value: TokenInputValue) =>
  value
    .map((segment) =>
      typeof segment === "string" ? segment : `[${segment.label}]`
    )
    .join("")

const recipients: TokenInputValue = [
  mention("ada", "Ada"),
  mention("lin", "Lin"),
]

function Fixture() {
  const [to] = useState(createTokenInputController)
  const [changes, setChanges] = useState<string[]>([])
  const changed: Change = (value, details) =>
    setChanges((current) => [
      ...current,
      `value:${shown(value)}:${details.reason}:${details.source}`,
    ])

  return (
    <View style={styles.fixture}>
      <Text testID="changes">{changes.slice(-2).join(" ") || "none"}</Text>
      <TokenInput
        controller={to}
        defaultValue={recipients}
        onValueChange={changed}
        onSubmit={(value) =>
          setChanges((current) => [...current, `submit:${shown(value)}`])
        }
        renderToken={(token) => (
          <TokenInputToken testID={`token-${token.value}`} style={styles.token}>
            <Text>{token.label}</Text>
            <TokenInputTokenRemove style={styles.remove}>
              <Text>×</Text>
            </TokenInputTokenRemove>
          </TokenInputToken>
        )}
      >
        <View style={styles.input}>
          <TokenInputEditor testID="to" aria-label="To" style={styles.editor} />
        </View>
      </TokenInput>
      <TokenInput
        disabled
        defaultValue={[mention("kofi", "Kofi")]}
        renderToken={(token) => (
          <TokenInputToken style={[styles.token, styles.locked]}>
            <Text>{token.label}</Text>
          </TokenInputToken>
        )}
      >
        <View style={styles.input}>
          <TokenInputEditor
            testID="locked"
            aria-label="Locked"
            style={styles.editor}
          />
        </View>
      </TokenInput>
      <View style={styles.actions}>
        <Pressable
          testID="add-wren"
          accessibilityRole="button"
          onPress={() => to.insert(mention("wren", "Wren"), { at: "end" })}
          style={styles.action}
        >
          <Text>Add Wren</Text>
        </Pressable>
        <Pressable
          testID="focus-to"
          accessibilityRole="button"
          onPress={() => to.focus()}
          style={styles.action}
        >
          <Text>Edit</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  fixture: { alignSelf: "stretch", paddingHorizontal: 16, gap: 12 },
  input: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    padding: 4,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    borderRadius: 8,
  },
  editor: { flexGrow: 1, minWidth: 120, height: 44, fontSize: 16 },
  token: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingLeft: 8,
    borderRadius: 6,
    backgroundColor: "#e0e7ff",
  },
  locked: { minWidth: 44, paddingRight: 8 },
  remove: { alignSelf: "stretch", justifyContent: "center", width: 36 },
  actions: { flexDirection: "row", gap: 8 },
  action: {
    justifyContent: "center",
    minWidth: 44,
    minHeight: 44,
    padding: 8,
    borderRadius: 6,
    backgroundColor: "#f4f4f5",
  },
})

export { Fixture }
