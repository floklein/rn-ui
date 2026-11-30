import type { ChangeSource } from "@ui-sdk/core"
import {
  menubarTriggerAt,
  menuNative,
  openMenuContext,
  pressMenuTrigger,
} from "@ui-sdk/core/native"
import {
  menu,
  type MenuCheckboxItemProps,
  type MenuCheckboxItemState,
  type MenuContentProps,
  type MenuContentState,
  type MenuContextTriggerProps,
  type MenuContextTriggerState,
  type MenuController,
  type MenuData,
  type MenuDataItem,
  type MenuItemIconProps,
  type MenuItemIconState,
  type MenuItemIndicatorProps,
  type MenuItemIndicatorState,
  type MenuItemProps,
  type MenuItemState,
  type MenuOptions,
  type MenuPrimitive,
  type MenuRadioGroupProps,
  type MenuRadioGroupState,
  type MenuRadioItemProps,
  type MenuRadioItemState,
  type MenuSubTriggerProps,
  type MenuTriggerProps,
  type MenuTriggerState,
} from "@ui-sdk/core/menu"
import {
  menuCheckable,
  menuContextTrigger,
  menuItemIcons,
  type PresenceState,
} from "@ui-sdk/core/renderer"
import * as React from "react"
import {
  type GestureResponderEvent,
  type HostInstance,
  I18nManager,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native"
import { carry } from "./carried-context"
import {
  hasChild,
  itemLabel,
  notLabel,
  Placed as PlacedProvider,
  usePlaceContent,
  usePlacedContent,
} from "./children"
import { useControllerEntry, useControllerTarget } from "./controller-target"
import { MenubarContext } from "./menubar-context"
import { layerInput, pressSource } from "./native-host"
import { landIn, useHost } from "./overlay-host"
import {
  fromLeft,
  type NativeAnchor,
  usePlaced,
  usePlacement,
} from "./placement"
import {
  createOutlet,
  OutletContext,
  PopupLayer,
  presentsAsSheet,
  sheetExit,
  popupTrigger,
  useOutlet,
} from "./popup-parts"
import { mergeProps, withState } from "./render-element"
import {
  createParts,
  type ExitProps,
  HandleScope,
  type PartProps,
  type Parts,
  type PrimitiveHandle,
  useHandle,
  useNearest,
  usePart,
  usePressedPart,
  usePrimitive,
} from "./use-primitive"

type MenuParts = Parts<MenuPrimitive, { separator: typeof View }>

const parts: MenuParts = createParts(menu, { separator: View }, menuNative)

/**
 * The fields placement adds to the content's state, as the web's CSS
 * variables and data attributes. Undefined until it's first placed.
 * @experimental
 */
type MenuPlacementState = {
  /** The side it opened on, after flipping. */
  side?: "top" | "right" | "bottom" | "left"
  /** How it lines up with the trigger. */
  align?: "start" | "center" | "end"
  /** The width of the trigger, or of the anchor it's placed against. */
  anchorWidth?: number
  /** The height of the trigger, or of the anchor it's placed against. */
  anchorHeight?: number
  /** The width it has before reaching the edge of the space it may use. */
  availableWidth?: number
  /** The height it has before reaching the edge of the space it may use, for a menu that scrolls past it. */
  availableHeight?: number
  /** The point facing the trigger, as a `transformOrigin` style, like `"0px 0px"`. */
  transformOrigin?: string
}

type Clashing = "value" | "defaultValue" | "onChange" | "onSelect"

type MenuHandle = PrimitiveHandle<MenuPrimitive>

const GroupContext = carry(
  "MenuGroup",
  React.createContext<string | null>(null)
)
const RadioGroupContext = carry(
  "MenuRadioGroup",
  React.createContext<string | null>(null)
)
// The checkbox or radio item an indicator belongs to.
const ItemContext = carry(
  "MenuItem",
  React.createContext<{
    item: "checkbox-item" | "radio-item"
    itemKey: string
    group?: string
  } | null>(null)
)

const useMenu = () => useHandle(menu) as MenuHandle

// The menus of each menubar. A touch on any of their triggers lands in all of
// them, so it never counts as outside the open one, as on the web.
const barMenus = new WeakMap<object, Set<object>>()
const landInMenus = (api: MenuHandle["api"]) => {
  const bar = api.menubar()
  const menus = bar ? [...(barMenus.get(bar) ?? [])] : [api]
  return () => menus.forEach((menu) => landIn(menu)())
}

/**
 * The props of `Menu`.
 * @experimental
 */
type MenuProps = Omit<MenuOptions, "container" | "modal" | "itemShortcuts"> & {
  /**
   * `true` or `"pointer"` renders the menu in a `Modal`, which hides the rest
   * of the screen from screen readers, and a press outside only closes it.
   * `false` renders it in the app's `OverlayHost`, and a press outside closes
   * it and reaches what's under it.
   * @defaultValue "pointer"
   */
  modal?: boolean | "pointer"
  container?: never
  itemShortcuts?: never
  children?: React.ReactNode
}

/**
 * A list of actions and options, opened from a button or a long press. Put
 * its trigger and content inside. A non-modal menu renders its content in
 * the app's `OverlayHost`; by default it renders it in a `Modal`.
 * @experimental
 */
function Menu({ children, ...options }: MenuProps) {
  const menubar = React.useContext(MenubarContext)
  const handle = usePrimitive(
    menu,
    { ...options, menubar: menubar ? () => menubar.api : undefined },
    menuNative
  ) as MenuHandle
  useControllerEntry(options.controller, handle)
  React.useLayoutEffect(() => {
    if (!menubar) {
      return
    }
    const menus = barMenus.get(menubar.api) ?? new Set()
    barMenus.set(menubar.api, menus.add(handle.api))
    return () => {
      menus.delete(handle.api)
    }
  }, [menubar, handle])
  const [outlet] = React.useState(createOutlet)
  const found = hasChild(children, MenuContent)
  const [placed, place] = usePlacedContent(!!options.items && !found)
  return (
    <HandleScope handle={handle as unknown as PrimitiveHandle<never>}>
      <OutletContext.Provider value={outlet}>
        {/* A menu inside this one's content is no item of the menubar. */}
        <MenubarContext value={null}>
          <PlacedProvider value={place}>{children}</PlacedProvider>
        </MenubarContext>
        <PlacedProvider value={null}>
          {options.items && !placed && !found && (
            <MenuContent>
              <MenuItems items={options.items} />
            </MenuContent>
          )}
        </PlacedProvider>
        <PopupLayer
          handle={handle as never}
          outlet={outlet}
          modal={(options.modal ?? menubar?.state.modal) !== false}
          pressOutside
          pressThrough={(at) => {
            const trigger = menubar && menubarTriggerAt(menubar.api, at)
            if (trigger) {
              pressMenuTrigger(trigger, pressSource())
            }
            return !!trigger
          }}
        />
      </OutletContext.Provider>
    </HandleScope>
  )
}

type TriggerPartProps = Omit<
  PartProps<typeof Pressable, MenuTriggerState>,
  Clashing
> &
  Omit<MenuTriggerProps, "controller" | "shortcut"> & {
    /** Connects a trigger outside the menu, like one per row, to the menu with this controller. */
    controller?: MenuController<any>
  }

function TriggerPart({
  id,
  disabled,
  focusableWhenDisabled,
  payload,
  ...props
}: Omit<TriggerPartProps, "controller"> & { id?: string }) {
  const fallback = React.useId()
  const handle = useMenu()
  return usePressedPart(
    menu,
    "trigger",
    { id: id ?? fallback, disabled, focusableWhenDisabled, payload },
    mergeProps({ onTouchStart: landInMenus(handle.api) }, props),
    Pressable,
    (part) => () => pressMenuTrigger(part as never, pressSource())
  )
}

/**
 * The button that opens the menu: a `Pressable` with the button role and its
 * expanded state. A trigger outside the menu connects through `controller`.
 * @experimental
 */
const MenuTrigger = popupTrigger(menu, TriggerPart as never) as (
  props: TriggerPartProps
) => React.ReactElement | null

type ContextTriggerPartProps = PartProps<
  typeof Pressable,
  MenuContextTriggerState
> &
  Omit<MenuContextTriggerProps, "controller"> & {
    /** Connects an area outside the menu to the menu with this controller. */
    controller?: MenuController<any>
  }

/**
 * An area, a `Pressable`, that opens the menu at the touch on a long press.
 * A screen reader's long press opens it against the area, with focus on its
 * first item.
 * @experimental
 */
function MenuContextTrigger({ controller, ...props }: ContextTriggerPartProps) {
  const handle = useControllerTarget(controller as never, useNearest(menu))
  if (!handle) {
    const { disabled: _, payload: __, render: ___, ...rest } = props
    return <View {...(rest as object)} />
  }
  const part = <ContextTriggerPart {...props} />
  return controller ? (
    <HandleScope handle={handle as PrimitiveHandle<never>}>{part}</HandleScope>
  ) : (
    part
  )
}

function ContextTriggerPart({
  disabled,
  payload,
  ...props
}: Omit<ContextTriggerPartProps, "controller">) {
  const handle = useMenu()
  handle.instance.use(menuContextTrigger)
  const id = React.useId()
  const view = React.useRef<HostInstance>(null)
  const area = { id, disabled, payload }
  const open = (at: object, source: ChangeSource) =>
    openMenuContext(
      handle.instance.part("context-trigger", area) as never,
      at,
      source
    )
  return usePart(
    handle,
    "context-trigger",
    area,
    mergeProps(
      // eslint-disable-next-line react-hooks/refs -- mergeProps reads no ref and calls no handler during render.
      {
        ref: view,
        onTouchStart: landIn(handle.api),
        onLongPress: ({ nativeEvent }: GestureResponderEvent) =>
          open({ x: nativeEvent.pageX, y: nativeEvent.pageY }, pressSource()),
        // VoiceOver's double tap and hold is a real long press; an unlabeled
        // custom action would read "longpress".
        accessibilityActions:
          Platform.OS === "android" ? [{ name: "longpress" }] : undefined,
        onAccessibilityAction: ({
          nativeEvent,
        }: {
          nativeEvent: { actionName: string }
        }) =>
          nativeEvent.actionName === "longpress" &&
          view.current &&
          open(view.current, "virtual"),
      },
      props
    ),
    Pressable
  )
}

type ContentPartProps = PartProps<
  typeof View,
  MenuContentState & PresenceState & MenuPlacementState
> &
  Omit<MenuContentProps, "container" | "anchor"> & {
    /** Places the menu against this instead of its trigger: a view, like a ref's `current`, or a point in window coordinates. */
    anchor?: NativeAnchor | null
  } & ExitProps

/**
 * The popup that holds the items, a `View` with the menu role placed against
 * the trigger or the touch that opened it, with the placement in its state.
 * A submenu's opens beside its trigger. VoiceOver's escape gesture on it
 * closes it with the `"escape-key"` reason. Pass `onExit` to keep it on
 * screen while it animates out.
 * @experimental
 */
function MenuContent(props: ContentPartProps) {
  usePlaceContent()
  return useOutlet("content", <PlacedContent {...props} />)
}

const anchorSlots = ["trigger", "context-trigger"] as const

// Placement reads the popup's internals, which Menu's api keeps under
// `popupCore`; one object per menu, since placement is kept by api.
const popupApis = new WeakMap<object, { internal: unknown }>()
function popupApiOf(api: MenuHandle["api"]) {
  let popupApi = popupApis.get(api)
  if (!popupApi) {
    popupApis.set(api, (popupApi = { internal: api.internal.popupCore }))
  }
  return popupApi as never
}

// Rendered where the content renders, so it measures in that host.
function PlacedContent({
  side,
  align = "start",
  sideOffset,
  alignOffset,
  collisionPadding,
  arrowPadding,
  anchor,
  finalFocus,
  keepMounted,
  ...props
}: ContentPartProps) {
  const handle = useMenu()
  const nested = handle.api.root() !== handle.api
  const aside =
    nested || handle.api.menubar()?.internal.orientation() === "vertical"
  const mounted = React.useSyncExternalStore(
    handle.instance.subscribe,
    () => handle.state.mounted
  )
  const sheet = presentsAsSheet(handle as never)
  const placement = usePlacement(
    popupApiOf(handle.api),
    useHost(),
    props.style,
    mounted && !sheet,
    anchorSlots
  )
  const placed = usePlaced(placement)
  // A menu its menubar's next menu replaced leaves at once: the next one's
  // Modal can't show while this one's is up.
  const { onExit } = props
  const replaced = () =>
    !nested &&
    handle.api.modalSetting() !== false &&
    !!handle.api.menubar()?.isOpen()
  return usePart(
    handle,
    "content",
    {
      side: side ?? (aside ? (I18nManager.isRTL ? "left" : "right") : "bottom"),
      align,
      sideOffset: sideOffset ?? (nested ? 0 : 4),
      alignOffset,
      collisionPadding,
      arrowPadding,
      anchor: anchor as never,
      finalFocus,
      keepMounted,
    },
    mergeProps(
      {
        ref: placement.content,
        style: sheet
          ? undefined
          : {
              position: "absolute",
              top: placed?.y,
              opacity: placed ? undefined : 0,
              ...(placed && fromLeft(placed.x)),
            },
        // The Modal's host isolates it, popups beside it included.
        accessibilityViewIsModal: false,
        onAccessibilityEscape: () => layerInput()?.escape(handle.api),
        onTouchStart: landIn(handle.api),
      },
      {
        ...props,
        onExit: sheetExit(
          handle as never,
          onExit && ((done: () => void) => (replaced() ? done() : onExit(done)))
        ),
        ...withState<MenuContentState & PresenceState, MenuPlacementState>(
          props,
          () => ({ ...placed?.state })
        ),
      }
    ),
    View
  )
}

// Keyboard focus on an item highlights it, as the web's focus does.
function useHighlightOnFocus(key: string) {
  const handle = useMenu()
  return {
    onFocus: () => handle.api.internal.highlight(key, { focus: false }),
  }
}

/**
 * An action, a `Pressable` with the menu item role. Pressing it runs its
 * `onSelect` and the menu's `onAction`, and closes the menu, unless
 * `closeOnSelect` is false. Its label is its text, or `label`.
 * @experimental
 */
function MenuItem({
  value,
  label,
  disabled,
  closeOnSelect,
  destructive,
  onSelect,
  children,
  ...props
}: Omit<PartProps<typeof Pressable, MenuItemState>, Clashing> &
  Omit<MenuItemProps, "shortcut">) {
  const id = React.useId()
  return usePart(
    useMenu(),
    "item",
    {
      id,
      value,
      label: itemLabel(label, children),
      disabled,
      closeOnSelect,
      destructive,
      onSelect,
    },
    mergeProps(useHighlightOnFocus(id), { ...props, children }),
    Pressable
  )
}

/**
 * An item that checks and unchecks an option, a `Pressable` with the
 * checkbox role and its checked state.
 * @experimental
 */
function MenuCheckboxItem({
  value,
  label,
  disabled,
  checked,
  defaultChecked,
  onCheckedChange,
  closeOnSelect,
  children,
  ...props
}: Omit<PartProps<typeof Pressable, MenuCheckboxItemState>, Clashing> &
  MenuCheckboxItemProps) {
  const handle = useMenu()
  handle.instance.use(menuCheckable)
  const indicator = React.useMemo(
    () => ({ item: "checkbox-item" as const, itemKey: value }),
    [value]
  )
  return (
    <ItemContext.Provider value={indicator}>
      {usePart(
        handle,
        "checkbox-item",
        {
          value,
          label: itemLabel(label, children),
          disabled,
          checked,
          defaultChecked,
          onCheckedChange,
          closeOnSelect,
        },
        mergeProps(useHighlightOnFocus(value), { ...props, children }),
        Pressable
      )}
    </ItemContext.Provider>
  )
}

/**
 * Radio items that share one value, a `View` with the group role. `T` is
 * inferred from `value`, `defaultValue` or `onValueChange`.
 * @experimental
 */
function MenuRadioGroup<T extends string = string>({
  name,
  value,
  defaultValue,
  onValueChange,
  ...props
}: Omit<PartProps<typeof View, MenuRadioGroupState>, Clashing> &
  MenuRadioGroupProps<T>) {
  const handle = useMenu()
  handle.instance.use(menuCheckable)
  const generated = React.useId()
  const group = name ?? generated
  return (
    <RadioGroupContext.Provider value={group}>
      {usePart(
        handle,
        "radio-group",
        {
          id: group,
          name: group,
          value,
          defaultValue,
          onValueChange: onValueChange as MenuRadioGroupProps["onValueChange"],
        } as never,
        props as Record<string, unknown>,
        View
      )}
    </RadioGroupContext.Provider>
  )
}

/**
 * An item in a `MenuRadioGroup`, a `Pressable` with the radio role and its
 * checked state. Pressing it checks its value.
 * @experimental
 */
function MenuRadioItem({
  value,
  label,
  disabled,
  closeOnSelect,
  children,
  ...props
}: Omit<PartProps<typeof Pressable, MenuRadioItemState>, Clashing> &
  MenuRadioItemProps) {
  const handle = useMenu()
  handle.instance.use(menuCheckable)
  const group = React.useContext(RadioGroupContext)
  const indicator = React.useMemo(
    () => ({ item: "radio-item" as const, itemKey: value, group: group ?? "" }),
    [value, group]
  )
  const highlight = useHighlightOnFocus(`${group}:${value}`)
  if (!group) {
    throw new Error("<MenuRadioItem> must be used inside <MenuRadioGroup>.")
  }
  return (
    <ItemContext.Provider value={indicator}>
      {usePart(
        handle,
        "radio-item",
        {
          group,
          value,
          label: itemLabel(label, children),
          disabled,
          closeOnSelect,
        },
        mergeProps(highlight, { ...props, children }),
        Pressable
      )}
    </ItemContext.Provider>
  )
}

/**
 * The check or dot inside a checkbox or radio item, a `View` hidden from
 * screen readers. Rendered while the item is checked, or always with
 * `keepMounted`.
 * @experimental
 */
const MenuItemIndicator = notLabel(function MenuItemIndicator({
  keepMounted,
  ...props
}: PartProps<typeof View, MenuItemIndicatorState> & MenuItemIndicatorProps) {
  const handle = useMenu()
  handle.instance.use(menuCheckable)
  const id = React.useId()
  const item = React.useContext(ItemContext)
  if (!item) {
    throw new Error(
      "<MenuItemIndicator> must be used inside a checkbox or radio item."
    )
  }
  return usePart(
    handle,
    "item-indicator",
    { id, ...item, keepMounted },
    props as Record<string, unknown>,
    View
  )
})

/**
 * An icon inside an item or a submenu trigger, a `View`. Screen readers skip
 * it, and `mirror` flips it when the app runs right to left.
 * @experimental
 */
const MenuItemIcon = notLabel(function MenuItemIcon({
  mirror,
  ...props
}: PartProps<typeof View, MenuItemIconState> & MenuItemIconProps) {
  const handle = useMenu()
  handle.instance.use(menuItemIcons)
  return usePart(
    handle,
    "item-icon",
    { id: React.useId(), mirror },
    props as Record<string, unknown>,
    View
  )
})

/**
 * A group of items, a `View` with the group role, named by its
 * `MenuGroupLabel`.
 * @experimental
 */
function MenuGroup(props: PartProps<typeof View>) {
  const id = React.useId()
  return (
    <GroupContext.Provider value={id}>
      {usePart(
        useMenu(),
        "group",
        { id },
        props as Record<string, unknown>,
        View
      )}
    </GroupContext.Provider>
  )
}

/**
 * The group's heading, a `Text`, which names the group.
 * @experimental
 */
function MenuGroupLabel(props: PartProps<typeof Text>) {
  const radioGroup = React.useContext(RadioGroupContext)
  const plainGroup = React.useContext(GroupContext)
  const group = radioGroup ?? plainGroup
  if (!group) {
    throw new Error(
      "<MenuGroupLabel> must be used inside <MenuGroup> or <MenuRadioGroup>."
    )
  }
  return usePart(
    useMenu(),
    "group-label",
    { group },
    props as Record<string, unknown>,
    Text
  )
}

/**
 * A line between items or groups, a `View` hidden from screen readers.
 * @experimental
 */
const MenuSeparator: MenuParts["Separator"] = parts.Separator

/**
 * The props of `MenuSub`.
 * @experimental
 */
type MenuSubProps = Pick<
  MenuOptions,
  | "open"
  | "defaultOpen"
  | "onOpenChange"
  | "onOpenChangeComplete"
  | "loop"
  | "delay"
  | "controller"
  | "debug"
> & { children?: React.ReactNode }

/**
 * A submenu. Put its `MenuSubTrigger` and `MenuSubContent` inside, in a
 * menu's content. Its content renders beside the menu, in the same host.
 * @experimental
 */
function MenuSub({ children, ...options }: MenuSubProps) {
  const parent = useMenu()
  const handle = usePrimitive(
    menu,
    { ...options, parent: parent.api } as never,
    menuNative
  ) as MenuHandle
  const [outlet] = React.useState(createOutlet)
  return (
    <HandleScope handle={handle as unknown as PrimitiveHandle<never>}>
      <OutletContext.Provider value={outlet}>
        {children}
        <PopupLayer handle={handle as never} outlet={outlet} modal={false} />
      </OutletContext.Provider>
    </HandleScope>
  )
}

/**
 * The item that opens its submenu, a `Pressable` with the menu item role and
 * its expanded state. Pressing it opens the submenu.
 * @experimental
 */
function MenuSubTrigger({
  disabled,
  ...props
}: Omit<PartProps<typeof Pressable, MenuTriggerState>, Clashing> &
  MenuSubTriggerProps) {
  const id = React.useId()
  const handle = useMenu()
  return usePressedPart(
    menu,
    "trigger",
    { id, disabled },
    mergeProps(
      {
        onFocus: () =>
          handle.api.parentMenu()?.internal.highlight(id, { focus: false }),
      },
      props
    ),
    Pressable,
    (part) => () => pressMenuTrigger(part as never, pressSource())
  )
}

/**
 * The submenu's popup, placed beside its trigger.
 * @experimental
 */
const MenuSubContent = MenuContent

/**
 * Renders a data menu's items as bare parts. Used by `<Menu items>` when you
 * place no `MenuContent` of your own, and available for custom layouts.
 * @experimental
 */
function MenuItems({ items }: { items: MenuData }) {
  return items.map((entry, index) => {
    const item: MenuDataItem =
      typeof entry === "string" ? { value: entry, label: entry } : entry
    switch (item.type) {
      case undefined:
      case "item":
        return (
          <MenuItem
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            closeOnSelect={item.closeOnSelect}
            destructive={item.destructive}
          >
            <Text>{item.label}</Text>
          </MenuItem>
        )
      case "separator":
        return <MenuSeparator key={`separator-${index}`} />
      case "group":
        return (
          <MenuGroup key={`group-${index}`}>
            {item.label && <MenuGroupLabel>{item.label}</MenuGroupLabel>}
            <MenuItems items={item.items} />
          </MenuGroup>
        )
      case "checkbox":
        return (
          <MenuCheckboxItem
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            checked={item.checked}
            defaultChecked={item.defaultChecked}
            closeOnSelect={item.closeOnSelect}
          >
            <Text>{item.label}</Text>
          </MenuCheckboxItem>
        )
      case "radio-group":
        return (
          <MenuRadioGroup
            key={item.name}
            name={item.name}
            value={item.value}
            defaultValue={item.defaultValue}
          >
            {item.label && <MenuGroupLabel>{item.label}</MenuGroupLabel>}
            {item.items.map((radio) => (
              <MenuRadioItem
                key={radio.value}
                value={radio.value}
                disabled={radio.disabled}
              >
                <Text>{radio.label}</Text>
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        )
      case "submenu":
        return (
          <MenuSub key={`submenu-${index}`}>
            <MenuSubTrigger disabled={item.disabled}>
              <Text>{item.label}</Text>
            </MenuSubTrigger>
            <MenuSubContent>
              <MenuItems items={item.items} />
            </MenuSubContent>
          </MenuSub>
        )
    }
  })
}

export { createMenuController } from "@ui-sdk/core/menu"
export type {
  MenuActionDetails,
  MenuApi,
  MenuCheckboxItemProps,
  MenuCheckboxItemState,
  MenuCheckedChangeDetails,
  MenuCheckedChangeReason,
  MenuContentProps,
  MenuContentState,
  MenuContextTriggerProps,
  MenuContextTriggerState,
  MenuController,
  MenuData,
  MenuDataItem,
  MenuDismissReason,
  MenuFinalFocus,
  MenuItemIconProps,
  MenuItemIconState,
  MenuItemIndicatorProps,
  MenuItemIndicatorState,
  MenuItemProps,
  MenuItemState,
  MenuOpenChangeReason,
  MenuOpenOptions,
  MenuOptions,
  MenuPayloadChangeReason,
  MenuPrimitive,
  MenuRadioGroupProps,
  MenuRadioGroupState,
  MenuRadioItemProps,
  MenuRadioItemState,
  MenuSubTriggerProps,
  MenuTriggerProps,
  MenuTriggerState,
  MenuValueChangeDetails,
  MenuValueChangeReason,
} from "@ui-sdk/core/menu"

export {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuItemIndicator,
  MenuItems,
  type MenuPlacementState,
  type MenuProps,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  type MenuSubProps,
  MenuSubTrigger,
  MenuTrigger,
  type NativeAnchor,
}
