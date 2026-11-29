import {
  Tree,
  TreeItem,
  type TreeItemData,
  TreeItemIndicator,
  TreeItemLabel,
  type TreeItemState,
  visibleTreeRows,
} from "@ui-sdk/react-native/tree"
import { useMemo, useState } from "react"
import { FlatList, StyleSheet, View } from "react-native"

const items: TreeItemData[] = Array.from({ length: 100 }, (_, folder) => ({
  value: `folder-${folder + 1}`,
  label: `Folder ${folder + 1}`,
  children: Array.from({ length: 100 }, (_, file) => ({
    value: `folder-${folder + 1}/file-${file + 1}`,
    label: `File ${file + 1}.txt`,
  })),
}))

function Example() {
  const [expanded, setExpanded] = useState(["folder-1"])
  const rows = useMemo(() => visibleTreeRows(items, expanded), [expanded])
  return (
    <Tree
      aria-label="Archive"
      items={items}
      expanded={expanded}
      onExpandedChange={setExpanded}
      style={styles.tree}
    >
      <FlatList
        data={rows}
        keyExtractor={({ item }) => item.value}
        renderItem={({ item: { item } }) => (
          <TreeItem value={item.value} style={itemStyle}>
            {item.children ? (
              <TreeItemIndicator style={styles.indicator}>
                {(state) => (
                  <View
                    style={[styles.chevron, state.expanded && styles.open]}
                  />
                )}
              </TreeItemIndicator>
            ) : (
              <View style={styles.indicator} />
            )}
            <TreeItemLabel style={styles.label}>{item.label}</TreeItemLabel>
          </TreeItem>
        )}
      />
    </Tree>
  )
}

const itemStyle = (
  state: TreeItemState,
  { pressed, focused }: { pressed: boolean; focused: boolean }
) => [
  styles.item,
  { paddingLeft: 4 + (state.level - 1) * 20 },
  (pressed || focused) && styles.pressed,
  state.selected && styles.selected,
]

const styles = StyleSheet.create({
  chevron: {
    width: 8,
    height: 8,
    borderColor: "#71717a",
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: "-45deg" }],
  },
  indicator: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingRight: 10,
    paddingVertical: 10,
    borderRadius: 8,
  },
  label: { fontSize: 16, color: "#18181b" },
  open: { transform: [{ rotate: "45deg" }] },
  pressed: { backgroundColor: "#f4f4f5" },
  selected: { backgroundColor: "#e4e4e7" },
  tree: {
    width: 300,
    height: 320,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
})

export { Example }
