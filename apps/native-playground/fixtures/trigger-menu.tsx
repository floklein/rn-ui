import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuHint,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
} from "@ui-sdk/react-native/trigger-menu"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

const people = [
  { value: "hollis", label: "Hollis Grant" },
  { value: "ines", label: "Ines Moreau" },
  { value: "tomasz", label: "Tomasz Wojcik", disabled: true },
]

const commands = [
  {
    value: "status",
    label: "status",
    arguments: [
      { name: "status", required: true, items: ["available", "busy"] },
    ],
  },
]

// The readouts sit above the fields: the Android keyboard covers what's
// below them, and UiAutomator then reads it empty.
function Fixture() {
  const [changes, setChanges] = useState<string[]>([])
  const [submitted, setSubmitted] = useState("none")
  const [presses, setPresses] = useState(0)
  const log = (change: string) => setChanges((current) => [...current, change])
  return (
    <View style={styles.fixture}>
      <Text testID="changes">{changes.join(" ") || "none"}</Text>
      <Text testID="submitted">{submitted}</Text>
      <Pressable
        accessibilityRole="button"
        testID="under"
        onPress={() => setPresses(presses + 1)}
        style={styles.action}
      >
        <Text testID="presses">{presses}</Text>
      </Pressable>
      <TriggerMenu
        triggers={[
          { char: "@", items: people },
          { char: "/", boundary: "start", items: commands },
        ]}
        onOpenChange={(open, details) => log(`${open}:${details.reason}`)}
        onSelect={(value, details) =>
          log(["chose", value, ...Object.values(details.arguments)].join(":"))
        }
      >
        <TriggerMenuInput
          testID="input"
          aria-label="Message"
          style={styles.input}
        />
        <TriggerMenuHint testID="hint" style={styles.hint} />
        <TriggerMenuContent testID="content" style={styles.content}>
          <TriggerMenuList>
            {(state) =>
              (
                state.items as (
                  string | { value: string; label?: string; disabled?: boolean }
                )[]
              ).map((entry) => {
                const item =
                  typeof entry === "string" ? { value: entry } : entry
                return (
                  <TriggerMenuItem
                    key={item.value}
                    testID={`item-${item.value}`}
                    value={item.value}
                    label={item.label}
                    disabled={item.disabled}
                    style={(itemState) => [
                      styles.item,
                      itemState.highlighted && styles.highlighted,
                      itemState.disabled && styles.disabled,
                    ]}
                  >
                    <Text>{item.label ?? item.value}</Text>
                  </TriggerMenuItem>
                )
              })
            }
          </TriggerMenuList>
          <TriggerMenuEmpty testID="empty">
            <Text>No one found</Text>
          </TriggerMenuEmpty>
        </TriggerMenuContent>
      </TriggerMenu>
      <TriggerMenu triggers={[{ char: "@", items: people }]}>
        <TriggerMenuInput
          testID="single-input"
          aria-label="Task"
          multiline={false}
          onSubmit={setSubmitted}
          style={styles.input}
        />
        <TriggerMenuContent testID="single-content" style={styles.content} />
      </TriggerMenu>
    </View>
  )
}

const styles = StyleSheet.create({
  fixture: { alignSelf: "stretch", paddingHorizontal: 16, gap: 8 },
  action: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: "#f4f4f5",
  },
  input: {
    width: 260,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#d4d4d8",
  },
  hint: { color: "#71717a" },
  content: {
    width: 220,
    padding: 4,
    borderRadius: 8,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d4d4d8",
  },
  item: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  highlighted: { backgroundColor: "#f4f4f5" },
  disabled: { opacity: 0.4 },
})

export { Fixture }
