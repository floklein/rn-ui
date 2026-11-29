import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemCheckbox,
  type TreeItemData,
  TreeItemIndicator,
  TreeItemLabel,
  type TreeItemState,
} from "@ui-sdk/react-native/tree"
import { StyleSheet, View } from "react-native"
import { useLog } from "../../../shared/react/log"

const items: TreeItemData[] = [
  {
    value: "frontend",
    label: "Frontend",
    children: [
      { value: "react", label: "React" },
      { value: "vue", label: "Vue" },
      { value: "svelte", label: "Svelte" },
    ],
  },
  {
    value: "backend",
    label: "Backend",
    children: [
      { value: "node", label: "Node" },
      {
        value: "databases",
        label: "Databases",
        children: [
          { value: "postgres", label: "Postgres" },
          { value: "sqlite", label: "SQLite" },
        ],
      },
    ],
  },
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
      <TreeItemCheckbox style={checkboxStyle}>
        {(state) =>
          state.checked === "indeterminate" ? (
            <View style={styles.dash} />
          ) : (
            state.checked && <View style={styles.check} />
          )
        }
      </TreeItemCheckbox>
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
  const log = useLog()
  return (
    <Tree
      aria-label="Stack"
      items={items}
      checkable
      mode="none"
      checkStrategy="trunk"
      defaultChecked={["react", "postgres"]}
      onCheckedChange={(checked) =>
        log(`Checked ${checked.join(", ") || "nothing"}`)
      }
      defaultExpanded={["frontend", "backend", "databases"]}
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

const checkboxStyle = (state: TreeItemState) => [
  styles.checkbox,
  state.checked !== false && styles.checked,
]

const styles = StyleSheet.create({
  check: {
    width: 6,
    height: 11,
    marginTop: -2,
    borderColor: "#ffffff",
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: "45deg" }],
  },
  checkbox: {
    width: 22,
    height: 22,
    marginRight: 6,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderRadius: 6,
    borderColor: "#a1a1aa",
  },
  checked: { borderColor: "#18181b", backgroundColor: "#18181b" },
  chevron: {
    width: 8,
    height: 8,
    borderColor: "#71717a",
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: "-45deg" }],
  },
  dash: { width: 10, height: 2, backgroundColor: "#ffffff" },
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
