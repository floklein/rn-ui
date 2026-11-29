import { useAsyncOptions } from "@ui-sdk/react-native/async-options"
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  type CommandItemState,
  CommandList,
  CommandStatus,
} from "@ui-sdk/react-native/command"
import { StyleSheet, Text } from "react-native"

function searchIssues(query: string, { signal }: { signal: AbortSignal }) {
  const issues = [
    "Fix login redirect",
    "Dark mode flicker",
    "Add billing page",
    "Search is slow",
    "Update dependencies",
    "Crash on upload",
    "Export to CSV",
    "Keyboard shortcuts help",
  ]
  return new Promise<{ value: string; label: string }[]>((resolve, reject) => {
    const timer = setTimeout(() => {
      const needle = query.trim().toLowerCase()
      resolve(
        issues
          .filter((issue) => issue.toLowerCase().includes(needle))
          .map((issue) => ({
            value: issue.toLowerCase().replaceAll(" ", "-"),
            label: issue,
          }))
      )
    }, 400)
    signal.addEventListener("abort", () => {
      clearTimeout(timer)
      reject(signal.reason)
    })
  })
}

function Example() {
  const issues = useAsyncOptions(searchIssues, {
    debounce: 250,
    immediate: true,
  })
  return (
    <Command
      filter={false}
      status={issues.status}
      onQueryChange={(query) => issues.setQuery(query)}
      onLoadMore={issues.loadMore}
      style={styles.command}
    >
      <CommandInput
        aria-label="Search issues"
        placeholder="Search issues…"
        style={styles.input}
      />
      <CommandStatus>
        {(state) => (
          <Text style={styles.empty}>
            {state.loading
              ? "Searching…"
              : `${state.count} ${state.count === 1 ? "issue" : "issues"}`}
          </Text>
        )}
      </CommandStatus>
      <CommandEmpty>
        {(state) =>
          state.empty && !state.loading ? (
            <Text style={styles.empty}>No issues match “{state.query}”.</Text>
          ) : null
        }
      </CommandEmpty>
      <CommandList>
        {issues.items.map((issue) => (
          <CommandItem
            key={issue.value}
            value={issue.value}
            label={issue.label}
            style={itemStyle}
          >
            <Text style={styles.itemText}>{issue.label}</Text>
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
  empty: { padding: 10, fontSize: 14, color: "#71717a" },
  highlighted: { backgroundColor: "#f4f4f5" },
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
