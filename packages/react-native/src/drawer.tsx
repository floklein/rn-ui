import type { dialog } from "@ui-sdk/core/dialog"
import {
  drawer,
  type DrawerBackdropState,
  type DrawerContentProps,
  type DrawerContentState,
  type DrawerController,
  type DrawerHandleState,
  type DrawerKeyframes,
  type DrawerOptions,
  type DrawerOutletState,
} from "@ui-sdk/core/drawer"
import { drawerNative, nativeSheet } from "@ui-sdk/core/native"
import * as React from "react"
import {
  Animated,
  type HostInstance,
  type LayoutChangeEvent,
  Pressable,
} from "react-native"
import { useControllerEntry, useControllerTarget } from "./controller-target"
import {
  type DialogParts,
  dialogParts,
  type TriggerPartProps,
} from "./dialog-parts"
import { layerInput } from "./native-host"
import { landIn } from "./overlay-host"
import {
  createOutlet,
  OutletContext,
  PopupLayer,
  useOutlet,
} from "./popup-parts"
import { mergeProps, renderElement } from "./render-element"
import {
  motions,
  SheetFrame,
  SheetRoot,
  towardEdge,
  useLayout,
  useSheetMotion,
  vertical,
} from "./sheet-frame"
import {
  HandleScope,
  type PartProps,
  type PrimitiveHandle,
  useHandle,
  useNearest,
  usePart,
  usePrimitive,
} from "./use-primitive"

const parts = dialogParts(drawer as unknown as typeof dialog, drawerNative)

// Typed as a Pressable, so its props name no React Native internals.
const AnimatedPressable: typeof Pressable = Animated.createAnimatedComponent(
  Pressable
) as never

type ContentPartProps = PartProps<typeof Animated.View, DrawerContentState> &
  Omit<DrawerContentProps, "container">

type RootProps = Omit<
  DrawerOptions,
  "container" | "modal" | "driver" | "themeColor" | "preventEdgeSwipe"
> & {
  /**
   * `true`: the drawer renders in a `Modal` over the screen, and a press
   * outside it only closes it. `false`: a drawer beside the screen, rendered
   * in the app's `OverlayHost`. With `modalAbove`, it renders there too.
   * @defaultValue true
   */
  modal?: boolean
  children?: React.ReactNode
}

/**
 * The props of `Drawer`.
 * @experimental
 */
type DrawerProps = RootProps

// A `Modal` takes every press, so a drawer the page stays usable beside renders in the host.
const inModal = (options: RootProps) =>
  options.modal !== false && options.modalAbove === undefined

/**
 * A dialog presented as a sheet that slides in from an edge and follows a
 * finger. Put its trigger, backdrop and content inside. Its entry imports
 * `react-native-gesture-handler`, which the app installs and renders at its
 * root; the drawer renders its own inside its `Modal`.
 * @experimental
 */
function Drawer({ children, ...options }: DrawerProps) {
  const parent = useNearest(drawer)
  const handle = usePrimitive(drawer, options, drawerNative)
  useControllerEntry(options.controller, handle)
  const [outlet] = React.useState(createOutlet)
  const motion = useSheetMotion(handle.api, parent?.api)
  // eslint-disable-next-line react-hooks/immutability -- The motion is a mutable object the gestures read, not React state.
  motion.modal = inModal(options)
  return (
    <HandleScope handle={handle as unknown as PrimitiveHandle<never>}>
      <OutletContext.Provider value={outlet}>
        {children}
        <PopupLayer
          handle={handle}
          outlet={outlet}
          modal={motion.modal}
          Root={SheetRoot}
          sheet={false}
        />
      </OutletContext.Provider>
    </HandleScope>
  )
}

/**
 * The button that opens the drawer: a `Pressable` with the button role.
 * @experimental
 */
const DrawerTrigger: (
  props: Omit<TriggerPartProps, "controller"> & {
    controller?: DrawerController<any, any>
  }
) => React.ReactElement | null = parts.Trigger

/**
 * A `Pressable` behind the drawer, dimmed as the drawer rises: its opacity
 * follows the drawer, so give it a color like `#00000033`. A press on it
 * closes the drawer with the `"outside-press"` reason, unless the page is
 * usable beside the drawer, when presses go through.
 * @experimental
 */
