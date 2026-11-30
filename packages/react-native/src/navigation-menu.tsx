import { navigationMenuNative, nativeNavigationMenu } from "@ui-sdk/core/native"
import {
  navigationMenu,
  type NavigationMenuContentProps,
  type NavigationMenuContentState,
  type NavigationMenuIndicatorState as NavigationMenuIndicatorCoreState,
  type NavigationMenuItemState,
  type NavigationMenuLinkProps,
  type NavigationMenuLinkState,
  type NavigationMenuOptions,
  type NavigationMenuPrimitive,
  type NavigationMenuState,
  type NavigationMenuTriggerProps,
  type NavigationMenuTriggerState,
  type NavigationMenuViewportProps,
  type NavigationMenuViewportState,
} from "@ui-sdk/core/navigation-menu"
import type { PresenceState } from "@ui-sdk/core/renderer"
import * as React from "react"
import {
  type HostInstance,
  I18nManager,
  type LayoutChangeEvent,
  type PointerEvent,
  Pressable,
  View,
} from "react-native"
import { Carried, carry, useCarried } from "./carried-context"
import { useControllerEntry } from "./controller-target"
import { layerInput, pressSource } from "./native-host"
import { landIn, useHost, useHosted } from "./overlay-host"
import {
  fromLeft,
  type NativeAnchor,
  usePlaced,
  usePlacement,
} from "./placement"
import type { PopoverPlacementState } from "./popover"
import { closeDelayFloor } from "./popup-parts"
import { mergeProps, withState } from "./render-element"
import {
  createParts,
  type ExitProps,
  type PartProps,
  type Parts,
  useAround,
  useHandle,
  useNearest,
  usePart,
  usePressedPart,
  usePrimitive,
} from "./use-primitive"

type NavigationMenuParts = Parts<
  NavigationMenuPrimitive,
  { list: typeof View; "link-icon": typeof View }
>

const parts: NavigationMenuParts = createParts(
  navigationMenu,
  { list: View, "link-icon": View },
  navigationMenuNative
)

/**
 * The fields placement adds to the viewport's state, and to a content's
 * that opens as its own popup, as the web's CSS variables. Undefined until
 * it's first placed.
 * @experimental
 */
type NavigationMenuPlacementState = PopoverPlacementState

/**
 * The fields the viewport's state adds: the open content's size, the web's
 * `--viewport-width` and `--viewport-height`, undefined until it's laid
 * out. Animate the viewport's size to them.
 * @experimental
 */
type NavigationMenuViewportSizeState = {
  /** The open content's width. */
  viewportWidth?: number
  /** The open content's height. */
  viewportHeight?: number
}

/**
 * The state the indicator hands `style`, `className`, `children` and
 * `render` functions: the open trigger's box, or the current page's link's
 * while every panel is closed, in pixels from the list's edges, the web's
 * `--active-item-*` variables. The box is unset while there's nothing to
 * cover.
 * @experimental
 */
type NavigationMenuIndicatorState = NavigationMenuIndicatorCoreState & {
  /** The covered item's left edge, from the list's left edge. */
  activeItemLeft?: number
  /** The covered item's right edge, from the list's right edge. */
  activeItemRight?: number
  /** The covered item's top edge, from the list's top edge. */
  activeItemTop?: number
  /** The covered item's bottom edge, from the list's bottom edge. */
  activeItemBottom?: number
  /** The covered item's width. */
  activeItemWidth?: number
  /** The covered item's height. */
  activeItemHeight?: number
}

type Contents = {
  get: () => ReadonlyMap<string, React.ReactNode>
  set: (key: string, element: React.ReactNode) => void
  subscribe: (listener: () => void) => () => void
}

