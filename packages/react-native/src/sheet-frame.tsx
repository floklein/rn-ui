import {
  type NativeScrollArea,
  nativeSheet,
  type NativeSheetRanges,
  type NativeSheetSpring,
  type NativeSheetView,
} from "@ui-sdk/core/native"
import * as React from "react"
import {
  Animated,
  Easing,
  type HostInstance,
  I18nManager,
  Keyboard,
  type KeyboardEvent,
  type KeyboardMetrics,
  type LayoutChangeEvent,
  Platform,
  type ScrollViewInstance,
  StyleSheet,
} from "react-native"
import {
  GestureDetector,
  GestureHandlerRootView,
  GestureStateManager,
  usePanGesture,
} from "react-native-gesture-handler"
import { isReducedMotion } from "./native-host"

type Side = "top" | "right" | "bottom" | "left"
type Layout = { container: number; content: number; ranges: NativeSheetRanges }
type Motion = ReturnType<typeof createMotion>

const vertical = (side: Side) => side === "bottom" || side === "top"
const towardEdge = (side: Side) =>
  side === "bottom" || side === "right" ? 1 : -1

type Track = { value: Animated.Value; at: (extent: number) => number }

function createMotion() {
  const extent = new Animated.Value(0)
  const size = new Animated.Value(0)
  const fade = new Animated.Value(1)
  const stack = new Animated.Value(0)
  let layout: Layout = {
    container: 0,
    content: 0,
    ranges: { dim: [0, 1], expand: [0, 1] },
  }
  const listeners = new Set<() => void>()
  let running: { stop: () => void } | undefined
  let exit: (() => void) | undefined
  let at = 0
  const stop = () => {
    running?.stop()
    running = undefined
    fade.setValue(1)
  }
  const closed = () => {
    if (at <= 0 && !running && exit) {
      const done = exit
      exit = undefined
      done()
    }
  }
  function lay(change: Partial<Layout>) {
    if (change.content !== undefined) {
      size.setValue(change.content)
    }
    layout = { ...layout, ...change }
    listeners.forEach((listener) => listener())
  }
  // As the web's `--drawer-stack`: the drawer it opened from steps back from
  // 0 to 1 as it rises, the one below that from 1 to 2, and so on.
  function tracks() {
    const largest = Math.max(layout.ranges.expand[1], 1)
    const progress = (to: number) => Math.min(1, Math.max(0, to / largest))
    const list: Track[] = [{ value: extent, at: (to) => to }]
    let depth = 0
    for (
      let below = stackedOn.get(motion);
      below?.shown;
      below = stackedOn.get(below)
    ) {
      const steps = depth++
      list.push({ value: below.stack, at: (to) => steps + progress(to) })
    }
    return list
  }
  const view: NativeSheetView = {
    measure: () =>
      layout.container && layout.content
        ? { container: layout.container, content: layout.content }
        : undefined,
    move(to) {
      stop()
      at = to
      tracks().forEach((track) => track.value.setValue(track.at(to)))
      closed()
    },
    settle(spring, done) {
      stop()
      at = spring.to
      const land = () => {
        running = undefined
        done()
        closed()
      }
      running = spring.fade
        ? playFade(tracks(), fade, spring, land)
        : Math.abs(spring.to - spring.from) < 1
          ? playEachFrame(tracks(), spring, land)
          : playOnNativeDriver(tracks(), spring, land)
    },
    ranges: (ranges) => lay({ ranges }),
    reducedMotion: isReducedMotion,
  }
  const motion = {
    extent,
    size,
    fade,
    stack,
    shown: false,
    // Drawers below, still shown, step forward; one leaving with them is reset.
    leave() {
      tracks()
        .slice(1)
        .forEach((track) => track.value.setValue(track.at(0)))
      motion.shown = false
      stack.setValue(0)
    },
    view,
    lay,
    modal: true,
    get: () => layout,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    exitWith(done: () => void) {
      exit = done
      closed()
    },
  }
  return motion
}

