import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuLinkIcon,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "@ui-sdk/react-native/navigation-menu"
import { Linking, StyleSheet, Text } from "react-native"

const gettingStarted = [
  {
    title: "Introduction",
    href: "https://example.com/docs",
    description: "Unstyled components with one core for every framework.",
  },
  {
    title: "Installation",
    href: "https://example.com/docs/installation",
    description:
      "Add the package for your framework and render your first part.",
  },
  {
    title: "Styling",
    href: "https://example.com/docs/styling",
    description: "Style parts with data attributes, CSS variables and any CSS.",
  },
]

const components = [
  {
    title: "Alert Dialog",
    href: "https://example.com/docs/alert-dialog",
    description:
      "Asks for a decision before anything else on the page can be used.",
  },
  {
    title: "Hover Card",
    href: "https://example.com/docs/hover-card",
    description:
      "A preview of what a link points to, for people who pause on it.",
  },
  {
    title: "Progress",
    href: "https://example.com/docs/progress",
    description: "Shows how far along a task is, like an upload.",
  },
]

const statuses = [
  { title: "Backlog", glyph: "?" },
  { title: "To do", glyph: "○" },
  { title: "Done", glyph: "✓" },
  { title: "All issues", glyph: "→", mirror: true },
]

const sections = [
  { value: "getting-started", label: "Getting Started", links: gettingStarted },
  { value: "components", label: "Components", links: components },
]

function Example() {
  return (
    <NavigationMenu>
      <NavigationMenuList style={styles.list}>
        {sections.map((section) => (
          <NavigationMenuItem key={section.value} value={section.value}>
            <NavigationMenuTrigger
              style={(state) => [styles.trigger, state.open && styles.open]}
            >
              <Text style={styles.label}>{section.label}</Text>
            </NavigationMenuTrigger>
            <NavigationMenuContent style={styles.content}>
              {section.links.map((page) => (
                <NavigationMenuLink
                  key={page.title}
                  style={styles.link}
                  onPress={() => Linking.openURL(page.href)}
                >
                  <Text style={styles.label}>{page.title}</Text>
                  <Text style={styles.hint}>{page.description}</Text>
                </NavigationMenuLink>
              ))}
            </NavigationMenuContent>
          </NavigationMenuItem>
        ))}
        <NavigationMenuItem value="with-icon">
          <NavigationMenuTrigger
            style={(state) => [styles.trigger, state.open && styles.open]}
          >
            <Text style={styles.label}>With Icon</Text>
          </NavigationMenuTrigger>
          <NavigationMenuContent style={styles.content}>
            {statuses.map((status) => (
              <NavigationMenuLink
                key={status.title}
                style={[styles.link, styles.row]}
                onPress={() => Linking.openURL("https://example.com/issues")}
              >
                <NavigationMenuLinkIcon mirror={status.mirror}>
                  <Text style={styles.hint}>{status.glyph}</Text>
                </NavigationMenuLinkIcon>
                <Text style={styles.label}>{status.title}</Text>
              </NavigationMenuLink>
            ))}
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink
            style={styles.trigger}
            onPress={() => Linking.openURL("https://example.com/docs")}
          >
            <Text style={styles.label}>Docs</Text>
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
      <NavigationMenuViewport sideOffset={8} style={styles.viewport} />
    </NavigationMenu>
  )
}

const styles = StyleSheet.create({
  list: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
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
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  hint: { fontSize: 13, color: "#71717a" },
})

export { Example }
