import {
  treeFromPaths,
  Tree,
  TreeGroup,
  TreeItem,
  type TreeItemData,
  TreeItemIndicator,
  TreeItemLabel,
  type TreeItemState,
} from "@ui-sdk/react-native/tree"
import { StyleSheet, View } from "react-native"
import { useLog } from "../../../shared/react/log"

const paths = [
  "src/index.ts",
  "src/lib/format.ts",
  "src/lib/parse.ts",
  "src/routes/home.tsx",
  "src/routes/about.tsx",
  "tests/",
  "package.json",
  "tsconfig.json",
]

const items = treeFromPaths(paths)
const files = new Set(paths.filter((path) => !path.endsWith("/")))

function Items({ items }: { items: TreeItemData[] }) {
  return items.map((item) => (
    <TreeItem
      key={item.value}
      value={item.value}
      label={item.label}
      style={itemStyle}
    >
      {item.children ? (
        <TreeItemIndicator style={styles.indicator}>
          {(state) => (
            <View style={[styles.chevron, state.expanded && styles.open]} />
          )}
        </TreeItemIndicator>
      ) : (
        <View style={styles.indicator} />
      )}
      <TreeItemLabel style={styles.label}>
        {(state) => (state.pending ? `${item.label} (opening)` : item.label)}
      </TreeItemLabel>
      {item.children && (
        <TreeGroup>
          <Items items={item.children} />
        </TreeGroup>
      )}
    </TreeItem>
  ))
}

function Example() {
  const log = useLog()
  return (
    <Tree
      aria-label="Project"
      paths={paths}
      defaultExpanded={["src"]}
      defaultValue="src/index.ts"
      onAction={async (value) => {
        if (!files.has(value)) {
          return
        }
        await new Promise((resolve) => setTimeout(resolve, 600))
        log(`Opened ${value}`)
      }}
      style={styles.tree}
    >
      <Items items={items} />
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
