import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import {
  fromText,
  toText,
  TokenInput,
  TokenInputEditor,
  type TokenCodec,
} from "@ui-sdk/react-native/token-input"
import { StyleSheet, View } from "react-native"
import { useLog } from "../../../shared/react/log"

const chat: TokenCodec = {
  format: (token) => `<@${token.value}>`,
  parse: (text) =>
    text.split(/(<@[\w.-]+>)/).map((part) => {
      const id = /^<@([\w.-]+)>$/.exec(part)?.[1]
      return id ? { type: "mention", value: id, label: `@${id}` } : part
    }),
}

const draft = fromText("<@hollis> <@ines> Can you check the launch?", chat)

function Example() {
  const log = useLog()

  return (
    <Field style={styles.field}>
      <FieldLabel style={styles.label}>Message</FieldLabel>
      <TokenInput
        codec={chat}
        defaultValue={draft}
        onValueChange={(value) => log(toText(value, chat))}
      >
        <View style={styles.input}>
          <TokenInputEditor style={styles.editor} />
        </View>
      </TokenInput>
    </Field>
  )
}

const styles = StyleSheet.create({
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
