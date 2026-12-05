import {
  Menu,
  MenuContent,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
  type MenuTriggerState,
} from "@ui-sdk/react-native/menu"
import { Menubar } from "@ui-sdk/react-native/menubar"
import * as React from "react"
import { StyleSheet, Text, View } from "react-native"

const profiles = [
  { value: "ines", label: "Inès" },
  { value: "tomas", label: "Tomás" },
  { value: "mei", label: "Mei" },
]

const themes = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
]

function Dot() {
  return (
    <MenuItemIndicator
      keepMounted
      style={(state) => [styles.indicator, { opacity: state.checked ? 1 : 0 }]}
    >
      <View style={styles.dot} />
    </MenuItemIndicator>
  )
}

function Example() {
  const [theme, setTheme] = React.useState("system")
  return (
    <View style={styles.stack}>
      <Menubar style={styles.bar}>
        <Menu>
          <MenuTrigger style={triggerStyle}>
            <Text style={styles.triggerText}>Profiles</Text>
          </MenuTrigger>
          <MenuContent style={styles.content}>
            <MenuRadioGroup defaultValue="ines">
              {profiles.map((profile) => (
                <MenuRadioItem
                  key={profile.value}
                  value={profile.value}
                  style={itemStyle}
                >
                  <Dot />
                  <Text style={styles.itemText}>{profile.label}</Text>
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger style={triggerStyle}>
            <Text style={styles.triggerText}>Theme</Text>
          </MenuTrigger>
          <MenuContent style={styles.content}>
            <MenuRadioGroup value={theme} onValueChange={setTheme}>
              {themes.map((option) => (
                <MenuRadioItem
                  key={option.value}
                  value={option.value}
                  style={itemStyle}
                >
                  <Dot />
                  <Text style={styles.itemText}>{option.label}</Text>
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      </Menubar>
      <Text style={styles.output}>Theme: {theme}</Text>
    </View>
  )
}

const triggerStyle = (
  state: MenuTriggerState,
  { pressed }: { pressed: boolean }
) => [
  styles.trigger,
  (state.open || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const itemStyle = (
  state: { highlighted?: boolean; open?: boolean; disabled: boolean },
  { pressed }: { pressed: boolean }
) => [
  styles.item,
  (state.highlighted || state.open || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignSelf: "flex-start",
    gap: 2,
    padding: 4,
    borderWidth: 1,
    borderRadius: 10,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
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
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
  },
  itemText: { fontSize: 16 },
  trigger: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  triggerText: { fontSize: 16, fontWeight: "500" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#18181b" },
  indicator: { width: 16, alignItems: "center" },
  output: { fontSize: 14, color: "#52525b" },
  stack: { gap: 12 },
})

export { Example }