// The contents the viewport shows, by item, and what placement, the
// indicator and the viewport measure: each trigger, the list, the current
// page's links and each content's size.
function createMenu() {
  let shown = new Map<string, React.ReactNode>()
  const listeners = new Set<() => void>()
  const contents: Contents = {
    get: () => shown,
    set(key, element) {
      if (shown.get(key) === element || (!element && !shown.has(key))) {
        return
      }
      shown = new Map(shown)
      if (element) {
        shown.set(key, element)
      } else {
        shown.delete(key)
      }
      listeners.forEach((listener) => listener())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
  return {
    contents,
    triggers: new Map<string, HostInstance>(),
    list: { current: null as HostInstance | null },
    current: new Map<string, HostInstance>(),
    laidOut: new Set<() => void>(),
    sizes: new Map<string, { width: number; height: number }>(),
  }
}

type Menu = ReturnType<typeof createMenu>

const MenuContext = carry(
  "NavigationMenu",
  React.createContext<Menu | null>(null)
)

// Whether a link is inside a content, so it's no top-level item the indicator covers.
const InContentContext = carry(
  "NavigationMenuInContent",
  React.createContext(false)
)

// Keeps `views` pointing at the view a part renders while it's mounted.
const register =
  (views: Map<string, HostInstance>, key: string) =>
  (view: HostInstance | null) => {
    if (view) {
      views.set(key, view)
    } else {
      views.delete(key)
    }
  }

// Reads what the menu measured, again each time something is laid out.
function useLaidOut<T>(menu: Menu, read: () => T) {
  return React.useSyncExternalStore((listener) => {
    menu.laidOut.add(listener)
    return () => {
      menu.laidOut.delete(listener)
    }
  }, read)
}

type Handle = ReturnType<typeof useHandle<NavigationMenuPrimitive>>

function useMenuState<T>(handle: Handle, read: (state: Handle["state"]) => T) {
  return React.useSyncExternalStore(handle.instance.subscribe, () =>
    read(handle.state)
  )
}

// Pointer events reach `onPointerEnter` only where the app turned them on.
const pointer = (event: PointerEvent) =>
  event.nativeEvent as unknown as globalThis.PointerEvent

/**
 * The props of `NavigationMenu`.
 * @experimental
 */
type NavigationMenuProps<T extends string = string> = Omit<
  NavigationMenuOptions<T>,
  "container"
> &
  PartProps<typeof View, NavigationMenuState<T>>

/**
 * A navigation menu, a `View`. Inside another menu's content it's a nested
 * menu, which closes with its parent.
 * @experimental
 */
function NavigationMenu<T extends string = string>({
  value,
  defaultValue,
  onValueChange,
  onOpenChangeComplete,
  delay,
  closeDelay,
  openOnHover,
  closeOnSelect,
  orientation,
  controller,
  debug,
  ...props
}: NavigationMenuProps<T>) {
  const parentMenu = useNearest(navigationMenu)
  const parentItem = useAround(navigationMenu, "item")?.value as
    string | undefined
  const handle = usePrimitive(
    navigationMenu,
    {
      value,
      defaultValue,
      onValueChange,
      onOpenChangeComplete,
      delay,
      closeDelay: Math.max(closeDelay ?? 50, closeDelayFloor),
      openOnHover,
      closeOnSelect,
      orientation,
      controller,
      debug,
      parent:
        parentMenu && parentItem !== undefined
          ? { api: parentMenu.api, item: parentItem }
          : undefined,
    } as NavigationMenuOptions,
    navigationMenuNative
  )
  useControllerEntry(controller, handle)
  const [menu] = React.useState(createMenu)
  const element = usePart(
    handle,
    "root",
    {},
    mergeProps(
      { onTouchStart: landIn(handle.api) },
      props as Record<string, unknown>
    )
  )
  return (
    <MenuContext value={menu}>
      <InContentContext value={false}>{element}</InContentContext>
    </MenuContext>
  )
}

/**
 * The list of top-level items, a `View`.
 * @experimental
 */
const NavigationMenuList = function NavigationMenuList({
  ref,
  onLayout,
  ...props
}: React.ComponentProps<NavigationMenuParts["List"]>) {
  const menu = React.useContext(MenuContext)!
  return (
    <parts.List
      {...props}
      ref={mergeProps({ ref: menu.list }, { ref }).ref}
      onLayout={(event: LayoutChangeEvent) => {
        menu.laidOut.forEach((listener) => listener())
        onLayout?.(event)
      }}
    />
  )
} as NavigationMenuParts["List"]

/**
 * One item, a `View`: a link, or a trigger and the content it opens.
 * @experimental
 */
function NavigationMenuItem({
  value,
  ...props
}: PartProps<typeof View, NavigationMenuItemState> & { value?: string }) {
  const generated = React.useId()
  return usePart(
    navigationMenu,
    "item",
    { value: value ?? generated },
    props as Record<string, unknown>
  )
}

/**
 * The button that opens its item's content: a `Pressable`. A pointer resting
 * on it opens the content too, where the device reports one.
 * @experimental
 */
function NavigationMenuTrigger({
  disabled,
  ref,
  ...props
}: PartProps<typeof Pressable, NavigationMenuTriggerState> &
  NavigationMenuTriggerProps) {
  const handle = useHandle(navigationMenu)
  const menu = React.useContext(MenuContext)!
  const value = useAround(navigationMenu, "item")?.value as string
  const { internal } = handle.api
  return usePressedPart(
    navigationMenu,
    "trigger",
    { value, disabled },
    mergeProps(
      {
        ref: register(menu.triggers, value),
        onLayout: () => menu.laidOut.forEach((listener) => listener()),
        onPointerEnter: (event: PointerEvent) =>
          internal.hoverEnter(pointer(event), value, disabled),
        onPointerLeave: (event: PointerEvent) =>
          internal.leaveTrigger(pointer(event), value),
      },
      props as Record<string, unknown>,
      // eslint-disable-next-line react-hooks/refs -- mergeProps reads no ref and calls no handler during render.
      { ref }
    ),
    Pressable,
    (part) => () => nativeNavigationMenu.pressTrigger(part, pressSource())
  )
}

type ContentPartProps = PartProps<
  typeof View,
  NavigationMenuContentState & PresenceState & NavigationMenuPlacementState
> &
  Omit<NavigationMenuContentProps, "container" | "anchor"> & {
    /** Places the content against this instead of its trigger, when it opens as its own popup: a view, or a point in window coordinates. */
    anchor?: NativeAnchor | null
  } & ExitProps

/**
 * A `View` that shows in the viewport while its item is open, as its own
 * popup placed against its trigger without a viewport, and in place while
 * closed with `keepMounted`. Pass `onExit` to keep it on screen while it
 * animates out.
 * @experimental
 */
function NavigationMenuContent(props: ContentPartProps) {
  const handle = useHandle(navigationMenu)
  const menu = React.useContext(MenuContext)!
  const value = useAround(navigationMenu, "item")?.value as string
  const where = useMenuState(handle, (state) =>
    handle.api.internal.inViewport(value)
      ? "viewport"
      : state.viewport
        ? "in-place"
        : "popup"
  )
  const values = useCarried()
  const inViewport = where === "viewport"
  const element = (
    <ContentPart
      {...props}
      value={value}
      onLayout={(event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout
        menu.sizes.set(value, { width, height })
        menu.laidOut.forEach((listener) => listener())
        props.onLayout?.(event)
      }}
    />
  )
  React.useLayoutEffect(() => {
    menu.contents.set(
      value,
      inViewport ? <Carried values={values}>{element}</Carried> : null
    )
  })
  React.useLayoutEffect(
    () => () => menu.contents.set(value, null),
    [menu, value]
  )
  const shown = useMenuState(
    handle,
    (state) => state.value === value || state.contents.includes(value)
  )
  const hosted = where === "popup" && shown
  const popup = useHosted(
    hosted ? (
      <Carried values={values}>
        <PlacedContent {...props} value={value} />
      </Carried>
    ) : null,
    hosted,
    { component: "navigation-menu", id: handle.instance.id, modal: false }
  )
  if (where === "viewport") {
    return null
  }
  return hosted ? popup : element
}

function ContentPart({
  side,
  align,
  sideOffset,
  alignOffset,
  collisionPadding,
  arrowPadding,
  anchor,
  keepMounted,
  hiddenUntilFound,
  value,
  ...props
}: ContentPartProps & { value: string }) {
  const element = usePart(
    navigationMenu,
    "content",
    {
      value,
      side,
      align,
      sideOffset,
      alignOffset,
      collisionPadding,
      arrowPadding,
      anchor: anchor as never,
      keepMounted,
      hiddenUntilFound,
    },
    props as Record<string, unknown>
  )
  return <InContentContext value>{element}</InContentContext>
}

// What placement reads of a popup, for the viewport or a content that is
// its own popup, placed against the trigger of `item()`.
function useSurface(
  handle: Handle,
  props: { anchor?: NativeAnchor | null },
  item: () => string | null
) {
  const menu = React.useContext(MenuContext)!
  const latest = React.useRef(props)
  React.useLayoutEffect(() => {
    latest.current = props
  })
  const [surface] = React.useState(() => ({
    internal: {
      preset: {
        placement: {
          options: (options: object) =>
            nativeNavigationMenu.placement(handle.state, options),
        },
      },
      contentProps: () => latest.current as never,
      control: {
        anchor: () => {
          const key = item()
          return (
            latest.current.anchor ??
            (key === null ? undefined : menu.triggers.get(key))
          )
        },
      },
      store: { get: () => ({ trigger: null }) },
      parts: () => [],
      triggerSlot: "trigger",
    },
  }))
  return surface as unknown as Parameters<typeof usePlacement>[0]
}

// Rendered where the popup renders, so it measures in that host.
function usePlacedStyle(
  handle: Handle,
  props: { anchor?: NativeAnchor | null; style?: unknown },
  item: () => string | null
) {
  const placement = usePlacement(
    useSurface(handle, props, item),
    useHost(),
    props.style,
    true
  )
  const placed = usePlaced(placement)
  return {
    placed,
    own: {
      ref: placement.content,
      style: {
        position: "absolute",
        top: placed?.y,
        opacity: placed ? undefined : 0,
        ...(placed && fromLeft(placed.x)),
      },
      onTouchStart: landIn(handle.api),
      onAccessibilityEscape: () => layerInput()?.escape(handle.api),
      onPointerEnter: (event: PointerEvent) =>
        handle.api.internal.enterPanel(pointer(event)),
      onPointerLeave: (event: PointerEvent) =>
        handle.api.internal.leavePanel(pointer(event)),
    },
  }
}

function PlacedContent(props: ContentPartProps & { value: string }) {
  const handle = useHandle(navigationMenu)
  const { placed, own } = usePlacedStyle(handle, props, () => props.value)
  return (
    <ContentPart
      {...(mergeProps(own, {
        ...props,
        ...withState<
          NavigationMenuContentState & PresenceState,
          NavigationMenuPlacementState
        >(props, () => ({ ...placed?.state })),
      }) as ContentPartProps & { value: string })}
    />
  )
}

type ViewportPartProps = PartProps<
  typeof View,
  NavigationMenuViewportState &
    NavigationMenuPlacementState &
    NavigationMenuViewportSizeState
> &
  Omit<NavigationMenuViewportProps, "container" | "anchor"> & {
    /** Places the viewport against this instead of the open trigger: a view, or a point in window coordinates. */
    anchor?: NativeAnchor | null
  }

/**
 * The one popup every content shows in, a `View` placed against the open
 * trigger in the app's `OverlayHost`, with the placement in its state.
 * VoiceOver's escape gesture on it closes the menu.
 * @experimental
 */
function NavigationMenuViewport(props: ViewportPartProps) {
  const handle = useHandle(navigationMenu)
  React.useLayoutEffect(
    () => nativeNavigationMenu.joinViewport(handle.instance.part("viewport")),
    [handle]
  )
  const mounted = useMenuState(handle, (state) => state.mounted)
  const values = useCarried()
  return useHosted(
    mounted ? (
      <Carried values={values}>
        <PlacedViewport {...props} />
      </Carried>
    ) : null,
    mounted,
    { component: "navigation-menu", id: handle.instance.id, modal: false }
  )
}

function PlacedViewport({
  side,
  align,
  sideOffset,
  alignOffset,
  collisionPadding,
  arrowPadding,
  anchor,
  children,
  ...props
}: ViewportPartProps) {
  const handle = useHandle(navigationMenu)
  const menu = React.useContext(MenuContext)!
  const { placed, own } = usePlacedStyle(
    handle,
    {
      side,
      align,
      sideOffset,
      alignOffset,
      collisionPadding,
      arrowPadding,
      anchor,
      style: props.style,
    } as never,
    () => handle.state.value ?? handle.state.active
  )
  const contents = React.useSyncExternalStore(
    menu.contents.subscribe,
    menu.contents.get
  )
  const shown = useMenuState(handle, (state) => state.value ?? state.active)
  const size = useLaidOut(menu, () =>
    shown === null ? undefined : menu.sizes.get(shown)
  )
  return usePart(
    handle,
    "viewport",
    {},
    mergeProps(own, {
      ...props,
      ...withState<
        NavigationMenuViewportState,
        NavigationMenuPlacementState & NavigationMenuViewportSizeState
      >(props, () => ({
        ...placed?.state,
        viewportWidth: size?.width,
        viewportHeight: size?.height,
      })),
      children: (
        <>
          {[...contents].map(([key, content]) => (
            <React.Fragment key={key}>{content}</React.Fragment>
          ))}
          {children as React.ReactNode}
        </>
      ),
    })
  )
}

/**
 * A link: a `Pressable` with the link role, whose press is the app's
 * `onPress`, like a route change. Pressing it closes the menu, and `current`
 * marks the current page, which screen readers read as selected.
 * @experimental
 */
function NavigationMenuLink({
  current,
  closeOnSelect,
  ref,
  ...props
}: PartProps<typeof Pressable, NavigationMenuLinkState> &
  NavigationMenuLinkProps) {
  const id = React.useId()
  const menu = React.useContext(MenuContext)!
  const topLevel = !React.useContext(InContentContext)
  return usePressedPart(
    navigationMenu,
    "link",
    { id, current, closeOnSelect },
    mergeProps(
      {
        role: "link",
        ref: current && topLevel ? register(menu.current, id) : undefined,
      },
      props as Record<string, unknown>,
      // eslint-disable-next-line react-hooks/refs -- mergeProps reads no ref and calls no handler during render.
      { ref }
    ),
    Pressable,
    (part) => () => nativeNavigationMenu.pressLink(part)
  )
}

/**
 * An icon inside a link, a `View`. Screen readers skip it, and `mirror`
 * flips it when the app runs right to left.
 * @experimental
 */
const NavigationMenuLinkIcon: NavigationMenuParts["LinkIcon"] = parts.LinkIcon

/**
 * Covers the open trigger, or the current page's link while every panel is
 * closed: a `View` hidden from screen readers. Render it inside the list:
 * its state holds the box it covers, from the list's edges.
 * @experimental
 */
function NavigationMenuIndicator(
  props: PartProps<typeof View, NavigationMenuIndicatorState>
) {
  const handle = useHandle(navigationMenu)
  const menu = React.useContext(MenuContext)!
  const value = useMenuState(handle, (state) => state.value)
  const [box, setBox] = React.useState<ActiveItem>()
  React.useLayoutEffect(() => {
    const update = () => {
      const target =
        value === null
          ? menu.current.values().next().value
          : menu.triggers.get(value)
      const next = target && activeItem(target, menu.list.current)
      setBox((last) =>
        JSON.stringify(last) === JSON.stringify(next) ? last : next
      )
    }
    update()
    menu.laidOut.add(update)
    return () => {
      menu.laidOut.delete(update)
    }
  })
  return usePart(navigationMenu, "indicator", {}, {
    ...props,
    ...withState<
      NavigationMenuIndicatorCoreState,
      Partial<NavigationMenuIndicatorState>
    >(props, () => ({ ...box })),
  } as Record<string, unknown>)
}

type ActiveItem = Omit<
  NavigationMenuIndicatorState,
  keyof NavigationMenuIndicatorCoreState
>

function measure(view: HostInstance) {
  let box: { x: number; y: number; width: number; height: number } | undefined
  view.measureInWindow((x, y, width, height) => {
    box = { x, y, width, height }
  })
  return box
}

// The target's box from the list's edges. React Native reads `left` and
// `right` as start and end right to left.
function activeItem(target: HostInstance, list: HostInstance | null) {
  const item = measure(target)
  const around = list && measure(list)
  if (!item || !around) {
    return undefined
  }
  const left = item.x - around.x
  const right = around.width - left - item.width
  const swap = I18nManager.isRTL && I18nManager.doLeftAndRightSwapInRTL
  return {
    activeItemLeft: swap ? right : left,
    activeItemRight: swap ? left : right,
    activeItemTop: item.y - around.y,
    activeItemBottom: around.height - (item.y - around.y) - item.height,
    activeItemWidth: item.width,
    activeItemHeight: item.height,
  }
}

export { createNavigationMenuController } from "@ui-sdk/core/navigation-menu"
export type {
  NavigationMenuApi,
  NavigationMenuChangeOptions,
  NavigationMenuContentProps,
  NavigationMenuContentState,
  NavigationMenuController,
  NavigationMenuItemProps,
  NavigationMenuItemState,
  NavigationMenuLinkIconProps,
  NavigationMenuLinkIconState,
  NavigationMenuLinkProps,
  NavigationMenuLinkState,
  NavigationMenuListState,
  NavigationMenuMotion,
  NavigationMenuOptions,
  NavigationMenuOrientation,
  NavigationMenuPrimitive,
  NavigationMenuState,
  NavigationMenuTriggerProps,
  NavigationMenuTriggerState,
  NavigationMenuValueChangeReason,
  NavigationMenuViewportProps,
  NavigationMenuViewportState,
} from "@ui-sdk/core/navigation-menu"

export {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  type NavigationMenuIndicatorState,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuLinkIcon,
  NavigationMenuList,
  type NavigationMenuPlacementState,
  type NavigationMenuProps,
  type NavigationMenuViewportSizeState,
  NavigationMenuTrigger,
  NavigationMenuViewport,
  type NativeAnchor,
}
