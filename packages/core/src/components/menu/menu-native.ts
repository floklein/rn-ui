import { keyWhileBound } from "../../foundation/kernel/bound-keys"
import { type ChangeSource, withSource } from "../../foundation/kernel/details"
import {
  type NativeBehavior,
  nativeHost,
} from "../../foundation/kernel/native-host"
import { nativeElement } from "../../foundation/kernel/native-element"
import { press } from "../../foundation/kernel/part"
import type { Part } from "../../foundation/kernel/primitive-types"
import { nativeItem } from "../../foundation/lists/listbox-native"
import type { Anchor } from "../../foundation/platform/position"
import {
  openerBySource,
  partIn,
  popupNative,
} from "../../foundation/popups/popup-native"
import type { MenubarApi } from "../menubar/menubar"
import { type Entry, type MenuApi, triggerDisabled } from "./menu-api"

// While a menu opens, the item its focus rule picks is recorded here instead
// of focused, so the popup's behavior focuses it once.
let opening = false
let picked: Part | undefined

// An item as the menu's own code reaches it: focused through the host, with
// nothing to scroll and no attributes to write.
function standIn(part: Part) {
  const el = nativeItem(part)
  const focus = el.focus.bind(el)
  return Object.assign(el, {
    focus: () => (opening ? (picked = part) : focus()),
    scrollIntoView() {},
    setAttribute() {},
    removeAttribute() {},
  })
}

// `any`: Menu's api keeps its own internals, the popup's under `popupCore`.
const popup: NativeBehavior<MenuApi> = popupNative<any>({
  focus(api: MenuApi) {
    opening = true
    picked = undefined
    try {
      api.internal.runPendingFocus()
    } finally {
      opening = false
    }
    return picked ?? partIn(api.internal.popupCore, "content")
  },
})

function register(
  part: Part<any, MenuApi>,
  key: string,
  kind: Entry["kind"],
  disabled = () => !!part.props.disabled
) {
  return part.api.internal.register(standIn(part), {
    key,
    kind,
    label: () => part.props.label ?? "",
    disabled,
    activate: () => press(part)?.(),
  })
}

// A root trigger is a menubar's item, as its bind joins it on the web: the
// menubar opens one menu at a time and its disabled state reaches the trigger.
function joinMenubar(part: Part<any, MenuApi>) {
  const { api, store, id } = part
  const menubar = api.menubar()
  if (!menubar) {
    return
  }
  const triggers = barTriggers.get(menubar) ?? new Set()
  barTriggers.set(menubar, triggers.add(part))
  const follow = () => {
    const stop = menubar.internal.stop()
    store.set({
      barStop: stop === null ? store.get().barStop : stop === id,
      barDisabled: menubar.internal.disabled(),
    })
  }
  const leave = menubar.internal.join(id, nativeElement(part), {
    isOpen: api.isOpen,
    disabled: () => triggerDisabled(store.get(), part.props),
    open: (options) =>
      api.show({ ...options, trigger: part.key, payload: part.props.payload }),
    close: (options) => api.hide(options),
  })
  const unfollow = menubar.internal.subscribe(follow)
  follow()
  return () => {
    triggers.delete(part)
    unfollow()
    leave()
  }
}

const barTriggers = new WeakMap<MenubarApi, Set<Part<any, MenuApi>>>()

/**
 * Presses the menubar's trigger under `at`, a point in window coordinates,
 * as a press on another trigger does on the web while one of its menus is
 * open over the screen. Returns whether a trigger was there.
 * @experimental
 */
function pressMenubarAt(
  menubar: MenubarApi,
  at: { x: number; y: number },
  source: ChangeSource
) {
  const part = [...(barTriggers.get(menubar) ?? [])].find((trigger) => {
    const box = nativeHost()?.box(trigger)
    return (
      !!box &&
      at.x >= box.left &&
      at.x <= box.left + box.width &&
      at.y >= box.top &&
      at.y <= box.top + box.height
    )
  })
  if (part) {
    pressMenuTrigger(part, source)
  }
  return !!part
}

// A touch opens the menu with focus on the menu itself, as a pointer press
// does on the web; a screen reader's activation, on its first item.
const focusFor = (source: ChangeSource) =>
  source === "touch" ? ("popup" as const) : ("first" as const)

/**
 * Presses a menu's trigger, or a submenu's, from the native host: opens the
 * menu with the opener its source stands for, takes it over from another
 * trigger, or closes it, a submenu too.
 * @experimental
 */
function pressMenuTrigger(part: Part<any, MenuApi>, source: ChangeSource) {
  const { api, key, props, store } = part
  const by = openerBySource[source] ?? "imperative"
  const focus = focusFor(source)
  withSource(source, () => {
    if (api.root() !== api) {
      // Unlike a click on the web, a press closes an open submenu, so
      // TalkBack's collapse action on its trigger does what it says.
      if (props.disabled) {
        return
      }
      if (api.isOpen()) {
        api.hide({ reason: "trigger-press", focus: false })
      } else {
        api.show({ focus, by, reason: "trigger-press" })
      }
      return
    }
    if (triggerDisabled(store.get(), props)) {
      return
    }
    const active = store.get().trigger
    if (api.isOpen() && active !== null && active !== key) {
      api.internal.takeOver({
        trigger: key,
        payload: props.payload,
        reason: "trigger-press",
      })
    } else if (api.isOpen()) {
      api.hide({ reason: "trigger-press" })
    } else {
      api.show({
        focus,
        by,
        reason: "trigger-press",
        trigger: key,
        payload: props.payload,
      })
    }
  })
}

/**
 * Opens a menu from its context area at `at`, a point in window coordinates
 * or the area's own view, as a long press does on the web.
 * @experimental
 */
function openMenuContext(
  part: Part<any, MenuApi>,
  at: object,
  source: ChangeSource
) {
  if (part.props.disabled) {
    return
  }
  withSource(source, () =>
    part.api.internal.contextOpen(at as Anchor, {
      by: openerBySource[source] ?? "imperative",
      key: part.key,
      payload: part.props.payload,
    })
  )
}

/**
 * Menu's behavior on the native host: a popup's layer, back, escape and
 * outside press, focus on the menu or its first item as it opens and back
 * to the trigger as it closes. Items and submenu triggers register with
 * their menu while they're mounted, in render order.
 * @experimental
 */
const menuNative: NativeBehavior<MenuApi> = {
  trigger(part) {
    const { api, store, key } = part
    const parent = api.parentMenu()
    if (parent) {
      return register(part, key, "submenu")
    }
    const unbind = popup.trigger!(part)
    const unlist = keyWhileBound(store, "triggers", key)
    const leave = joinMenubar(part)
    return () => {
      leave?.()
      unlist()
      unbind?.()
    }
  },
  "context-trigger"({ store, key }) {
    if (store.get().trigger === null) {
      store.set({ trigger: key })
    }
  },
  content: (part) => popup.content!(part),
  item: (part) =>
    register(part, part.key, "item", () => {
      const { props, api, key } = part
      return !!props.disabled || api.isPending(key)
    }),
  "checkbox-item": (part) => register(part, part.key, "checkbox"),
  "radio-item": (part) =>
    register(part, `${part.props.group}:${part.key}`, "radio"),
  "group-label": (part) =>
    keyWhileBound(part.store, "groupLabels", part.props.group),
}

export { menuNative, openMenuContext, pressMenubarAt, pressMenuTrigger }
