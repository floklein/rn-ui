import {
  createTokenInputController,
  toText,
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  TokenInputTokenRemove,
  type TokenInputTokenState,
  type TokenInputValue,
} from "@ui-sdk/react-native/token-input"
import { useEffect, useRef, useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { useLog } from "../../../shared/react/log"

const loadFile = () => new Promise<void>((resolve) => setTimeout(resolve, 800))

const tokenStyle = (state: TokenInputTokenState) => [
  styles.token,
  state.pending && styles.pending,
]

function Example() {
  const log = useLog()
  const [prompt] = useState(createTokenInputController)
  const [running, setRunning] = useState(false)
  const sendTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(sendTimer.current), [])

  function send(value: TokenInputValue) {
    if (running || !prompt.getLabel().trim()) {
      return
    }
    setRunning(true)
    sendTimer.current = setTimeout(() => {
      log(`Sent ${toText(value)}`)
      prompt.clear()
      setRunning(false)
    }, 1500)
  }

  return (
    <TokenInput
      controller={prompt}
      onSubmit={send}
      renderToken={(token) => (
        <TokenInputToken style={tokenStyle}>
          <Text>{token.label}</Text>
          <TokenInputTokenRemove style={styles.remove}>
            <Text>×</Text>
          </TokenInputTokenRemove>
        </TokenInputToken>
      )}
    >
      <View style={styles.card}>
        <View style={styles.input}>
          <TokenInputEditor
            aria-label="Prompt"
            placeholder="Ask anything"
            submitBehavior="submit"
            returnKeyType="send"
            style={styles.editor}
          />
        </View>
        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              prompt.insert(
                { type: "file", value: "README.md", label: "README.md" },
                { at: "end", resolve: loadFile() }
              )
            }
            style={styles.action}
          >
            <Text>Attach README</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            aria-label={running ? "Running" : "Send"}
            disabled={running}
            onPress={() => send(prompt.getValue())}
            style={[styles.action, styles.send]}
          >
            <Text style={styles.sendText}>{running ? "…" : "↑"}</Text>
          </Pressable>
        </View>
      </View>
    </TokenInput>
  )
}

const styles = StyleSheet.create({
  card: {
    alignSelf: "stretch",
    gap: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    borderRadius: 12,
  },
  input: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  editor: { flexGrow: 1, minWidth: 120, minHeight: 44, fontSize: 16 },
  token: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 8,
    borderRadius: 6,
    backgroundColor: "#e0e7ff",
  },
  pending: { opacity: 0.5 },
  remove: { paddingHorizontal: 8, paddingVertical: 4 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  action: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    borderRadius: 8,
  },
  send: { borderRadius: 22, backgroundColor: "#18181b" },
  sendText: { color: "#ffffff", fontWeight: "600" },
})

export { Example }
