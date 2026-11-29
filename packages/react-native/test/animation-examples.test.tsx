import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { Animated, StyleSheet } from "react-native"
import { Example as AlertDialog } from "../../../examples/components/alert-dialog/react-native/animation"
import { Example as Autocomplete } from "../../../examples/components/autocomplete/react-native/animation"
import { Example as Dialog } from "../../../examples/components/dialog/react-native/animation"
import { Example as NavigationMenu } from "../../../examples/components/navigation-menu/react-native/animation"
import { Example as Popover } from "../../../examples/components/popover/react-native/animation"
import { Example as Select } from "../../../examples/components/select/react-native/animation"
import { Example as Tooltip } from "../../../examples/components/tooltip/react-native/animation"
import { LogContext } from "../../../examples/shared/react/log"
import { OverlayHost } from "../src/overlays"

const press = (text: string) =>
  fireEvent.press(screen.getByText(text, { includeHiddenElements: true }))
const type = (text: string) =>
  fireEvent.changeText(screen.getByPlaceholderText("e.g. Mango"), text)

const examples = [
  {
    name: "alert-dialog",
    Example: AlertDialog,
    open: () => press("Leave Workspace"),
    close: () => press("Cancel"),
    content: "Leave this workspace?",
  },
  {
    name: "autocomplete",
    Example: Autocomplete,
    open: () => type("a"),
    close: () => press("Apricot"),
    content: "Avocado",
  },
  {
    name: "dialog",
    Example: Dialog,
    open: () => press("Slide In"),
    close: () => press("Close"),
    content: "Slide and fade",
  },
  {
    name: "navigation-menu",
    Example: NavigationMenu,
    open: () => press("Guides"),
    close: () => press("Guides"),
    content: "Introduction",
  },
  {
    name: "popover",
    Example: Popover,
    open: () => press("What's New"),
    close: () => press("What's New"),
    content: "What's new",
  },
  {
    name: "select",
    Example: Select,
    open: () => press("▾"),
    close: () => press("▾"),
    content: "Viewer",
  },
  {
    name: "tooltip",
    Example: Tooltip,
    open: () => press("▤"),
    close: () => press("▤"),
    content: "Archive",
  },
]

function opacityAbove(text: string) {
  for (
    let node = screen.getByText(text, { includeHiddenElements: true }).parent;
    node;
    node = node.parent
  ) {
    const { opacity } = StyleSheet.flatten(node.props.style) ?? {}
    if (opacity !== undefined) {
      return opacity
    }
  }
}

const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms))

// Jest has no native driver to write animated values back to the views.
const timing = Animated.timing
beforeEach(() => {
  jest.useFakeTimers()
  jest
    .spyOn(Animated, "timing")
    .mockImplementation((value, config) =>
      timing(value, { ...config, useNativeDriver: false })
    )
})
afterEach(() => {
  jest.restoreAllMocks()
  jest.useRealTimers()
})

test.each(examples)(
  "the $name animation example shows its content again when reopened during the exit",
  async ({ Example, open, close, content }) => {
    await render(
      <LogContext value={() => {}}>
        <OverlayHost>
          <Example />
        </OverlayHost>
      </LogContext>
    )
    await open()
    await wait(1000)
    expect(opacityAbove(content)).toBe(1)
    await close()
    await wait(50)
    await open()
    await wait(1000)
    expect(opacityAbove(content)).toBe(1)
  }
)
