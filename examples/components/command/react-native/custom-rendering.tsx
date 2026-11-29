import {
  Command,
  CommandInput,
  CommandItem,
  type CommandItemState,
  CommandItemText,
  CommandList,
} from "@ui-sdk/react-native/command"
import { StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

const pages = ["Composition", "Installation", "Styling"]

function Example() {
  const log = useLog()
  return (
    <Command onAction={(page) => log(`Opened ${page}`)} style={styles.command}>
      <CommandInput
        aria-label="Search docs"
        placeholder="Search docs…"
        style={styles.input}
      />
      <CommandList>
        {pages.map((page) => (
          <CommandItem key={page} value={page} style={itemStyle}>
            {(state) => (
              <>
                <CommandItemText style={styles.itemText}>
                  {(text) =>
                    text.segments.map((segment, index) =>
                      segment.match ? (
                        <Text key={index} style={styles.match}>
                          {segment.text}
                        </Text>
                      ) : (
                        segment.text
                      )
                    )
                  }
                </CommandItemText>
                {state.highlighted && (
                  <Text aria-hidden style={styles.hint}>
                    ↵
                  </Text>
                )}
              </>
            )}
          </CommandItem>
        ))}
      </CommandList>
    </Command>
  )
}

const itemStyle = (
  state: CommandItemState,
  { pressed }: { pressed: boolean }
) => [
  styles.item,
  (state.highlighted || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const styles = StyleSheet.create({
  command: {
    width: 300,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  disabled: { opacity: 0.4 },
  highlighted: { backgroundColor: "#f4f4f5" },
  hint: { marginLeft: "auto", fontSize: 13, color: "#71717a" },
  input: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: "#e4e4e7",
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
  itemText: { fontSize: 16, color: "#18181b" },
  match: { fontWeight: "700" },
})

export { Example }
