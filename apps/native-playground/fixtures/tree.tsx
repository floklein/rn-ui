import {
  createTreeController,
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemCheckbox,
  TreeItemIndicator,
  TreeItemLabel,
  type TreeItemState,
} from "@ui-sdk/react-native/tree"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

const controller = createTreeController()

const itemStyle = (state: TreeItemState) => [
  styles.item,
  { paddingLeft: 8 + (state.level - 1) * 20 },
  state.selected && styles.selected,
  state.disabled && styles.disabled,
]

const checkboxStyle = (state: TreeItemState) => [
  styles.checkbox,
  state.checked === true && styles.checked,
  state.checked === "indeterminate" && styles.mixed,
]

function Fixture() {
  const [changes, setChanges] = useState<string[]>([])
  const log = (change: string) => setChanges((current) => [...current, change])
  return (
    <View style={styles.screen}>
      <Tree
        testID="files"
        aria-label="Files"
        controller={controller}
        onValueChange={(value, details) =>
          log(`value=${value}:${details.reason}`)
        }
        onExpandedChange={(expanded, details) =>
          log(`expanded=${expanded.join("+")}:${details.reason}`)
        }
        style={styles.tree}
      >
        <TreeItem testID="src" value="src" style={itemStyle}>
          <TreeItemIndicator testID="src-indicator" style={styles.indicator} />
          <TreeItemLabel>src</TreeItemLabel>
          <TreeGroup testID="src-group">
            <TreeItem testID="index" value="src/index.ts" style={itemStyle}>
              <TreeItemLabel>index.ts</TreeItemLabel>
            </TreeItem>
            <TreeItem testID="lib" value="src/lib" style={itemStyle}>
              <TreeItemIndicator style={styles.indicator} />
              <TreeItemLabel>lib</TreeItemLabel>
              <TreeGroup>
                <TreeItem
                  testID="util"
                  value="src/lib/util.ts"
                  style={itemStyle}
                >
                  <TreeItemLabel>util.ts</TreeItemLabel>
                </TreeItem>
              </TreeGroup>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
        <TreeItem testID="readme" value="README.md" disabled style={itemStyle}>
          <TreeItemLabel>README.md</TreeItemLabel>
        </TreeItem>
      </Tree>
      <Pressable
        testID="expand-all"
        accessibilityRole="button"
        onPress={() => controller.expandAll()}
        style={styles.button}
      >
        <Text>Expand all</Text>
      </Pressable>
      <Tree
        testID="stack"
        aria-label="Stack"
        mode="none"
        checkable
        defaultExpanded={["frontend"]}
        onCheckedChange={(checked) => log(`checked=${checked.join("+")}`)}
        style={styles.tree}
      >
        <TreeItem testID="frontend" value="frontend" style={itemStyle}>
          <TreeItemCheckbox testID="frontend-check" style={checkboxStyle} />
          <TreeItemLabel>Frontend</TreeItemLabel>
          <TreeGroup>
            <TreeItem testID="react" value="react" style={itemStyle}>
              <TreeItemCheckbox testID="react-check" style={checkboxStyle} />
              <TreeItemLabel>React</TreeItemLabel>
            </TreeItem>
            <TreeItem testID="vue" value="vue" style={itemStyle}>
              <TreeItemCheckbox style={checkboxStyle} />
              <TreeItemLabel>Vue</TreeItemLabel>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
      </Tree>
      {changes.length > 0 && <Text testID="changes">{changes.join(" ")}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  button: { padding: 10, borderWidth: 1, borderRadius: 8, minHeight: 44 },
  checkbox: {
    width: 28,
    height: 28,
    marginRight: 8,
    borderWidth: 1.5,
    borderRadius: 6,
    borderColor: "#71717a",
  },
  checked: { backgroundColor: "#18181b" },
  disabled: { opacity: 0.4 },
  indicator: {
    width: 28,
    height: 28,
    marginRight: 8,
    borderRadius: 14,
    backgroundColor: "#d4d4d8",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingRight: 12,
  },
  mixed: { backgroundColor: "#a1a1aa" },
  screen: { padding: 16, gap: 12 },
  selected: { backgroundColor: "#f4f4f5" },
  tree: { borderWidth: 1, borderRadius: 8, borderColor: "#d4d4d8" },
})

export { Fixture }
