import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  type ComboboxItemState,
  ComboboxLabel,
  ComboboxList,
  type ComboboxPlacementState,
  ComboboxTrigger,
} from "@ui-sdk/react-native/combobox"
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native"

const users = [
  { id: 1, name: "Hollis Grant", username: "hollis", role: "Owner" },
  { id: 2, name: "Inès Moreau", username: "ines", role: "Admin" },
  { id: 3, name: "Kofi Mensah", username: "kofi", role: "Member" },
  { id: 4, name: "Wren Takahashi", username: "wren", role: "Member" },
  { id: 5, name: "Tomasz Wójcik", username: "tomasz", role: "Guest" },
]

function Example() {
  return (
    <Combobox>
      <View style={styles.field}>
        <ComboboxLabel style={styles.label}>Assignee</ComboboxLabel>
        <View style={styles.row}>
          <ComboboxInput
            placeholder="Search people…"
            render={(props) => (
              <View style={styles.search}>
                <Text aria-hidden style={styles.chevron}>
                  ⌕
                </Text>
                <TextInput {...props} />
              </View>
            )}
            style={styles.searchInput}
          />
          <ComboboxTrigger aria-label="Show people" style={styles.trigger}>
            {(state) => (
              <Text aria-hidden style={styles.chevron}>
                {state.open ? "▴" : "▾"}
              </Text>
            )}
          </ComboboxTrigger>
        </View>
      </View>
      <ComboboxContent style={contentStyle}>
        <ComboboxEmpty>
          <Text style={styles.empty}>No one by that name.</Text>
        </ComboboxEmpty>
        <ScrollView keyboardShouldPersistTaps="handled">
          <ComboboxList>
            {users.map((user) => (
              <ComboboxItem
                key={user.id}
                value={user.username}
                label={user.name}
                keywords={[user.username]}
                style={itemStyle}
              >
                {(state) => (
                  <>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {user.name.slice(0, 1)}
                      </Text>
                    </View>
                    <View style={styles.grow}>
                      <Text style={styles.itemText}>{user.name}</Text>
                      <Text style={styles.hint}>@{user.username}</Text>
                    </View>
                    {state.selected ? (
                      <View style={styles.check} />
                    ) : state.highlighted ? (
                      <Text style={styles.kbd}>return</Text>
                    ) : null}
                  </>
                )}
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ScrollView>
      </ComboboxContent>
    </Combobox>
  )
}

const itemStyle = (
  state: ComboboxItemState,
  { pressed }: { pressed: boolean }
) => [
  styles.item,
  (state.highlighted || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const contentStyle = (state: ComboboxPlacementState) => [
  styles.content,
  { maxHeight: Math.min(280, state.availableHeight ?? 280) },
]

const styles = StyleSheet.create({
  badge: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: "#e4e4e7",
  },
  badgeText: { fontSize: 13, fontWeight: "600" },
  check: {
    width: 6,
    height: 11,
    marginTop: -2,
    marginRight: 4,
    borderColor: "#18181b",
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: "45deg" }],
  },
  chevron: { fontSize: 12, color: "#71717a" },
  content: {
    width: 260,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  disabled: { opacity: 0.4 },
  empty: { padding: 10, fontSize: 14, color: "#71717a" },
  field: { width: 260, gap: 6 },
  grow: { flex: 1 },
  highlighted: { backgroundColor: "#f4f4f5" },
  hint: { fontSize: 13, color: "#71717a" },
  item: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
  },
  itemText: { fontSize: 16 },
  kbd: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderRadius: 4,
    borderColor: "#d4d4d8",
    fontSize: 12,
    color: "#71717a",
  },
  label: { fontSize: 14, fontWeight: "500" },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  search: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
    backgroundColor: "#ffffff",
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 16, color: "#18181b" },
  trigger: {
    alignItems: "center",
    justifyContent: "center",
    width: 40,
    height: 40,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
  },
})

export { Example }
