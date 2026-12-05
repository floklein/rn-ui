import { nativeElement } from "../../foundation/kernel/native-element"
import type { NativeBehavior } from "../../foundation/kernel/native-host"
import type { Part } from "../../foundation/kernel/primitive-types"
import type { TreeApi } from "./tree-api"

/**
 * Tree's behavior on the native host. While an item is mounted it joins the
 * tree, as its `bind` does on the DOM host, so the tree knows its items in
 * render order, keeps its tab stop and its controller can focus an item.
 * @experimental
 */
const treeNative: NativeBehavior<TreeApi> = {
  item: (part) => part.api.internal.joinItem(nativeElement(part), part),
}

/**
 * Tells a tree that keyboard focus reached an item, which the native host
 * reports on the item's view, so the item takes the tab stop and
 * `onHighlight` hears it.
 * @experimental
 */
const focusTreeItem = (part: Part<any, TreeApi>) =>
  part.api.internal.focused(part.key)

/**
 * Expands or collapses an item as its indicator does, for a screen reader's
 * expand and collapse actions, which the web's arrow keys stand for. Does
 * nothing when the item is already that way.
 * @experimental
 */
function expandTreeItem(part: Part<any, TreeApi>, expanding: boolean) {
  const { api, key } = part
  if (api.isExpanded(key) !== expanding) {
    api.internal.pressIndicator(key)
  }
}

export { expandTreeItem, focusTreeItem, treeNative }
