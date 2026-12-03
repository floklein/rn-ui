import type { Part } from "@ui-sdk/core"
import {
  type NativeDrag,
  type NativeInput,
  type NativeSeen,
  type NativeTextField,
  nativePressSource,
  setNativeHost,
} from "@ui-sdk/core/native"
import { withSource } from "@ui-sdk/core/renderer"
import {
  AccessibilityInfo,
  BackHandler,
  type GestureResponderEvent,
  type HostInstance,
  I18nManager,
} from "react-native"
import { focusWhenPlaced } from "./placement"

const views: WeakMap<Part, HostInstance> = new WeakMap()
const textInputs: WeakSet<HostInstance> = new WeakSet()
const fields: WeakMap<object, NativeTextField> = new WeakMap()
const renders: WeakMap<Part, number> = new WeakMap()
const controls: WeakMap<object, () => void> = new WeakMap()
const controlsById: Map<string, (() => void)[]> = new Map()
const parts: WeakMap<HostInstance, Part> = new WeakMap()
const drags: WeakMap<Part, NativeDrag> = new WeakMap()
const steps: WeakMap<Part, (direction: 1 | -1) => void> = new WeakMap()
const seen: WeakMap<Part, () => NativeSeen> = new WeakMap()
const holds: WeakMap<Part, () => void> = new WeakMap()
const scrollAreas: Set<{
  box: () =>
    { left: number; top: number; width: number; height: number } | undefined
  edgeScroll: (
    point: { x: number; y: number },
    options: { edge: number; speed: number },
    along: readonly ("x" | "y")[]
  ) => ("x" | "y")[]
}> = new Set()

function watch(
  read: () => Promise<boolean>,
  event: "screenReaderChanged" | "reduceMotionChanged"
) {
  const setting = { on: false, changes: new Set<(on: boolean) => void>() }
  const set = (on: boolean) => {
    if (on !== setting.on) {
      setting.on = on
      setting.changes.forEach((change) => change(on))
    }
  }
  let changed = false
  read().then((on) => {
    if (!changed) {
      set(on)
    }
  })
  AccessibilityInfo.addEventListener(event, (on) => {
    changed = true
    set(on)
  })
  return setting
}

function subscribeTo(setting: ReturnType<typeof watch>) {
  return (change: (on: boolean) => void) => {
    setting.changes.add(change)
    change(setting.on)
    return () => {
      setting.changes.delete(change)
    }
  }
}

const screenReader = watch(
  () => AccessibilityInfo.isScreenReaderEnabled(),
  "screenReaderChanged"
)
const reduceMotion = watch(
  () => AccessibilityInfo.isReduceMotionEnabled(),
  "reduceMotionChanged"
)
const isReducedMotion = () => reduceMotion.on

// `onPress` doesn't say who pressed, so a press while a screen reader runs is
// taken as the screen reader's.
const pressSource = () =>
  nativePressSource(screenReader.on ? "virtual" : "touch")

const following = 4

function partUnder(target: unknown) {
  for (
    let node = target as HostInstance | null;
    node;
    node = node.parentNode as HostInstance | null
  ) {
    const part = parts.get(node)
    if (part) {
      return part
    }
  }
}

const fingers = new WeakMap<Part, string>()
const downs = new WeakMap<Part, { x: number; y: number }>()
const claimed = new WeakMap<Part, { x: number; y: number }>()

// Fabric reports the first changed touch, so a second finger's moves would
// reach the responder as its own.
function touchOf(event: GestureResponderEvent, part: Part) {
  const { nativeEvent } = event
  const finger = nativeEvent.touches?.length
    ? nativeEvent.touches.find(
        (touch) => String(touch.identifier) === fingers.get(part)
      )
    : nativeEvent
  return (
    finger && {
      x: finger.pageX,
      y: finger.pageY,
      target: partUnder(event.target),
    }
  )
}

function register<Value>(map: WeakMap<Part, Value>, part: Part, value: Value) {
  map.set(part, value)
  return () => {
    if (map.get(part) === value) {
      map.delete(part)
    }
  }
}

// Every finger on the screen, for a drag that pinches.
function fingersOf(event: GestureResponderEvent, part: Part) {
  const touches = event.nativeEvent.touches ?? []
  drags
    .get(part)
    ?.fingers?.(touches.map((touch) => ({ x: touch.pageX, y: touch.pageY })))
}

let input: NativeInput | undefined
const layerInput = () => input

