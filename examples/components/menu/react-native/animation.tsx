import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ui-sdk/react-native/menu"
import { useEffect, useState } from "react"
import { Animated, StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

const fade = (progress: Animated.Value, toValue: number) =>
  Animated.timing(progress, { toValue, duration: 150, useNativeDriver: true })

function Enter({ progress }: { progress: Animated.Value }) {
  useEffect(() => {
    fade(progress, 1).start()
  }, [progress])
  return null
}

function Example() {
  const log = useLog()
  const [progress] = useState(() => new Animated.Value(0))
  return (
    <Menu
      onOpenChange={(open) => log(open ? "Opening" : "Closing")}
      onOpenChangeComplete={(open) =>
        log(open ? "Finished opening" : "Finished closing")
      }
    >
      <MenuTrigger style={styles.trigger}>
        <Text style={styles.triggerText}>Animated</Text>
      </MenuTrigger>
      <MenuContent
        render={
          <Animated.View
            style={{
              opacity: progress,
              transform: [
                {
                  scale: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.95, 1],
                  }),
                },
              ],
            }}
          />
        }
        style={(state) => [
          styles.content,
          { transformOrigin: state.transformOrigin },
        ]}
        onExit={(done) => fade(progress, 0).start(() => done())}
      >
        <Enter progress={progress} />
        <MenuItem style={itemStyle}>
          <Text style={styles.itemText}>Back</Text>
        </MenuItem>
        <MenuItem style={itemStyle}>
          <Text style={styles.itemText}>Forward</Text>
        </MenuItem>
        <MenuItem style={itemStyle}>
          <Text style={styles.itemText}>Reload</Text>
        </MenuItem>
        <MenuSeparator style={styles.separator} />
        <MenuSub>
          <MenuSubTrigger style={itemStyle}>
            <Text style={styles.itemText}>More tools</Text>
            <Text aria-hidden style={styles.chevron}>
              ›
            </Text>
          </MenuSubTrigger>
          <MenuSubContent style={styles.content}>
            <MenuItem style={itemStyle}>
              <Text style={styles.itemText}>Save page as…</Text>
            </MenuItem>
            <MenuItem style={itemStyle}>
              <Text style={styles.itemText}>Developer tools</Text>
            </MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>
  )
}

const itemStyle = (
  state: { highlighted?: boolean; open?: boolean; disabled: boolean },
  { pressed }: { pressed: boolean }
) => [
  styles.item,
  (state.highlighted || state.open || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const styles = StyleSheet.create({
  chevron: { fontSize: 16, color: "#71717a" },
  content: {
    minWidth: 200,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  disabled: { opacity: 0.4 },
  highlighted: { backgroundColor: "#f4f4f5" },
  item: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
  },
  itemText: { fontSize: 16 },
  separator: { height: 1, marginVertical: 4, backgroundColor: "#e4e4e7" },
  trigger: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
    backgroundColor: "#ffffff",
  },
  triggerText: { fontSize: 16 },
})

export { Example }