function playFade(
  [extent, ...below]: Track[],
  fade: Animated.Value,
  { from, to, duration, fade: direction }: NativeSheetSpring,
  land: () => void
) {
  const out = direction === "out"
  extent.value.setValue(out ? from : to)
  fade.setValue(out ? 1 : 0)
  const timing = (value: Animated.Value, toValue: number) =>
    Animated.timing(value, {
      toValue,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    })
  const animation = Animated.parallel([
    timing(fade, out ? 0 : 1),
    ...below.map((track) => {
      track.value.setValue(track.at(from))
      return timing(track.value, track.at(to))
    }),
  ])
  animation.start(({ finished }) => {
    if (finished) {
      extent.value.setValue(to)
      fade.setValue(1)
      land()
    }
  })
  return animation
}

// The native driver samples the easing before it starts, overshoot included.
// Every track is linear in the extent, so one easing serves them all.
function playOnNativeDriver(
  tracks: Track[],
  { from, to, duration, extentAt }: NativeSheetSpring,
  land: () => void
) {
  const easing = (progress: number) =>
    (extentAt(progress * duration) - from) / (to - from)
  const animation = Animated.parallel(
    tracks.map(({ value, at }) => {
      value.setValue(at(from))
      return Animated.timing(value, {
        toValue: at(to),
        duration,
        easing,
        useNativeDriver: true,
      })
    })
  )
  animation.start(({ finished }) => finished && land())
  return animation
}

// A spring that comes back where it started, like a refused dismissal's push,
// has no progress to ease, so it plays from JavaScript each frame.
function playEachFrame(
  tracks: Track[],
  { duration, extentAt }: NativeSheetSpring,
  land: () => void
) {
  const start = performance.now()
  let frame = requestAnimationFrame(function step() {
    const elapsed = performance.now() - start
    const extent = extentAt(Math.min(elapsed, duration))
    tracks.forEach(({ value, at }) => value.setValue(at(extent)))
    if (elapsed < duration) {
      frame = requestAnimationFrame(step)
    } else {
      land()
    }
  })
  return { stop: () => cancelAnimationFrame(frame) }
}

const motions = new WeakMap<object, Motion>()
const stackedOn = new WeakMap<Motion, Motion>()

function useLayout(motion: Motion) {
  return React.useSyncExternalStore(motion.subscribe, motion.get)
}

function scrollAreaAt(
  root: HostInstance | null,
  x: number,
  y: number,
  side: Side
) {
  let found: HostInstance | undefined
  const visit = (node: HostInstance) => {
    // Jest's renderer gives views no DOM interface.
    for (const child of Array.from(node.children ?? []) as HostInstance[]) {
      const box = child.getBoundingClientRect()
      if (x < box.left || x > box.right || y < box.top || y > box.bottom) {
        continue
      }
      const scrolls = vertical(side)
        ? child.scrollHeight > child.clientHeight + 1
        : child.scrollWidth > child.clientWidth + 1
      if (scrolls && /ScrollView/.test(child.nodeName)) {
        found = child
      }
      visit(child)
    }
  }
  if (root) {
    visit(root)
  }
  if (!found) {
    return null
  }
  const view = found
  const max = vertical(side)
    ? view.scrollHeight - view.clientHeight
    : view.scrollWidth - view.clientWidth
  const scrolled = vertical(side) ? view.scrollTop : view.scrollLeft
  // Forward is away from the drawer's edge.
  const forward = side === "bottom" || side === "right"
  const area: NativeScrollArea = {
    position: forward ? scrolled : max - scrolled,
    max,
    // ScrollView puts its methods on its view; a `contentOffset` set as a
    // native prop would stay, and Android applies it again on later updates.
    scrollTo(position) {
      const offset = forward ? position : max - position
      ;(view as ScrollViewInstance).scrollTo({
        ...(vertical(side) ? { x: 0, y: offset } : { x: offset, y: 0 }),
        animated: false,
      })
    },
  }
  return {
    area,
    hold: () => view.setNativeProps({ scrollEnabled: false }),
    release: () => view.setNativeProps({ scrollEnabled: true }),
  }
}

