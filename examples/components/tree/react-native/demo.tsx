import {
  Tree,
  TreeGroup,
  TreeItem,
  type TreeItemData,
  TreeItemIndicator,
  TreeItemLabel,
  type TreeItemState,
} from "@ui-sdk/react-native/tree"
import { StyleSheet, View } from "react-native"

const files: TreeItemData[] = [
  {
    value: "app",
    label: "app",
    children: [
      { value: "app/layout.tsx", label: "layout.tsx" },
      { value: "app/page.tsx", label: "page.tsx" },
      {
        value: "app/settings",
        label: "settings",
        children: [{ value: "app/settings/page.tsx", label: "page.tsx" }],
      },
    ],
  },
  {
    value: "components",
    label: "components",
    children: [
      { value: "components/button.tsx", label: "button.tsx" },
      { value: "components/card.tsx", label: "card.tsx" },
    ],
  },
  { value: "components.json", label: "components.json" },
  { value: "package.json", label: "package.json" },
  { value: "README.md", label: "README.md" },
]

function Items({ items }: { items: TreeItemData[] }) {
  return items.map((item) => (
    <TreeItem key={item.value} value={item.value} style={itemStyle}>
      {item.children ? (
        <TreeItemIndicator style={styles.indicator}>
          {(state) => (
            <View style={[styles.chevron, state.expanded && styles.open]} />
          )}
        </TreeItemIndicator>
      ) : (
        <View style={styles.indicator} />
      )}
      <TreeItemLabel style={styles.label}>{item.label}</TreeItemLabel>
      {item.children && (
        <TreeGroup>
          <Items items={item.children} />
        </TreeGroup>
      )}
    </TreeItem>
  ))
}

function Example() {
  return (
    <Tree
      aria-label="Files"
      defaultExpanded={["app"]}
      defaultValue="app/page.tsx"
      style={styles.tree}
    >
      <Items items={files} />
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
