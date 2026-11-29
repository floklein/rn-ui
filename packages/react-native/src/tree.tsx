import {
  treeFromPaths,
  type TreeGroupProps,
  type TreeGroupState,
  type TreeItemData,
  type TreeItemProps,
  type TreeItemState,
  type TreeMode,
  type TreeOptions,
  type TreePrimitive,
  type TreeState,
  tree,
} from "@ui-sdk/core/tree"
import { expandTreeItem, focusTreeItem, treeNative } from "@ui-sdk/core/native"
import { withSource } from "@ui-sdk/core/renderer"
import * as React from "react"
import {
  type AccessibilityActionEvent,
  Pressable,
  Text,
  View,
} from "react-native"
import { carry } from "./carried-context"
import { itemLabel, notLabel } from "./children"
import { mergeProps } from "./render-element"
import {
  createParts,
  type PartProps,
  type Parts,
  useHandle,
  usePart,
  usePrimitive,
} from "./use-primitive"

type TreeParts = Parts<
  TreePrimitive,
  {
    label: typeof Text
    indicator: typeof Pressable
    checkbox: typeof Pressable
  }
>

const parts: TreeParts = createParts(
  tree,
  { label: Text, indicator: Pressable, checkbox: Pressable },
  treeNative
)

// The item the items in a group belong to.
const ItemContext = carry("TreeItem", React.createContext<string | null>(null))

type Clashing = "value" | "defaultValue" | "defaultChecked" | "onChange"

/**
 * The props of `Tree`.
 * @experimental
 */
type TreeProps<Mode extends TreeMode = "single"> = Omit<
  PartProps<typeof View, TreeState>,
  Clashing | keyof TreeOptions
> &
  Omit<TreeOptions<Mode>, "hiddenUntilFound"> & {
    hiddenUntilFound?: never
  }

/**
 * A tree of items that expand and collapse, in a `View`. Each item is its
 * own accessible element, reached by swiping, and its group renders after
 * it, outside it.
 * @experimental
 */
function Tree<Mode extends TreeMode = "single">({
  items,
  paths,
  mode,
  value,
  defaultValue,
  onValueChange,
  activation,
  expanded,
  defaultExpanded,
  onExpandedChange,
  expandOnPress,
  checkable,
  checked,
  defaultChecked,
  onCheckedChange,
  checkStrategy,
  onAction,
  pendingAnnouncement,
  loadChildren,
  current,
  onHighlight,
  disabled,
  focusableWhenDisabled,
  keepMounted,
  announcement,
  controller,
  debug,
  children,
  ...props
}: TreeProps<Mode>) {
  const handle = usePrimitive(
    tree,
    {
      items,
      paths,
      mode,
      value,
      defaultValue,
      onValueChange,
      activation,
      expanded,
      defaultExpanded,
      onExpandedChange,
      expandOnPress,
      checkable,
      checked,
      defaultChecked,
      onCheckedChange,
      checkStrategy,
      onAction,
      pendingAnnouncement,
      loadChildren,
      current,
      onHighlight,
      disabled,
      focusableWhenDisabled,
      keepMounted,
      announcement,
      controller,
      debug,
    } as TreeOptions,
    treeNative
  )
  const data = React.useMemo(
    () => items ?? (paths && treeFromPaths(paths)),
    [items, paths]
  )
  const content = children ?? (data && <TreeItems items={data} />)
  return (
    <ItemContext value={null}>
      {usePart(
        handle,
        "root",
        {},
        { ...props, children: content } as Record<string, unknown>,
        View
      )}
    </ItemContext>
  )
}

type ItemPartProps = Omit<
  PartProps<typeof Pressable, TreeItemState>,
  Clashing
> &
  Omit<TreeItemProps, "parent">

/**
 * An item: a `Pressable` for its row, with its text in a `TreeItemLabel`.
 * Its `TreeGroup`, a direct child, makes it a branch and renders after the
 * row, outside it. Set `branch` for one whose children load later.
 * @experimental
 */
