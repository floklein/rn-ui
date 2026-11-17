import type { Part } from "../kernel/primitive-types"
import type { Layer } from "../platform/layers"
import type { PhysicalSide } from "../platform/sides"
import type { PopupCore } from "./create-popup"

/**
 * The shared spring a sheet settles with, from one extent to another in px
 * from its edge: `extentAt` the elapsed ms, landing after `duration` ms. With
 * reduced motion, a short eased move instead.
 * @experimental
 */
type NativeSheetSpring = {
  from: number
  to: number
  duration: number
  extentAt: (elapsed: number) => number
  /** With reduced motion, an open or a close fades the sheet where it rests instead of sliding it. */
  fade?: "in" | "out"
}

/**
 * The extents over which the backdrop dims, from 0 to 1, and over which an
 * outlet plays its keyframes, from the first to the last.
 * @experimental
 */
type NativeSheetRanges = { dim: [number, number]; expand: [number, number] }

/**
 * The scroll view under a touch on a sheet: how far it's scrolled forward,
 * away from the sheet's edge, and how far it can go, in px.
 * @experimental
 */
type NativeScrollArea = {
  position: number
  max: number
  /** Scrolls it to `position`, forward from its start. */
  scrollTo: (position: number) => void
}

/**
 * What the native host does for a sheet: its sizes, and moving its view.
 * @experimental
 */
type NativeSheetView = {
  /** The screen's and the sheet's own size along its axis, once both are laid out. */
  measure: () => { container: number; content: number } | undefined
  /** Shows the sheet `extent` px out from its edge, stopping any settle. */
  move: (extent: number) => void
  /** Plays the spring and calls `done` when it lands, unless a move or another settle stops it first. */
  settle: (spring: NativeSheetSpring, done: () => void) => void
  /** The snap points resolved again, which moves these ranges. */
  ranges: (ranges: NativeSheetRanges) => void
  /** Whether the device asks for reduced motion. */
  reducedMotion: () => boolean
}

/**
 * What the native host feeds a sheet: its layout and one finger's touch, at
 * its position on screen. `down` answers whether the sheet takes the touch:
 * when it doesn't, a scroll view under it scrolls on its own. When it does,
 * the host keeps that scroll view from scrolling and the sheet scrolls it.
 * `move` answers whether the sheet is now dragging or scrolling, so the host
 * claims the touch, or let it go.
 * @experimental
 */
type NativeSheetInput = {
  side: () => PhysicalSide
  /** The sheet or its container changed size. */
  layout: () => void
  down: (x: number, y: number, area: NativeScrollArea | null) => boolean
  move: (x: number, y: number) => "claim" | "release" | undefined
  /** The finger lifted at `velocity` px/ms, on screen. */
  up: (velocity: { x: number; y: number }) => void
  cancel: () => void
}

type Bridge = { view?: NativeSheetView; input?: NativeSheetInput }

const bridges = new WeakMap<object, Bridge>()

/**
 * Where a drawer's native sheet and the host meet, by the drawer's api: the
 * host sets `view` and calls `input`, which the sheet sets while attached.
 * @experimental
 */
function nativeSheet(api: object) {
  let bridge = bridges.get(api)
  if (!bridge) {
    bridge = {}
    bridges.set(api, bridge)
  }
  return bridge
}

// Set once the app imports the sheet entry: whether `"auto"` picks the
// sheet now, and how a popup's content presents as one.
const sheets: {
  phone?: () => boolean
  present?: (
    part: Part,
    core: Pick<PopupCore, "popup" | "rules">,
    layer: Layer
  ) => { close: () => void; destroy: () => void }
} = {}

export {
  nativeSheet,
  sheets,
  type NativeScrollArea,
  type NativeSheetInput,
  type NativeSheetRanges,
  type NativeSheetSpring,
  type NativeSheetView,
}
