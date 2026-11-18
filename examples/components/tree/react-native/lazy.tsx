import { useState } from "react"
import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
  type TreeItemState,
} from "@ui-sdk/react-native/tree"
import { ActivityIndicator, StyleSheet, Text, View } from "react-native"

type Node = { value: string; label: string; branch?: boolean }

const top: Node[] = [
  { value: "users", label: "users", branch: true },
  { value: "orders", label: "orders", branch: true },
  { value: "archive", label: "archive", branch: true },
]

let archiveAsked = false
async function fetchChildren(value: string, signal: AbortSignal) {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, 800)
    signal.addEventListener(
      "abort",
      () => (clearTimeout(timer), reject(signal.reason))
    )
  })
  if (value === "archive" && !archiveAsked) {
    archiveAsked = true
    throw new Error("Network error")
  }
  return Array.from({ length: 3 }, (_, index) => ({
    value: `${value}/${index + 1}`,
    label: `${value.slice(0, -1)}_${index + 1}.json`,
  }))
}

function Items({
  items,
  loaded,
}: {
  items: Node[]
  loaded: Record<string, Node[]>
}) {
  return items.map((item) => (
    <TreeItem
      key={item.value}
      value={item.value}
      branch={item.branch}
      style={itemStyle}
    >
      {item.branch ? (
        <TreeItemIndicator style={styles.indicator}>
          {(state) =>
            state.loading ? (
              <ActivityIndicator size="small" />
            ) : state.failed ? (
              <Text style={styles.retry}>↻</Text>
            ) : (
              <View style={[styles.chevron, state.expanded && styles.open]} />
            )
          }
        </TreeItemIndicator>
      ) : (
        <View style={styles.indicator} />
      )}
      <TreeItemLabel style={styles.label}>{item.label}</TreeItemLabel>
      {loaded[item.value] && (
        <TreeGroup>
          <Items items={loaded[item.value]} loaded={loaded} />
        </TreeGroup>
      )}
    </TreeItem>
  ))
}

function Example() {
  const [loaded, setLoaded] = useState<Record<string, Node[]>>({})
  return (
    <Tree
      aria-label="Database"
      loadChildren={async (value, { signal }) => {
        const children = await fetchChildren(value, signal)
        setLoaded((loaded) => ({ ...loaded, [value]: children }))
      }}
      announcement={({ type, label }) =>
        ({
          expanded: "Expanded",
          collapsed: "Collapsed",
          loading: `Loading ${label}`,
          "load-failed": `${label} didn't load. Try again.`,
        })[type]
      }
      style={styles.tree}
    >
      <Items items={top} loaded={loaded} />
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
  (state.selected || state.current) && styles.selected,
  state.disabled && styles.disabled,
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
  disabled: { opacity: 0.4 },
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
  retry: { fontSize: 16, color: "#b91c1c" },
  selected: { backgroundColor: "#e4e4e7" },
  tree: {
    width: 300,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
})

export { Example }
