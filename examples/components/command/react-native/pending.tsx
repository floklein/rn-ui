import {
  Command,
  CommandInput,
  CommandItem,
  type CommandItemState,
  CommandList,
} from "@ui-sdk/react-native/command"
import { ActivityIndicator, StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

function Example() {
  const log = useLog()
  return (
    <Command style={styles.command}>
      <CommandInput
        aria-label="Search actions"
        placeholder="Search actions…"
        style={styles.input}
      />
      <CommandList>
        <CommandItem
          value="deploy"
          onSelect={async () => {
            await wait(1200)
            log("Deployed to production")
          }}
          style={itemStyle}
        >
          {(state) => (
            <>
              <Text style={styles.itemText}>Deploy to production</Text>
              {state.pending && <ActivityIndicator style={styles.hint} />}
            </>
          )}
        </CommandItem>
        <CommandItem
          value="sync"
          onSelect={async () => {
            await wait(600)
            log("Couldn't sync: offline")
            throw new Error("Offline")
          }}
          style={itemStyle}
        >
          {(state) => (
            <>
              <Text style={styles.itemText}>Sync with server</Text>
              {state.pending ? (
                <ActivityIndicator style={styles.hint} />
              ) : (
                state.error !== undefined && (
                  <Text style={styles.hint}>Failed, try again</Text>
                )
              )}
            </>
          )}
        </CommandItem>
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
})

export { Example }