function DrawerBackdrop(
  props: PartProps<typeof AnimatedPressable, DrawerBackdropState>
) {
  const handle = useHandle(drawer)
  const motion = motions.get(handle.api)!
  const { dim } = useLayout(motion).ranges
  const opacity = React.useMemo(
    () =>
      Animated.multiply(
        motion.extent.interpolate({
          inputRange: [dim[0], Math.max(dim[1], dim[0] + 1)],
          outputRange: [0, 1],
          extrapolate: "clamp",
        }),
        motion.fade
      ),
    [motion, dim]
  )
  const element = usePart(
    drawer,
    "backdrop",
    {},
    mergeProps(
      {
        accessible: false,
        focusable: false,
        onPress: () => layerInput()?.outsidePress(),
        pointerEvents: handle.state.interactive ? "none" : "auto",
      },
      props as Record<string, unknown>,
      {
        style: (state: DrawerBackdropState, interaction: never) => [
          typeof props.style === "function"
            ? props.style(state, interaction)
            : props.style,
          { opacity },
        ],
      }
    ),
    AnimatedPressable
  )
  return useOutlet("backdrop", element)
}

/**
 * The drawer itself, an `Animated.View` at its edge that follows a finger.
 * A drag on it, or on a scroll view inside it at its start, moves the drawer;
 * a scroll view scrolled away from its start scrolls. VoiceOver's escape
 * gesture closes it with the `"escape-key"` reason.
 * @experimental
 */
function DrawerContent({
  initialFocus,
  finalFocus,
  keepMounted,
  style,
  ...props
}: ContentPartProps) {
  const handle = useHandle(drawer)
  const motion = motions.get(handle.api)!
  const { side } = handle.state
  // Each drawer open above scales it back by 4%, as the web's docs suggest.
  const stepBack = React.useMemo(
    () =>
      motion.stack.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }),
    [motion]
  )
  const view = React.useRef<HostInstance>(null)
  // A new node would make Animated call the content's ref again, which
  // shows the popup's layer again, over any drawer open above it.
  const translate = React.useMemo(
    () =>
      Animated.multiply(
        Animated.subtract(motion.size, motion.extent),
        towardEdge(side)
      ),
    [motion, side]
  )
  const opacity = React.useMemo(
    () =>
      Animated.multiply(
        motion.size.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
          extrapolate: "clamp",
        }),
        motion.fade
      ),
    [motion]
  )
  const laidOut = () => nativeSheet(handle.api).input?.layout()
  const element = usePart(
    drawer,
    "content",
    { initialFocus, finalFocus, keepMounted },
    mergeProps(
      // eslint-disable-next-line react-hooks/refs -- mergeProps reads no ref and calls no handler during render.
      {
        ref: view,
        // The Modal's host isolates it, popups beside it included.
        accessibilityViewIsModal: false,
        onAccessibilityEscape: () => layerInput()?.escape(handle.api),
        onTouchStart: landIn(handle.api),
        onLayout(event: LayoutChangeEvent) {
          const { width, height } = event.nativeEvent.layout
          motion.lay({ content: vertical(side) ? height : width })
          laidOut()
        },
      },
      props as Record<string, unknown>,
      {
        onExit: motion.exitWith,
        style: (state: DrawerContentState, interaction: never) => [
          typeof style === "function" ? style(state, interaction) : style,
          {
            opacity,
            transform: [
              vertical(side)
                ? { translateY: translate }
                : { translateX: translate },
              { scale: stepBack },
            ],
          },
        ],
      }
    ),
    Animated.View
  )
  const viewport = element && (
    <SheetFrame api={handle.api} motion={motion} side={side} content={view}>
      {element}
    </SheetFrame>
  )
  return useOutlet("content", viewport)
}

/**
 * The grabber, a `Pressable` VoiceOver and TalkBack adjust like a slider.
 * Pressing it moves to the next snap point; increment and decrement step.
 * Name it, like `aria-label="Resize"`.
 * @experimental
 */
function DrawerHandle(props: PartProps<typeof Pressable, DrawerHandleState>) {
  return usePart(
    drawer,
    "handle",
    {},
    {
      accessibilityRole: "adjustable",
      ...props,
      accessibilityActions: [
        { name: "increment" },
        { name: "decrement" },
        ...(props.accessibilityActions ?? []),
      ],
    } as Record<string, unknown>,
    Pressable
  )
}