function useSheetGesture(
  api: object,
  root: React.RefObject<HostInstance | null>,
  side: Side
) {
  const held = React.useRef<ReturnType<typeof scrollAreaAt>>(null)
  const ended = React.useRef(true)
  const input = () => nativeSheet(api).input
  const letGo = () => {
    held.current?.release()
    held.current = null
  }
  return usePanGesture({
    disableReanimated: true,
    runOnJS: true,
    manualActivation: true,
    onTouchesDown(event) {
      if (!ended.current || event.numberOfTouches > 1) {
        return
      }
      const { absoluteX, absoluteY } = event.allTouches[0]
      // Android hands the detector every touch inside the full-screen frame.
      const box = root.current?.getBoundingClientRect()
      if (
        !box ||
        absoluteX < box.left ||
        absoluteX > box.right ||
        absoluteY < box.top ||
        absoluteY > box.bottom
      ) {
        GestureStateManager.fail(event.handlerTag)
        return
      }
      const scroll = scrollAreaAt(root.current, absoluteX, absoluteY, side)
      if (!input()?.down(absoluteX, absoluteY, scroll?.area ?? null)) {
        GestureStateManager.fail(event.handlerTag)
        return
      }
      ended.current = false
      scroll?.hold()
      held.current = scroll
    },
    onTouchesMove(event) {
      if (ended.current) {
        return
      }
      const { absoluteX, absoluteY } = event.allTouches[0]
      const claim = input()?.move(absoluteX, absoluteY)
      if (claim === "claim" && event.state !== 4) {
        GestureStateManager.activate(event.handlerTag)
      } else if (claim === "release") {
        ended.current = true
        letGo()
        GestureStateManager.fail(event.handlerTag)
      }
    },
    onDeactivate(event) {
      if (!ended.current) {
        ended.current = true
        input()?.up({ x: event.velocityX / 1000, y: event.velocityY / 1000 })
      }
    },
    onFinalize() {
      if (!ended.current) {
        ended.current = true
        input()?.up({ x: 0, y: 0 })
      }
      letGo()
    },
  })
}

function useSheetMotion(api: object, below?: object) {
  const [motion] = React.useState(createMotion)
  motions.set(api, motion)
  const under = below && motions.get(below)
  if (under) {
    stackedOn.set(motion, under)
  }
  React.useLayoutEffect(() => {
    const bridge = nativeSheet(api)
    bridge.view = motion.view
    return () => {
      if (bridge.view === motion.view) {
        bridge.view = undefined
      }
    }
  }, [api, motion])
  return motion
}

const SheetRoot = ({ children }: { children: React.ReactNode }) => (
  <GestureHandlerRootView style={StyleSheet.absoluteFill}>
    {children}
  </GestureHandlerRootView>
)

// The gesture lives inside the `Modal`, beside its detector: in the
// content's own render, attaching it re-rendered the outlet without end.
function SheetFrame({
  api,
  motion,
  side,
  content,
  children,
}: {
  api: object
  motion: Motion
  side: Side
  content: React.RefObject<HostInstance | null>
  children: React.ReactElement
}) {
  const pan = useSheetGesture(api, content, side)
  const frame = React.useRef<HostInstance>(null)
  const size = React.useRef({ width: 0, height: 0 })
  const { inset, slide, covering } = useKeyboardInset(frame, motion, size, side)
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- The motion is a mutable object the gestures read, not React state.
    motion.shown = true
    return motion.leave
  }, [motion])
  const laidOut = () => {
    const { width, height } = size.current
    motion.lay({ container: vertical(side) ? height - inset : width })
    nativeSheet(api).input?.layout()
  }
  React.useLayoutEffect(() => {
    if (size.current.height) {
      laidOut()
    }
    // Only the keyboard changes the room without a layout.
  }, [inset])
  // Gesture Handler 3.3's detector throws bad_optional_access in layout on iOS
  // when it wraps the content directly, so it wraps the frame.
  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        ref={frame}
        pointerEvents="box-none"
        style={[
          StyleSheet.absoluteFill,
          placement(side),
          { paddingBottom: inset, transform: [{ translateY: slide }] },
        ]}
        onLayout={(event: LayoutChangeEvent) => {
          const first = !size.current.height
          size.current = event.nativeEvent.layout
          laidOut()
          if (first) {
            covering()
          }
        }}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  )
}

// iOS tells of the keyboard before it moves, Android once it has moved. A
// sheet that opens while it moves hears only that it has.
const keyboardEvents =
  Platform.OS === "ios"
    ? (["keyboardWillChangeFrame", "keyboardDidShow"] as const)
    : (["keyboardDidShow", "keyboardDidHide"] as const)

