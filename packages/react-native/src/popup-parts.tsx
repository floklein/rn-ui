import { pressTrigger } from "@ui-sdk/core/native"
import * as React from "react"
import { Modal, Platform, Pressable, StyleSheet } from "react-native"
import { Carried, carry, useCarried } from "./carried-context"
import { useControllerTarget } from "./controller-target"
import { layerInput, pressSource } from "./native-host"
import { landIn, ModalHost, useHosted } from "./overlay-host"
import { mergeProps, renderElement } from "./render-element"
import {
  HandleScope,
  type PrimitiveHandle,
  useHandle,
  useNearest,
  usePart,
  usePressedPart,
} from "./use-primitive"

// No bridge spans a hover popup's trigger and content on native, so a
// pointer gets this long to cross from one to the other (WCAG 1.4.13).
const closeDelayFloor = 100

type PopupHandle = PrimitiveHandle<any> & {
  state: { mounted: boolean; modal: unknown; presentation?: string }
}

// Filled by the sheet entry, so popup entries carry none of its code.
const sheetPresentation: {
  Sheet?: React.ComponentType<{
    handle: PopupHandle
    backdrop: React.ReactNode
    children: React.ReactNode
  }>
  exit?: (api: object) => (done: () => void) => void
} = {}

const presentsAsSheet = (handle: PopupHandle) =>
  handle.state.presentation === "sheet" && !!sheetPresentation.Sheet

function sheetExit(
  handle: PopupHandle,
  onExit: ((done: () => void) => void) | undefined
) {
  return presentsAsSheet(handle) ? sheetPresentation.exit!(handle.api) : onExit
}

// The backdrop and content, which the root renders together in a host, or in
// one `Modal` when modal, so the backdrop sits under the content. The header
// is the input a list presented as a sheet moves into its content.
type Slot = "backdrop" | "content" | "header"
type Outlet = {
  get: () => { [S in Slot]?: React.ReactNode }
  set: (slot: Slot, element: React.ReactNode) => void
  subscribe: (listener: () => void) => () => void
}

