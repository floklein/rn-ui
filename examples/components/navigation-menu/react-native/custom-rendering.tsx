import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "@ui-sdk/react-native/navigation-menu"
import { Linking, Pressable, StyleSheet, Text, View } from "react-native"

const sections = [
  {
    value: "guides",
    label: "Guides",
    links: [
      { title: "Introduction", href: "https://example.com/docs" },
      { title: "Installation", href: "https://example.com/docs/installation" },
      { title: "Styling", href: "https://example.com/docs/styling" },
    ],
  },
  {
    value: "components",
    label: "Components",
    links: [
      { title: "Alert Dialog", href: "https://example.com/docs/alert-dialog" },
      { title: "Hover Card", href: "https://example.com/docs/hover-card" },
      { title: "Progress", href: "https://example.com/docs/progress" },
    ],
  },
]

function Example() {
  return (
    <NavigationMenu>
      <NavigationMenuList style={styles.list}>
        {sections.map((section) => (
          <NavigationMenuItem key={section.value} value={section.value}>
            <NavigationMenuTrigger
              render={(props, state) => (
                <Pressable {...props} style={styles.trigger}>
                  <Text style={styles.label}>{section.label}</Text>
                  <Text style={styles.hint}>{state.open ? "−" : "+"}</Text>
                </Pressable>
              )}
            />
            <NavigationMenuContent
              render={<View aria-label={section.label} />}
              style={styles.content}
            >
              {(state) => (
                <>
                  <Text style={styles.hint}>
                    {state.motion ? `Moved in ${state.motion}` : "Opened"}
                  </Text>
                  {section.links.map((link, index) => (
                    <NavigationMenuLink
                      key={link.title}
                      current={index === 0}
                      onPress={() => Linking.openURL(link.href)}
                      render={(props, linkState) => (
                        <Pressable {...props} style={styles.link}>
                          <Text style={styles.label}>{link.title}</Text>
                          {linkState.current && (
                            <Text style={styles.hint}>You're here</Text>
                          )}
                        </Pressable>
                      )}
                    />
                  ))}
                </>
              )}
            </NavigationMenuContent>
          </NavigationMenuItem>
        ))}
        <NavigationMenuItem value="pricing">
          <NavigationMenuTrigger
            disabled
            render={(props, state) => (
              <Pressable {...props} style={styles.trigger}>
                <Text style={styles.label}>Pricing</Text>
                {state.disabled && <Text style={styles.badge}>Soon</Text>}
              </Pressable>
            )}
          />
          <NavigationMenuContent style={styles.content}>
            <Text>Plans for teams.</Text>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
      <NavigationMenuViewport sideOffset={8} style={styles.viewport} />
    </NavigationMenu>
  )
}

const styles = StyleSheet.create({
  list: { flexDirection: "row", gap: 4 },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  label: { fontSize: 14, fontWeight: "500" },
  viewport: {
    width: 260,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  content: { padding: 8, gap: 2 },
  link: { gap: 2, padding: 10, borderRadius: 8 },
  hint: { fontSize: 13, color: "#71717a" },
  badge: {
    paddingHorizontal: 6,
    borderRadius: 4,
    fontSize: 12,
    backgroundColor: "#f4f4f5",
  },
})

export { Example }
