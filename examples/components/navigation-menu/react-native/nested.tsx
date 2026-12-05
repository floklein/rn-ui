import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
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

const groups = [
  {
    value: "overlays",
    label: "Overlays",
    links: [
      { title: "Dialog", href: "https://example.com/docs/dialog" },
      { title: "Popover", href: "https://example.com/docs/popover" },
      { title: "Tooltip", href: "https://example.com/docs/tooltip" },
    ],
  },
  {
    value: "forms",
    label: "Forms",
    links: [
      { title: "Input", href: "https://example.com/docs/input" },
      { title: "Select", href: "https://example.com/docs/select" },
      { title: "Checkbox", href: "https://example.com/docs/checkbox" },
    ],
  },
]

function Example() {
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
            {gettingStarted.map((link) => (
              <NavigationMenuLink
                key={link.title}
                style={styles.link}
                onPress={() => Linking.openURL(link.href)}
              >
                <Text style={styles.label}>{link.title}</Text>
                <Text style={styles.hint}>{link.description}</Text>
              </NavigationMenuLink>
            ))}
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem value="components">
          <NavigationMenuTrigger
            style={(state) => [styles.trigger, state.open && styles.open]}
          >
            <Text style={styles.label}>Components</Text>
          </NavigationMenuTrigger>
          <NavigationMenuContent style={styles.content}>
            <NavigationMenu orientation="vertical">
              <NavigationMenuList>
                {groups.map((group) => (
                  <NavigationMenuItem key={group.value} value={group.value}>
                    <NavigationMenuTrigger
                      style={(state) => [
                        styles.trigger,
                        state.open && styles.open,
                      ]}
                    >
                      <Text style={styles.label}>{group.label}</Text>
                    </NavigationMenuTrigger>
                    <NavigationMenuContent
                      sideOffset={9}
                      alignOffset={-5}
                      style={[styles.viewport, styles.content]}
                    >
                      {group.links.map((link) => (
                        <NavigationMenuLink
                          key={link.title}
                          style={styles.link}
                          onPress={() => Linking.openURL(link.href)}
                        >
                          <Text style={styles.label}>{link.title}</Text>
                        </NavigationMenuLink>
                      ))}
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                ))}
              </NavigationMenuList>
            </NavigationMenu>
          </NavigationMenuContent>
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
    minWidth: 160,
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