setNativeHost({
  focus(part) {
    const view = views.get(part)
    if (view) {
      if (textInputs.has(view)) {
        view.focus()
      }
      const focus = () =>
        AccessibilityInfo.sendAccessibilityEvent(view, "focus")
      // A popup's content attaches its view later in the commit that mounts it.
      queueMicrotask(() => focusWhenPlaced(part, focus) || focus())
    }
  },
  field: (part) => fields.get(part.api),
  announce(text, priority) {
    AccessibilityInfo.announceForAccessibilityWithOptions(text, {
      queue: priority === "polite",
    })
  },
  // The view tree keeps render order even for a part that rendered alone,
  // like one inserted between memoized siblings. A test renderer's views
  // can't compare, so there it's the order parts last rendered in.
  activate: (part) => controls.get(part.api)?.(),
  compare(a, b) {
    const first = views.get(a)
    const second = views.get(b)
    if (first?.compareDocumentPosition && second) {
      return first.compareDocumentPosition(second) & following ? -1 : 1
    }
    return (renders.get(a) ?? 0) - (renders.get(b) ?? 0)
  },
  isRTL: () => I18nManager.isRTL,
  box: (part) => views.get(part)?.getBoundingClientRect?.(),
  follow: (part, drag) => register(drags, part, drag),
  adjustable: (part, step) => register(steps, part, step),
  scrollNear(point, options) {
    const under = [...scrollAreas]
      .flatMap((area) => {
        const box = area.box()
        return box &&
          point.x >= box.left &&
          point.x <= box.left + box.width &&
          point.y >= box.top &&
          point.y <= box.top + box.height
          ? [{ area, box }]
          : []
      })
      .sort((a, b) => a.box.width * a.box.height - b.box.width * b.box.height)
    let along: ("x" | "y")[] = ["x", "y"]
    let scrolled = false
    for (const { area, box } of under) {
      const moved = area.edgeScroll(
        { x: point.x - box.left, y: point.y - box.top },
        options,
        along
      )
      along = along.filter((axis) => !moved.includes(axis))
      scrolled ||= moved.length > 0
    }
    return scrolled
  },
  screenReader: subscribeTo(screenReader),
  reducedMotion: subscribeTo(reduceMotion),
  seen: (part) => seen.get(part)?.(),
  // A Modal hears Android's back itself, through `onRequestClose`.
  listen(next) {
    input = next
    const back = BackHandler.addEventListener("hardwareBackPress", next.back)
    return () => {
      back.remove()
      if (input === next) {
        input = undefined
      }
    }
  },
})

const isFollowed = (part: Part) => drags.has(part)

// A part unmounted mid-drag hears no release, so its unmount lets go too.
function letGo(part: Part) {
  holds.get(part)?.()
  holds.delete(part)
}

// Refusing termination and blocking native responders are meant to keep a
// scroll view from taking the touch; iOS pans a same-axis one anyway, so
// the app turns its scrollEnabled off (#71), and a Scroll Area its own.
function responder(part: Part, hold: (() => () => void) | null) {
  return {
    // Testing Library asks without an event.
    onStartShouldSetResponder: (event?: GestureResponderEvent) =>
      drags.get(part)?.accepts(
        event && {
          x: event.nativeEvent.pageX,
          y: event.nativeEvent.pageY,
          target: partUnder(event.target),
        }
      ) ?? false,
    onStartShouldSetResponderCapture({ nativeEvent }: GestureResponderEvent) {
      if ((nativeEvent.touches?.length ?? 1) <= 1) {
        downs.set(part, { x: nativeEvent.pageX, y: nativeEvent.pageY })
      }
      return false
    },
    // A touch a button inside took becomes the part's drag once it moves.
    onMoveShouldSetResponderCapture({ nativeEvent }: GestureResponderEvent) {
      const drag = drags.get(part)
      const down = downs.get(part)
      if (
        !drag?.claims ||
        !down ||
        !drag.accepts() ||
        !drag.claims(nativeEvent.pageX - down.x, nativeEvent.pageY - down.y)
      ) {
        return false
      }
      claimed.set(part, down)
      return true
    },
    onResponderTerminationRequest: () => false,
    onResponderGrant(event: GestureResponderEvent) {
      fingers.set(part, String(event.nativeEvent.identifier))
      letGo(part)
      if (hold) {
        holds.set(part, hold())
      }
      const touch = touchOf(event, part)
      const from = claimed.get(part)
      claimed.delete(part)
      withSource("touch", () => {
        if (touch) {
          drags.get(part)?.start(from ? { ...touch, ...from } : touch)
        }
        fingersOf(event, part)
      })
      return true
    },
    onResponderStart(event: GestureResponderEvent) {
      withSource("touch", () => fingersOf(event, part))
    },
    onResponderMove(event: GestureResponderEvent) {
      const touch = touchOf(event, part)
      withSource("touch", () => {
        if (touch) {
          drags.get(part)?.move(touch)
        }
        fingersOf(event, part)
      })
    },
    onResponderEnd(event: GestureResponderEvent) {
      withSource("touch", () => fingersOf(event, part))
    },
    onResponderRelease() {
      letGo(part)
      withSource("touch", () => drags.get(part)?.end())
    },
    onResponderTerminate() {
      letGo(part)
      withSource("touch", () => drags.get(part)?.cancel())
    },
  }
}

export {
  controls,
  controlsById,
  fields,
  isFollowed,
  isReducedMotion,
  layerInput,
  letGo,
  parts,
  pressSource,
  renders,
  responder,
  scrollAreas,
  seen,
  steps,
  textInputs,
  views,
}
