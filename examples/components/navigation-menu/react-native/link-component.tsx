import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "@ui-sdk/react-native/navigation-menu"
import { useState } from "react"
import { StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

const gettingStarted = [
  {
    title: "Introduction",
    href: "#introduction",
    description: "Unstyled components with one core for every framework.",
  },
  {
    title: "Installation",
    href: "#installation",
    description:
      "Add the package for your framework and render your first part.",
  },
  {
    title: "Styling",
    href: "#styling",
    description: "Style parts with data attributes, CSS variables and any CSS.",
  },
]

function Example() {
  const log = useLog()
  const [route, setRoute] = useState("#introduction")
  const navigate = (href: string) => {
    setRoute(href)
    log(`Navigated to ${href}`)
  }
  return (
    <NavigationMenu>
      <NavigationMenuList style={styles.list}>
        <NavigationMenuItem value="guides">
          <NavigationMenuTrigger
            style={(state) => [styles.trigger, state.open && styles.open]}
          >
            <Text style={styles.label}>Guides</Text>
          </NavigationMenuTrigger>
          <NavigationMenuContent style={styles.content}>
            {gettingStarted.map((page) => (
              <NavigationMenuLink
                key={page.title}
                current={route === page.href}
                onPress={() => navigate(page.href)}
                style={(state) => [styles.link, state.current && styles.open]}
              >
                <Text style={styles.label}>{page.title}</Text>
                <Text style={styles.hint}>{page.description}</Text>
              </NavigationMenuLink>
            ))}
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink
            current={route === "#components"}
            onPress={() => navigate("#components")}
            style={(state) => [styles.trigger, state.current && styles.open]}
          >
            <Text style={styles.label}>Components</Text>
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
      <NavigationMenuViewport sideOffset={8} style={styles.viewport} />
    </NavigationMenu>
  )
}

const styles = StyleSheet.create({
  list: { flexDirection: "row", gap: 4 },
  trigger: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  open: { backgroundColor: "#f4f4f5" },
  label: { fontSize: 14, fontWeight: "500" },
  viewport: {
    width: 300,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  content: { padding: 8, gap: 2 },
  link: { gap: 2, padding: 10, borderRadius: 8 },
  hint: { fontSize: 13, color: "#71717a" },
})

export { Example }
