import {
  menubar,
  type MenubarOptions,
  type MenubarState,
} from "@ui-sdk/core/menubar"
import { View } from "react-native"
import { MenubarContext } from "./menubar-context"
import { type PartProps, usePart, usePrimitive } from "./use-primitive"

/**
 * The props of `Menubar`.
 * @experimental
 */
type MenubarProps = MenubarOptions & PartProps<typeof View, MenubarState>

/**
 * A row of menus in a `View` with the menubar role. Each `Menu` inside joins
 * it: one of its menus is open at a time, and a press on another trigger
 * while one is open switches to its menu.
 * @experimental
 */
function Menubar({
  orientation,
  loop,
  disabled,
  modal,
  controller,
  debug,
  ...props
}: MenubarProps) {
  const handle = usePrimitive(menubar, {
    orientation,
    loop,
    disabled,
    modal,
    controller,
    debug,
  })
  return (
    <MenubarContext value={handle}>
      {usePart(handle, "root", {}, props as Record<string, unknown>, View)}
    </MenubarContext>
  )
}

export { createMenubarController } from "@ui-sdk/core/menubar"
export type {
  MenubarApi,
  MenubarController,
  MenubarMember,
  MenubarOptions,
  MenubarOrientation,
  MenubarPrimitive,
  MenubarState,
} from "@ui-sdk/core/menubar"

export { Menubar, type MenubarProps }
