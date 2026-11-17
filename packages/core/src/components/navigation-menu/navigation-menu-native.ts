import { type ChangeSource, withSource } from "../../foundation/kernel/details"
import type { NativeBehavior } from "../../foundation/kernel/native-host"
import type { Part } from "../../foundation/kernel/primitive-types"
import { holdExit, onSettled } from "../../foundation/motion/presence-native"
import { activeLayers, pushLayer } from "../../foundation/platform/layers"
import type { Layer } from "../../foundation/platform/layers.native"
import type { PositionProps } from "../../foundation/platform/position"
import type {
  PopupCloseReason,
  PopupOpener,
} from "../../foundation/popups/popup"
import { placementOptions } from "../../foundation/popups/popup-features"
import type {
  NavigationMenuApi,
  NavigationMenuStoreState,
} from "./navigation-menu-api"

type MenuPart = Part<NavigationMenuStoreState, NavigationMenuApi>

const openerBySource: Partial<Record<ChangeSource, PopupOpener>> = {
  touch: "touch",
  virtual: "keyboard",
}

const dismiss = (
  api: NavigationMenuApi,
  reason: PopupCloseReason,
  source: ChangeSource
) => withSource(source, () => api.internal.surface().requestClose(reason))

/**
 * Navigation Menu's behavior on the native host. While a panel is open the
 * menu is one layer, which back, the escape gesture and an outside press
 * close; focus goes back to the trigger only after the escape gesture
 * reached the panel. A content holds its surface's close until the adapter's
 * presence ends its exit, and one another item took over leaves then.
 * @experimental
 */
const navigationMenuNative: NativeBehavior<NavigationMenuApi> = {
  item: (part) => part.api.internal.ensureSurface(part.key),
  trigger: (part) => part.api.internal.ensureSurface(part.key),
  root(part: MenuPart) {
    const { api, store } = part
    let hide: (() => void) | undefined
    const sync = () => {
      const { value } = store.get()
      if (value === null) {
        hide?.()
        hide = undefined
        return
      }
      if (hide) {
        return
      }
      const layer: Layer = {
        parent: activeLayers().at(-1),
        active: () => store.get().value !== null,
        modal: false,
        component: "navigation-menu",
        id: part.id,
        contains: () => false,
        onBack: () => dismiss(api, "back", "touch"),
        onEscapeGesture(within) {
          const open = store.get().value
          dismiss(api, "escape-key", "virtual")
          if (within === api && open !== null && store.get().value === null) {
            api.focus(open)
          }
        },
        api,
        onPressOutside: () => dismiss(api, "outside-press", "touch"),
      }
      hide = pushLayer(layer)
    }
    sync()
    const unsubscribe = store.subscribe(sync)
    return () => {
      unsubscribe()
      hide?.()
    }
  },
  content(part: MenuPart) {
    const { api, key, store } = part
    api.internal.ensureSurface(key)
    let release: (() => void) | undefined
    const hold = () => {
      const state = store.get()
      if (state.value === key && !release) {
        release = holdExit(
          api.internal.surfaces.get(state.viewport ? null : key)!.store
        )
      }
    }
    onSettled(part, (shown) => {
      if (shown) {
        return
      }
      release?.()
      release = undefined
      const { exiting } = store.get()
      if (exiting.includes(key)) {
        store.set({ exiting: exiting.filter((other) => other !== key) })
      }
    })
    hold()
    const unsubscribe = store.subscribe(hold)
    return () => {
      unsubscribe()
      release?.()
      release = undefined
    }
  },
}

/**
 * What the native adapter does for Navigation Menu where the DOM host binds
 * elements: a viewport joining while it's rendered, presses with their
 * source, and where a surface opens beside its trigger.
 * @experimental
 */
const nativeNavigationMenu = {
  /** Contents render into the viewport while it's rendered. Returns its leaving. */
  joinViewport(part: MenuPart) {
    part.store.set({ viewport: true })
    return () => part.store.set({ viewport: false })
  },
  /** Presses a trigger with the opener its source stands for. */
  pressTrigger(part: MenuPart, source: ChangeSource) {
    if ((part.props as { disabled?: boolean }).disabled) {
      return
    }
    withSource(source, () =>
      part.api.internal.triggerPress(
        part.key,
        undefined,
        undefined,
        openerBySource[source] ?? "imperative"
      )
    )
  },
  /** A link was pressed: the menu closes unless `closeOnSelect` says otherwise. */
  pressLink(part: MenuPart) {
    part.api.internal.linkPress(
      undefined,
      (part.props as { closeOnSelect?: boolean }).closeOnSelect
    )
  },
  /** The side and alignment a surface takes, from its props and the menu's orientation. */
  placement: (state: NavigationMenuStoreState, props: PositionProps) =>
    placementOptions(props, {
      side: state.orientation === "vertical" ? "end" : "bottom",
      align: "start",
    }),
}

export { navigationMenuNative, nativeNavigationMenu }