// UIKit's keyboard curve, as the web's sheet rides it.
const keyboardCurve = Easing.bezier(0.38, 0.7, 0.125, 1)

type Slide = { from: number; start: number; duration: number; bottom: number }

// Where a slide has the frame now, as the native driver plays it.
function slidOf(run: Slide | null) {
  if (!run || !run.duration) {
    return 0
  }
  const progress = Math.min(1, (performance.now() - run.start) / run.duration)
  return run.from * (1 - keyboardCurve(progress))
}

// The frame takes its new place at once and slides there from where it was
// drawn. A drawer taller than the room keeps its height and lets the keyboard
// cover its bottom, as iOS does.
function useKeyboardInset(
  frame: React.RefObject<HostInstance | null>,
  motion: Motion,
  size: React.RefObject<{ width: number; height: number }>,
  side: Side
) {
  const [inset, setInset] = React.useState(0)
  const [slide] = React.useState(() => new Animated.Value(0))
  const shown = React.useRef(0)
  // Measuring the frame while it slides counts the slide, so a keyboard that
  // hides and shows again at once, as when an input remounts, keeps the
  // bottom measured before the slide.
  const sliding = React.useRef<Slide | null>(null)
  // Heard before the frame laid out, when it has no room to make yet.
  const early = React.useRef<KeyboardMetrics | null>(null)
  const follow = React.useCallback(
    (keyboard: KeyboardMetrics, duration?: number) => {
      if (!size.current.height) {
        early.current = keyboard
        return
      }
      const place = (bottom: number) => {
        const covered = Math.max(0, bottom - keyboard.screenY)
        const room = vertical(side)
          ? Math.max(0, size.current.height - motion.get().content)
          : covered
        const next = keyboard.height ? Math.min(covered, room) : 0
        const shift = next - shown.current
        if (Math.abs(shift) < 1) {
          return
        }
        shown.current = next
        setInset(next)
        if (duration === undefined) {
          return
        }
        const moves = side === "bottom" && !isReducedMotion()
        const run: Slide = {
          from: moves ? slidOf(sliding.current) + shift : 0,
          start: performance.now(),
          duration: isReducedMotion() ? 0 : duration || 250,
          bottom,
        }
        sliding.current = run
        slide.setValue(run.from)
        Animated.timing(slide, {
          toValue: 0,
          duration: run.duration,
          easing: keyboardCurve,
          useNativeDriver: true,
        }).start(() => {
          if (sliding.current === run) {
            sliding.current = null
          }
        })
      }
      if (sliding.current) {
        place(sliding.current.bottom)
      } else {
        frame.current?.measureInWindow((_x, y, _width, height) =>
          place(y + height)
        )
      }
    },
    [frame, motion, size, side, slide]
  )
  React.useEffect(() => {
    let heardChange = false
    const subscriptions = keyboardEvents.map((name) =>
      Keyboard.addListener(
        name,
        ({ endCoordinates, duration }: KeyboardEvent) => {
          // Once the frame change was heard, the frame may still be sliding,
          // and measuring it then would count the keyboard twice.
          if (name === "keyboardWillChangeFrame") {
            heardChange = true
          } else if (Platform.OS === "ios" && heardChange) {
            return
          }
          follow(endCoordinates, duration)
        }
      )
    )
    return () => subscriptions.forEach((subscription) => subscription.remove())
  }, [follow])
  // A list whose input holds the keyboard opens with it already shown. iOS
  // sets `isVisible` only once the keyboard has shown, after its frame change.
  const covering = () => {
    const keyboard =
      early.current ?? (Keyboard.isVisible() && Keyboard.metrics())
    if (keyboard) {
      follow(keyboard)
    }
  }
  return { inset, slide, covering }
}

// A row starts at the right edge right to left, and `side` is physical.
function placement(side: Side) {
  if (vertical(side)) {
    return {
      justifyContent: side === "top" ? "flex-start" : "flex-end",
    } as const
  }
  const atEnd = (side === "right") !== I18nManager.isRTL
  return {
    flexDirection: "row",
    justifyContent: atEnd ? "flex-end" : "flex-start",
  } as const
}

export {
  motions,
  SheetFrame,
  SheetRoot,
  towardEdge,
  useLayout,
  useSheetMotion,
  vertical,
}