/**
 * The drawer's title, a `Text` with the header role, which names the drawer
 * and takes the screen reader's focus when it opens.
 * @experimental
 */
const DrawerTitle: DialogParts["Title"] = parts.Title

/**
 * Describes the drawer while it's rendered, in a `Text`.
 * @experimental
 */
const DrawerDescription: DialogParts["Description"] = parts.Description

/**
 * A `Pressable` that closes the drawer. An `action` runs first, and a
 * Promise it returns keeps the drawer open until it settles.
 * @experimental
 */
const DrawerClose: DialogParts["Close"] = parts.Close

type OutletProps = PartProps<typeof Animated.View, DrawerOutletState> & {
  /** Keyframes it plays as the drawer expands, like `{ scale: [1, 0.94] }`: the first while collapsed, the last at the largest snap point. Transforms, `opacity` and the other styles the native driver animates. */
  keyframes?: DrawerKeyframes
  /** Connects an outlet outside the drawer, like the app's shell, to the drawer with this controller. */
  controller?: DrawerController<any, any>
}

const transforms = new Set([
  "scale",
  "scaleX",
  "scaleY",
  "translateX",
  "translateY",
  "rotate",
  "rotateX",
  "rotateY",
  "rotateZ",
  "skewX",
  "skewY",
  "perspective",
])

// Pixel lengths become numbers, as native styles take them.
const outputOf = (values: (string | number)[]) =>
  values.every((value) => typeof value === "number" || /px$/.test(value))
    ? values.map((value) => parseFloat(String(value)))
    : values.map(String)

function keyframeStyle(
  extent: Animated.Value,
  [lower, upper]: [number, number],
  keyframes: DrawerKeyframes
) {
  const style: Record<string, unknown> = {}
  const transform: Record<string, unknown>[] = []
  for (const [name, values] of Object.entries(keyframes)) {
    const span = Math.max(upper - lower, 1)
    const value = extent.interpolate({
      inputRange: values.map(
        (_, index) => lower + (span * index) / Math.max(values.length - 1, 1)
      ),
      outputRange: outputOf(values) as number[],
      extrapolate: "clamp",
    })
    if (transforms.has(name)) {
      transform.push({ [name]: value })
    } else {
      style[name] = value
    }
  }
  return transform.length ? { ...style, transform } : style
}

/**
 * A view that follows the drawer, like the screen behind it: an
 * `Animated.View` that plays its `keyframes` as the drawer expands. Outside
 * the drawer, pass the drawer's `controller`.
 * @experimental
 */
function DrawerOutlet({ controller, ...props }: OutletProps) {
  const handle = useControllerTarget(controller, useNearest(drawer))
  const { keyframes: _, render, ...rest } = props
  if (!handle) {
    return renderElement(Animated.View, rest, render, { open: false })
  }
  const part = <OutletPart {...props} />
  return controller ? <HandleScope handle={handle}>{part}</HandleScope> : part
}

function OutletPart({
  keyframes,
  style,
  ...props
}: Omit<OutletProps, "controller">) {
  const handle = useHandle(drawer)
  const motion = motions.get(handle.api)!
  const { expand } = useLayout(motion).ranges
  const follow = keyframes
    ? keyframeStyle(motion.extent, expand, keyframes)
    : undefined
  return usePart(
    drawer,
    "outlet",
    { keyframes },
    {
      ...props,
      style: (state: DrawerOutletState, interaction: never) => [
        typeof style === "function" ? style(state, interaction) : style,
        follow,
      ],
    } as Record<string, unknown>,
    Animated.View
  )
}

export { createDrawerController, sheetPhysics } from "@ui-sdk/core/drawer"
export type {
  DrawerApi,
  DrawerBackdropState,
  DrawerContentProps,
  DrawerContentState,
  DrawerController,
  DrawerDismissAttemptDetails,
  DrawerDismissReason,
  DrawerHandleState,
  DrawerKeyframes,
  DrawerOpenChangeReason,
  DrawerOptions,
  DrawerOutletProps,
  DrawerOutletState,
  DrawerPayloadChangeReason,
  DrawerPrimitive,
  DrawerSide,
  DrawerSnapPointChangeReason,
  DrawerTriggerProps,
  SheetPhysics,
  SnapPoint,
} from "@ui-sdk/core/drawer"

export {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHandle,
  DrawerOutlet,
  type DrawerProps,
  DrawerTitle,
  DrawerTrigger,
}
