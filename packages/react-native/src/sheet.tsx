import { nativeSheet, presentSheets } from "@ui-sdk/core/native"
import * as React from "react"
import {
  Animated,
  Dimensions,
  type HostInstance,
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
} from "react-native"
import { layerInput } from "./native-host"
import { useHost } from "./overlay-host"
import { sheetPresentation } from "./popup-parts"
import {
  motions,
  SheetFrame,
  SheetRoot,
  useLayout,
  useSheetMotion,
} from "./sheet-frame"

// The width under which `presentation="auto"` picks the sheet, as on the web.
const phoneWidth = 640

// A popup with no backdrop part dims the screen behind its sheet, as iOS does.
const dim = "rgba(0, 0, 0, 0.2)"

function PresentedSheet({
  handle,
  backdrop,
  children,
}: {
  handle: { api: object }
  backdrop: React.ReactNode
  children: React.ReactNode
}) {
  const { api } = handle
  const motion = useSheetMotion(api)
  const { container, ranges } = useLayout(motion)
  const range = ranges.dim
  const top = useHost()?.insets().top ?? 0
  const view = React.useRef<HostInstance>(null)
  const dimming = React.useMemo(
    () =>
      Animated.multiply(
        motion.extent.interpolate({
          inputRange: [range[0], Math.max(range[1], range[0] + 1)],
          outputRange: [0, 1],
          extrapolate: "clamp",
        }),
        motion.fade
      ),
    [motion, range]
  )
  const translate = React.useMemo(
    () => Animated.subtract(motion.size, motion.extent),
    [motion]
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
  return (
    <SheetRoot>
      <Animated.View
        pointerEvents="box-none"
        style={[StyleSheet.absoluteFill, { opacity: dimming }]}
      >
        {backdrop ?? (
          <Pressable
            accessible={false}
            focusable={false}
            style={[StyleSheet.absoluteFill, { backgroundColor: dim }]}
            onPress={() => layerInput()?.outsidePress()}
          />
        )}
      </Animated.View>
      <SheetFrame api={api} motion={motion} side="bottom" content={view}>
        <Animated.View
          ref={view}
          style={{
            maxHeight: container ? container - top : undefined,
            opacity,
            transform: [{ translateY: translate }],
          }}
          onLayout={(event: LayoutChangeEvent) => {
            motion.lay({ content: event.nativeEvent.layout.height })
            nativeSheet(api).input?.layout()
          }}
        >
          {children}
        </Animated.View>
      </SheetFrame>
    </SheetRoot>
  )
}

presentSheets({ phone: () => Dimensions.get("window").width <= phoneWidth })
Object.assign(sheetPresentation, {
  Sheet: PresentedSheet,
  exit: (api: object) => (done: () => void) => {
    const motion = motions.get(api)
    if (motion) {
      motion.exitWith(done)
    } else {
      done()
    }
  },
})
