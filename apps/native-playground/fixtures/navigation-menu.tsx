import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "@ui-sdk/react-native/navigation-menu"
import { useRef, useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

const sections = [
  { value: "guides", label: "Guides", links: ["Introduction", "Styling"] },
  { value: "components", label: "Components", links: ["Dialog", "Tooltip"] },
]

function Fixture() {
  const [changes, setChanges] = useState<string[]>([])
  const [visited, setVisited] = useState("none")
  const [presses, setPresses] = useState(0)
  const placed = useRef("unplaced")
  const [side, setSide] = useState("unplaced")

  return (
    <View style={styles.fixture}>
      <Text testID="changes">{changes.join(" ") || "none"}</Text>
      <NavigationMenu
        onValueChange={(value, details) =>
          setChanges((current) => [...current, `${value}:${details.reason}`])
        }
      >
        <NavigationMenuList style={styles.list}>
          {sections.map((section) => (
            <NavigationMenuItem key={section.value} value={section.value}>
              <NavigationMenuTrigger
                testID={`trigger-${section.value}`}
                style={styles.trigger}
              >
                <Text>{section.label}</Text>
              </NavigationMenuTrigger>
              <NavigationMenuContent style={styles.content}>
                {section.links.map((link) => (
                  <NavigationMenuLink
                    key={link}
                    testID={`link-${link}`}
                    onPress={() => setVisited(link)}
                    style={styles.link}
                  >
                    <Text testID={`text-${link}`}>{link}</Text>
                  </NavigationMenuLink>
                ))}
              </NavigationMenuContent>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
        <NavigationMenuViewport
          testID="viewport"
          sideOffset={8}
          onLayout={() => setSide(placed.current)}
          style={(state) => {
            placed.current = state.side ?? "unplaced"
            return styles.viewport
          }}
        />
      </NavigationMenu>
      <Pressable
        accessibilityRole="button"
        testID="under"
        onPress={() => setPresses(presses + 1)}
        style={styles.under}
      >
        <Text testID="presses">{presses}</Text>
      </Pressable>
      <Text testID="visited">{visited}</Text>
      <Text testID="viewport-side">{side}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  fixture: { alignSelf: "stretch", paddingHorizontal: 16, gap: 8 },
  list: { flexDirection: "row", gap: 8 },
  trigger: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: "#f4f4f5",
  },
  viewport: {
    width: 220,
    borderWidth: 1,
    borderRadius: 10,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  content: { padding: 8, gap: 4 },
  link: { minHeight: 44, justifyContent: "center", paddingHorizontal: 8 },
  under: {
    marginTop: 160,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: "#f4f4f5",
  },
})

export { Fixture }