function TreeItem({
  value,
  branch,
  disabled,
  label,
  children,
  ...props
}: ItemPartProps) {
  const handle = useHandle(tree)
  const parent = React.useContext(ItemContext)
  const nodes =
    typeof children === "function" ? [] : React.Children.toArray(children)
  const groups = nodes.filter(
    (node) => React.isValidElement(node) && node.type === TreeGroup
  )
  const row =
    typeof children === "function"
      ? children
      : nodes.filter((node) => !groups.includes(node))
  const item = {
    value,
    parent,
    branch: branch ?? (groups.length > 0 || undefined),
    disabled,
    label: itemLabel(label, row),
  }
  const part = () => handle.instance.part("item", item, true)
  const own = {
    onFocus: () => focusTreeItem(part()),
    // TalkBack's expand and collapse act as the indicator, not as a press, which selects.
    onAccessibilityAction: (event: AccessibilityActionEvent) => {
      const { actionName } = event.nativeEvent
      if (actionName === "expand" || actionName === "collapse") {
        event.preventDefault()
        withSource("virtual", () =>
          expandTreeItem(part(), actionName === "expand")
        )
      }
    },
  }
  return (
    <ItemContext value={value}>
      {usePart(
        handle,
        "item",
        item,
        mergeProps(own, { ...props, children: row }),
        Pressable
      )}
      {groups}
    </ItemContext>
  )
}

/**
 * The item's text, a `Text`, which names it.
 * @experimental
 */
const TreeItemLabel: TreeParts["Label"] = parts.Label

/**
 * The arrow that expands and collapses a branch, a `Pressable` hidden from
 * screen readers, which expand from the item.
 * @experimental
 */
const TreeItemIndicator = notLabel(
  (props: React.ComponentProps<TreeParts["Indicator"]>) => (
    <parts.Indicator accessible={false} focusable={false} {...props} />
  )
) as TreeParts["Indicator"]

/**
 * The item's checkbox, with `checkable`, a `Pressable` hidden from screen
 * readers, which hear the item's checked state.
 * @experimental
 */
const TreeItemCheckbox = notLabel(
  (props: React.ComponentProps<TreeParts["Checkbox"]>) => (
    <parts.Checkbox accessible={false} focusable={false} {...props} />
  )
) as TreeParts["Checkbox"]

/**
 * A branch's children, a `View` rendered after its item's row while the
 * branch is expanded.
 * @experimental
 */
function TreeGroup({
  keepMounted,
  ...props
}: PartProps<typeof View, TreeGroupState> &
  Omit<TreeGroupProps, "hiddenUntilFound">) {
  const value = React.useContext(ItemContext) ?? undefined
  return usePart(
    tree,
    "group",
    { value, keepMounted },
    props as Record<string, unknown>,
    View
  )
}

/**
 * Renders data items. Used by data trees, and available for custom layouts.
 * @experimental
 */
function TreeItems({ items }: { items: TreeItemData[] }) {
  const handle = useHandle(tree)
  const checkable = handle.state.checkable
  return items.map((item) => (
    <TreeItem
      key={item.value}
      value={item.value}
      branch={item.children !== undefined}
      disabled={item.disabled}
    >
      {checkable && <TreeItemCheckbox />}
      {item.children && <TreeItemIndicator />}
      <TreeItemLabel>{item.label}</TreeItemLabel>
      {item.children && (
        <TreeGroup>
          <TreeItems items={item.children} />
        </TreeGroup>
      )}
    </TreeItem>
  ))
}

export {
  createTreeController,
  toggleTreeChecked,
  treeCheckedStates,
  treeFromPaths,
  visibleTreeRows,
} from "@ui-sdk/core/tree"
export type {
  ListHighlightDetails,
  TreeActionDetails,
  TreeAnnouncement,
  TreeApi,
  TreeChangeOptions,
  TreeCheckStrategy,
  TreeCheckedChangeReason,
  TreeCheckedState,
  TreeCollection,
  TreeCollectionNode,
  TreeController,
  TreeExpandedChangeReason,
  TreeGroupProps,
  TreeGroupState,
  TreeItemData,
  TreeItemPartProps,
  TreeItemProps,
  TreeItemState,
  TreeOptions,
  TreePrimitive,
  TreeState,
  TreeRow,
  TreeMode,
  TreeValue,
  TreeValueChangeReason,
} from "@ui-sdk/core/tree"

export {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemCheckbox,
  TreeItemIndicator,
  TreeItemLabel,
  TreeItems,
  type TreeProps,
}