function createOutlet() {
  let slots: ReturnType<Outlet["get"]> = {}
  const listeners = new Set<() => void>()
  const outlet: Outlet = {
    get: () => slots,
    set(slot, element) {
      if (slots[slot] === element) {
        return
      }
      slots = { ...slots, [slot]: element }
      listeners.forEach((listener) => listener())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
  return outlet
}

const OutletContext = carry("Outlet", React.createContext<Outlet | null>(null))

function useOutlet(slot: Slot, element: React.ReactNode) {
  const outlet = React.useContext(OutletContext)!
  const values = useCarried()
  React.useLayoutEffect(() => {
    outlet.set(
      slot,
      element ? <Carried values={values}>{element}</Carried> : null
    )
  })
  React.useLayoutEffect(() => () => outlet.set(slot, null), [outlet, slot])
  return null
}

function restoreFocus(focus: {
  restoring: boolean
  view: { focus: () => void } | null
}) {
  focus.restoring = !!focus.view
  focus.view?.focus()
}

// While a list presents as a sheet, its input renders in the header at the
// top of the content, as on the web. Moving mounts a new `TextInput`, so an
// input that held focus takes it back where it lands.
function useSheetInput(handle: PopupHandle) {
  const inHeader = React.useSyncExternalStore(
    handle.instance.subscribe,
    () => presentsAsSheet(handle) && !!handle.state.open
  )
  const [focus] = React.useState(() => ({
    held: false,
    restoring: false,
    moved: false,
    view: null as { focus: () => void } | null,
  }))
  const at = React.useRef(inHeader)
  React.useLayoutEffect(() => {
    if (at.current !== inHeader) {
      at.current = inHeader
      // The header renders the moved input in a commit after this one.
      // Android won't show the keyboard the old input's unmount hid for a
      // view it hasn't mounted, which comes a frame after the layout event.
      if (focus.held) {
        queueMicrotask(() => {
          if (Platform.OS === "android") {
            focus.moved = true
          } else {
            restoreFocus(focus)
          }
        })
      }
    }
  })
  const [props] = React.useState(() => ({
    onLayout() {
      if (focus.moved) {
        focus.moved = false
        requestAnimationFrame(() => restoreFocus(focus))
      }
    },
    ref(view: { focus: () => void } | null) {
      focus.view = view
      return () => {
        if (focus.view === view) {
          focus.view = null
        }
      }
    },
    onFocus: () => void (focus.held = true),
    onBlur: () => void (focus.held = false),
  }))
  // Focus coming back after the move isn't a person focusing the input.
  const [restored] = React.useState(() => () => {
    const was = focus.restoring
    focus.restoring = false
    return was
  })
  return { inHeader, props, restored }
}

function SheetInput({
  inHeader,
  children,
}: {
  inHeader: boolean
  children: React.ReactNode
}) {
  useOutlet("header", inHeader ? children : null)
  return inHeader ? null : children
}

function SheetHeader({ handle }: { handle: PopupHandle }) {
  const outlet = React.useContext(OutletContext)!
  const { header } = React.useSyncExternalStore(outlet.subscribe, outlet.get)
  return usePart(handle, "header", {}, { children: header })
}

// A modal popup's layer is a `Modal` carrying a host of its own.
function PopupLayer({
  handle,
  outlet,
  pressOutside,
  pressThrough,
  modal = handle.state.modal !== false,
  Root = React.Fragment,
  sheet = presentsAsSheet(handle),
}: {
  handle: PopupHandle
  outlet: Outlet
  pressOutside?: boolean
  /** Takes a press on the backdrop at a point in window coordinates before it counts as outside, and returns whether it did. */
  pressThrough?: (at: { x: number; y: number }) => boolean
  modal?: boolean
  Root?: React.ComponentType<{ children: React.ReactNode }>
  /** Whether it presents in the sheet entry's sheet. Drawer is a sheet of its own. */
  sheet?: boolean
}) {
  const { backdrop, content } = React.useSyncExternalStore(
    outlet.subscribe,
    outlet.get
  )
  const mounted = React.useSyncExternalStore(
    handle.instance.subscribe,
    () => handle.state.mounted
  )
  // A closed sheet's transparent chrome would still take touches on Android,
  // which doesn't skip invisible views when it hit-tests.
  const Sheet = sheet && mounted ? sheetPresentation.Sheet! : undefined
  const shown = Sheet ? (
    <Sheet handle={handle} backdrop={backdrop}>
      {content}
    </Sheet>
  ) : (
    <>
      {pressOutside && modal && (
        <Pressable
          accessible={false}
          focusable={false}
          style={StyleSheet.absoluteFill}
          onPress={({ nativeEvent }) =>
            pressThrough?.({ x: nativeEvent.pageX, y: nativeEvent.pageY }) ||
            layerInput()?.outsidePress()
          }
        />
      )}
      {backdrop}
      {content}
    </>
  )
  const layer = modal ? (
    <Modal
      visible={mounted && !!content}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => {
        layerInput()?.back()
      }}
    >
      <Root>
        <ModalHost>{shown}</ModalHost>
      </Root>
    </Modal>
  ) : (
    shown
  )
  return useHosted(layer, mounted, {
    component: handle.primitive.name,
    id: handle.instance.id,
    modal,
  })
}

type TriggerProps = {
  id?: string
  disabled?: boolean
  focusableWhenDisabled?: boolean
  payload?: unknown
  controller?: object
  render?: unknown
}

// A popup's trigger, which a controller can connect from outside it. Until
// the popup it names mounts, it's a plain button. `Connected` renders it once
// it has, in place of the part that presses the popup's trigger.
function popupTrigger(
  primitive: PopupHandle["primitive"],
  Connected?: React.ComponentType<Omit<TriggerProps, "controller">>
) {
  function TriggerPart({
    id,
    disabled,
    focusableWhenDisabled,
    payload,
    ...props
  }: Omit<TriggerProps, "controller">) {
    const fallback = React.useId()
    const handle = useHandle(primitive)
    return usePressedPart(
      primitive,
      "trigger",
      { id: id ?? fallback, disabled, focusableWhenDisabled, payload },
      mergeProps(
        { onTouchStart: landIn(handle.api) },
        props as Record<string, unknown>
      ),
      Pressable,
      (part) => () => pressTrigger(part, pressSource())
    )
  }

  return function Trigger({ controller, ...props }: TriggerProps) {
    const handle = useControllerTarget(
      controller as never,
      useNearest(primitive)
    )
    if (!handle) {
      const { disabled, focusableWhenDisabled, render, ...rest } = props
      return renderElement(
        Pressable,
        {
          accessibilityRole: "button",
          accessibilityState: { disabled: !!disabled },
          disabled: disabled && !focusableWhenDisabled,
          ...rest,
        },
        render as never,
        { open: false, disabled: !!disabled }
      )
    }
    const Part = Connected ?? TriggerPart
    const part = <Part {...props} />
    return controller ? <HandleScope handle={handle}>{part}</HandleScope> : part
  }
}

export {
  closeDelayFloor,
  createOutlet,
  type Outlet,
  OutletContext,
  PopupLayer,
  popupTrigger,
  presentsAsSheet,
  sheetExit,
  SheetHeader,
  SheetInput,
  sheetPresentation,
  useOutlet,
  useSheetInput,
}
