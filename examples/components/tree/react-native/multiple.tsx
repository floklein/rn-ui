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
import { useLog } from "../../../shared/react/log"

const items: TreeItemData[] = [
  {
    value: "inbox",
    label: "Inbox",
    children: [
      { value: "updates", label: "Updates" },
      { value: "forums", label: "Forums" },
      { value: "promotions", label: "Promotions" },
    ],
  },
  {
    value: "projects",
    label: "Projects",
    children: [
      { value: "website", label: "Website" },
      { value: "mobile", label: "Mobile app" },
    ],
  },
  { value: "archive", label: "Archive" },
  { value: "trash", label: "Trash" },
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
  const log = useLog()
  return (
    <Tree
      aria-label="Folders"
      items={items}
      mode="multiple"
      defaultValue={["updates", "website"]}
      onValueChange={(value) =>
        log(`${value.length} selected: ${value.join(", ")}`)
      }
      defaultExpanded={["inbox", "projects"]}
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
