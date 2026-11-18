import {
  Command,
  CommandInput,
  CommandItem,
  type CommandItemState,
  CommandList,
} from "@ui-sdk/react-native/command"
import { useRef } from "react"
import { FlatList, StyleSheet, Text } from "react-native"

const commands = Array.from({ length: 10_000 }, (_, index) => ({
  value: `command-${index + 1}`,
  label: `Command ${index + 1}`,
}))

const row = 44

function Example() {
  const list = useRef<FlatList<(typeof commands)[number]>>(null)
  return (
    <Command
      items={commands}
      onValueChange={(_, { index }) => {
        if (index >= 0) {
          list.current?.scrollToIndex({ index, viewPosition: 0.5 })
        }
      }}
      style={styles.command}
    >
      <CommandInput
        aria-label="Search 10,000 commands"
        placeholder="Search 10,000 commands…"
        style={styles.input}
      />
      <CommandList style={styles.list}>
        {(state) => (
          <FlatList
            ref={list}
            data={state.items as typeof commands}
            keyExtractor={(item) => item.value}
            getItemLayout={(_, index) => ({
              length: row,
              offset: row * index,
              index,
            })}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item, index }) => (
              <CommandItem
                value={item.value}
                label={item.label}
                index={index}
                style={itemStyle}
              >
                <Text style={styles.itemText}>{item.label}</Text>
              </CommandItem>
            )}
          />
        )}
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
  list: { height: 264 },
})

export { Example }
