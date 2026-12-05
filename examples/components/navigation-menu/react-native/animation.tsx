import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "@ui-sdk/react-native/navigation-menu"
import { useEffect, useState } from "react"
import { Animated, Linking, StyleSheet, Text } from "react-native"
import { useLog } from "../../../shared/react/log"

const sections = [
  {
    value: "guides",
    label: "Guides",
    links: [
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
    ],
  },
  {
    value: "components",
    label: "Components",
    links: [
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
    ],
  },
]

const fade = (progress: Animated.Value, toValue: number) =>
  Animated.timing(progress, { toValue, duration: 150, useNativeDriver: true })

function Enter({ progress }: { progress: Animated.Value }) {
  useEffect(() => {
    fade(progress, 1).start()
  }, [progress])
  return null
}

function Panel({ links }: { links: (typeof sections)[number]["links"] }) {
  const [progress] = useState(() => new Animated.Value(0))
  return (
    <NavigationMenuContent
      render={<Animated.View style={{ opacity: progress }} />}
      style={styles.content}
      onExit={(done) => fade(progress, 0).start(() => done())}
    >
      {(state) => (
        <>
          {state.open && <Enter progress={progress} />}
          {links.map((page) => (
            <NavigationMenuLink
              key={page.title}
              style={styles.link}
              onPress={() => Linking.openURL(page.href)}
            >
              <Text style={styles.label}>{page.title}</Text>
              <Text style={styles.hint}>{page.description}</Text>
            </NavigationMenuLink>
          ))}
        </>
      )}
    </NavigationMenuContent>
  )
}

function Example() {
  const log = useLog()
  return (
    <NavigationMenu
      onValueChange={(value) => log(value ? `Showing ${value}` : "Closing")}
      onOpenChangeComplete={(open) =>
        log(open ? "Finished opening" : "Finished closing")
      }
    >
      <NavigationMenuList style={styles.list}>
        {sections.map((section) => (
          <NavigationMenuItem key={section.value} value={section.value}>
            <NavigationMenuTrigger
              style={(state) => [styles.trigger, state.open && styles.open]}
            >
              <Text style={styles.label}>{section.label}</Text>
            </NavigationMenuTrigger>
            <Panel links={section.links} />
          </NavigationMenuItem>
        ))}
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
