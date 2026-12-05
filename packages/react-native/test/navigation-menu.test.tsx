import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { createRef } from "react"
import { AccessibilityInfo, type HostInstance, Text, View } from "react-native"
import {
  createNavigationMenuController,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  type NavigationMenuIndicatorState,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  type NavigationMenuProps,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "../src/navigation-menu"
import { layerInput } from "../src/native-host"
import { OverlayHost } from "../src/overlays"

type Rect = [x: number, y: number, width: number, height: number]

let measureInWindow: jest.Mock | undefined
beforeEach(async () => {
  const boxes = new Map<string | undefined, Rect>([
    [undefined, [0, 0, 400, 800]],
    ["trigger-guides", [20, 40, 80, 20]],
    ["trigger-components", [120, 40, 100, 20]],
    ["viewport", [0, 0, 240, 120]],
    ["list", [10, 30, 300, 40]],
    ["link-docs", [240, 40, 40, 20]],
  ])
  const ref = createRef<HostInstance>()
  await render(<View ref={ref} />)
  screen.unmount()
  measureInWindow = ref.current!.measureInWindow as unknown as jest.Mock
  measureInWindow.mockImplementation(function (
    this: { props: { testID?: string } },
    onSuccess: (...rect: Rect) => void
  ) {
    onSuccess(...(boxes.get(this.props.testID) ?? [0, 0, 0, 0]))
  })
})
afterEach(() => measureInWindow?.mockReset())

function Example({
  onLinkPress,
  viewport = true,
  ...props
}: NavigationMenuProps & { onLinkPress?: () => void; viewport?: boolean }) {
  return (
    <OverlayHost>
      <View testID="screen">
        <NavigationMenu {...props}>
          <NavigationMenuList>
            <NavigationMenuItem value="guides">
              <NavigationMenuTrigger testID="trigger-guides">
                <Text>Guides</Text>
              </NavigationMenuTrigger>
              <NavigationMenuContent testID="content-guides">
                <NavigationMenuLink onPress={onLinkPress}>
                  <Text>Introduction</Text>
                </NavigationMenuLink>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem value="components">
              <NavigationMenuTrigger testID="trigger-components">
                <Text>Components</Text>
              </NavigationMenuTrigger>
              <NavigationMenuContent testID="content-components">
                <NavigationMenuLink>
                  <Text>Dialog</Text>
                </NavigationMenuLink>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink current>
                <Text>Docs</Text>
              </NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
          {viewport && <NavigationMenuViewport testID="viewport" />}
        </NavigationMenu>
      </View>
    </OverlayHost>
  )
}

const press = (testID: string) => fireEvent.press(screen.getByTestId(testID))

type Node = {
  parent: Node | null
  props: Record<string, ((event: object) => void) | undefined>
}

// React Native's touches bubble to the root, which fireEvent doesn't do.
async function touch(node: unknown) {
  const path: Node[] = []
  for (let at = node as Node | null; at; at = at.parent) {
    path.push(at)
  }
  const nativeEvent = { pageX: 10, pageY: 10 }
  await act(() => {
    for (const at of path) {
      at.props.onTouchStart?.({ nativeEvent })
    }
    for (const at of path) {
      at.props.onTouchEnd?.({ nativeEvent })
    }
  })
}

test("pressing a trigger opens its content in the viewport, outside the screen, and pressing it again closes it", async () => {
  await render(<Example />)
  expect(screen.queryByText("Introduction")).toBeNull()
  await press("trigger-guides")
  expect(screen.getByTestId("viewport")).toContainElement(
    screen.getByText("Introduction")
  )
  expect(screen.getByTestId("screen")).not.toContainElement(
    screen.getByTestId("viewport")
  )
  expect(
    screen.getByRole("button", { name: "Guides", expanded: true })
  ).toBeOnTheScreen()
  await press("trigger-guides")
  expect(screen.queryByText("Introduction")).toBeNull()
  expect(screen.queryByTestId("viewport")).toBeNull()
})

test("another trigger takes the open viewport over, and each content's motion says which way it moves", async () => {
  const motions: Record<string, unknown> = {}
  const onExit = jest.fn()
  await render(
    <OverlayHost>
      <NavigationMenu>
        <NavigationMenuList>
          {["guides", "components"].map((value) => (
            <NavigationMenuItem key={value} value={value}>
              <NavigationMenuTrigger testID={`trigger-${value}`}>
                <Text>{value}</Text>
              </NavigationMenuTrigger>
              <NavigationMenuContent
                onExit={onExit}
                style={(state) => {
                  motions[value] = state.motion
                  return {}
                }}
              >
                <Text>{`${value} links`}</Text>
              </NavigationMenuContent>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
        <NavigationMenuViewport testID="viewport" />
      </NavigationMenu>
    </OverlayHost>
  )
  await press("trigger-guides")
  expect(motions.guides).toBeNull()
  await press("trigger-components")
  expect(motions).toEqual({ guides: "to-start", components: "from-end" })
  expect(screen.getByTestId("viewport")).toContainElement(
    screen.getByText("guides links", { includeHiddenElements: true })
  )
  expect(onExit).toHaveBeenCalledTimes(1)
  await act(() => onExit.mock.calls[0][0]())
  expect(
    screen.queryByText("guides links", { includeHiddenElements: true })
  ).toBeNull()
  expect(screen.getByText("components links")).toBeOnTheScreen()
  await press("trigger-guides")
  expect(motions.guides).toBe("from-start")
})

test("pressing a link runs the app's handler and closes the menu, with the link-press reason", async () => {
  const onLinkPress = jest.fn()
  const onValueChange = jest.fn()
  await render(
    <Example onLinkPress={onLinkPress} onValueChange={onValueChange} />
  )
  await press("trigger-guides")
  await fireEvent.press(screen.getByRole("link", { name: "Introduction" }))
  expect(onLinkPress).toHaveBeenCalledTimes(1)
  expect(onValueChange).toHaveBeenLastCalledWith(
    null,
    expect.objectContaining({ reason: "link-press" })
  )
  expect(screen.queryByText("Introduction")).toBeNull()
})

test("the current page's link reads as selected", async () => {
  await render(<Example />)
  expect(
    screen.getByRole("link", { name: "Docs", selected: true })
  ).toBeOnTheScreen()
})

test("a touch outside the menu closes it, and a touch on its triggers or panel doesn't", async () => {
  const onValueChange = jest.fn()
  await render(<Example onValueChange={onValueChange} />)
  await press("trigger-guides")
  await touch(screen.getByText("Introduction"))
  await touch(screen.getByTestId("trigger-components"))
  expect(screen.getByText("Introduction")).toBeOnTheScreen()
  await touch(screen.getByTestId("screen"))
  expect(screen.queryByText("Introduction")).toBeNull()
  expect(onValueChange).toHaveBeenLastCalledWith(
    null,
    expect.objectContaining({ reason: "outside-press" })
  )
})

test("back closes the open panel, and so does VoiceOver's escape gesture on it", async () => {
  const onValueChange = jest.fn()
  await render(<Example onValueChange={onValueChange} />)
  await press("trigger-guides")
  await act(() => layerInput()!.back())
  expect(screen.queryByText("Introduction")).toBeNull()
  expect(onValueChange).toHaveBeenLastCalledWith(
    null,
    expect.objectContaining({ reason: "back" })
  )
  await press("trigger-guides")
  await fireEvent(screen.getByTestId("viewport"), "accessibilityEscape")
  expect(screen.queryByText("Introduction")).toBeNull()
  expect(onValueChange).toHaveBeenLastCalledWith(
    null,
    expect.objectContaining({ reason: "escape-key" })
  )
  expect(layerInput()).toBeUndefined()
})

const at = (testID: string) => {
  const { top, left } = screen.getByTestId(testID).props.style as {
    top: number
    left: number
  }
  return { top, left }
}

test("the viewport opens below the open trigger, lined up with its start, and follows another trigger", async () => {
  await render(<Example />)
  await press("trigger-guides")
  expect(at("viewport")).toEqual({ top: 64, left: 20 })
  await press("trigger-components")
  expect(at("viewport")).toEqual({ top: 64, left: 120 })
})

test("without a viewport, each content is its own popup placed against its trigger", async () => {
  await render(<Example viewport={false} />)
  await press("trigger-components")
  expect(screen.getByTestId("screen")).not.toContainElement(
    screen.getByTestId("content-components")
  )
  expect(at("content-components")).toEqual({ top: 64, left: 120 })
  await press("trigger-guides")
  expect(screen.queryByText("Dialog")).toBeNull()
  expect(screen.getByText("Introduction")).toBeOnTheScreen()
})

test("a vertical menu opens its panel beside the trigger", async () => {
  await render(<Example orientation="vertical" />)
  await press("trigger-guides")
  expect(at("viewport")).toEqual({ top: 40, left: 104 })
})

test("onOpenChangeComplete reports the menu opening and closing, not a switch", async () => {
  const onOpenChangeComplete = jest.fn()
  await render(<Example onOpenChangeComplete={onOpenChangeComplete} />)
  await press("trigger-guides")
  await press("trigger-components")
  expect(onOpenChangeComplete.mock.calls).toEqual([[true]])
  await press("trigger-components")
  expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]])
})

test("a closing content with onExit keeps the viewport until done", async () => {
  const onExit = jest.fn()
  const onOpenChangeComplete = jest.fn()
  await render(
    <OverlayHost>
      <NavigationMenu onOpenChangeComplete={onOpenChangeComplete}>
        <NavigationMenuList>
          <NavigationMenuItem value="guides">
            <NavigationMenuTrigger testID="trigger-guides">
              <Text>Guides</Text>
            </NavigationMenuTrigger>
            <NavigationMenuContent
              onExit={onExit}
              style={(state) => (state.endingStyle ? { opacity: 0.5 } : {})}
            >
              <Text>Introduction</Text>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
        <NavigationMenuViewport testID="viewport" />
      </NavigationMenu>
    </OverlayHost>
  )
  await press("trigger-guides")
  await press("trigger-guides")
  expect(onExit).toHaveBeenCalledTimes(1)
  expect(screen.getByTestId("viewport")).toBeOnTheScreen()
  expect(onOpenChangeComplete.mock.calls).toEqual([[true]])
  await act(() => onExit.mock.calls[0][0]())
  expect(screen.queryByTestId("viewport")).toBeNull()
  expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]])
})

function Nested(props: NavigationMenuProps) {
  return (
    <OverlayHost>
      <View testID="screen">
        <NavigationMenu {...props}>
          <NavigationMenuList>
            <NavigationMenuItem value="components">
              <NavigationMenuTrigger testID="trigger-components">
                <Text>Components</Text>
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <NavigationMenu orientation="vertical">
                  <NavigationMenuList>
                    <NavigationMenuItem value="overlays">
                      <NavigationMenuTrigger testID="trigger-overlays">
                        <Text>Overlays</Text>
                      </NavigationMenuTrigger>
                      <NavigationMenuContent testID="content-overlays">
                        <NavigationMenuLink>
                          <Text>Dialog</Text>
                        </NavigationMenuLink>
                      </NavigationMenuContent>
                    </NavigationMenuItem>
                  </NavigationMenuList>
                </NavigationMenu>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem value="guides">
              <NavigationMenuTrigger testID="trigger-guides">
                <Text>Guides</Text>
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <Text>Introduction</Text>
              </NavigationMenuContent>
            </NavigationMenuItem>
          </NavigationMenuList>
          <NavigationMenuViewport testID="viewport" />
        </NavigationMenu>
      </View>
    </OverlayHost>
  )
}

test("a nested menu opens its own popup, and closes when its parent moves to another item", async () => {
  await render(<Nested />)
  await press("trigger-components")
  await press("trigger-overlays")
  expect(screen.getByTestId("viewport")).not.toContainElement(
    screen.getByTestId("content-overlays")
  )
  await touch(screen.getByText("Dialog"))
  expect(screen.getByText("Dialog")).toBeOnTheScreen()
  await press("trigger-guides")
  expect(screen.queryByText("Dialog")).toBeNull()
  await press("trigger-components")
  expect(screen.getByText("Overlays")).toBeOnTheScreen()
  expect(screen.queryByText("Dialog")).toBeNull()
})

test("a link in a nested menu closes every menu around it", async () => {
  const onValueChange = jest.fn()
  await render(<Nested onValueChange={onValueChange} />)
  await press("trigger-components")
  await press("trigger-overlays")
  await fireEvent.press(screen.getByRole("link", { name: "Dialog" }))
  expect(screen.queryByText("Overlays")).toBeNull()
  expect(onValueChange).toHaveBeenLastCalledWith(
    null,
    expect.objectContaining({ reason: "link-press" })
  )
})

test("back closes the nested menu first, then its parent", async () => {
  await render(<Nested />)
  await press("trigger-components")
  await press("trigger-overlays")
  await act(() => layerInput()!.back())
  expect(screen.queryByText("Dialog")).toBeNull()
  expect(screen.getByText("Overlays")).toBeOnTheScreen()
  await act(() => layerInput()!.back())
  expect(screen.queryByText("Overlays")).toBeNull()
})

const pointer = (testID: string, type: "pointerEnter" | "pointerLeave") =>
  fireEvent(screen.getByTestId(testID), type, {
    nativeEvent: { pointerType: "mouse", clientX: 0, clientY: 0 },
  })

async function withTimers(run: () => Promise<void>) {
  jest.useFakeTimers()
  try {
    await run()
  } finally {
    jest.useRealTimers()
  }
}

test("a mouse resting on a trigger opens it after the delay, and leaving closes it after at least 100 ms", () =>
  withTimers(async () => {
    await render(<Example closeDelay={0} />)
    await pointer("trigger-guides", "pointerEnter")
    await act(() => jest.advanceTimersByTime(49))
    expect(screen.queryByText("Introduction")).toBeNull()
    await act(() => jest.advanceTimersByTime(1))
    expect(screen.getByText("Introduction")).toBeOnTheScreen()
    await pointer("trigger-guides", "pointerLeave")
    await act(() => jest.advanceTimersByTime(99))
    expect(screen.getByText("Introduction")).toBeOnTheScreen()
    await pointer("viewport", "pointerEnter")
    await act(() => jest.advanceTimersByTime(1000))
    expect(screen.getByText("Introduction")).toBeOnTheScreen()
    await pointer("viewport", "pointerLeave")
    await act(() => jest.advanceTimersByTime(100))
    expect(screen.queryByText("Introduction")).toBeNull()
  }))

test("a press on a trigger a pointer opened keeps it open", () =>
  withTimers(async () => {
    await render(<Example />)
    await pointer("trigger-guides", "pointerEnter")
    await act(() => jest.advanceTimersByTime(50))
    await press("trigger-guides")
    await pointer("trigger-guides", "pointerLeave")
    await act(() => jest.advanceTimersByTime(1000))
    expect(screen.getByText("Introduction")).toBeOnTheScreen()
  }))

test("a touch never opens a panel on its own, and openOnHover={false} ignores a mouse", () =>
  withTimers(async () => {
    await render(<Example openOnHover={false} />)
    await pointer("trigger-guides", "pointerEnter")
    await act(() => jest.advanceTimersByTime(1000))
    expect(screen.queryByText("Introduction")).toBeNull()
  }))

test("a controller opens, reads and closes the menu from outside it", async () => {
  const controller = createNavigationMenuController()
  await render(<Example controller={controller} />)
  await act(() => controller.setValue("components"))
  expect(screen.getByText("Dialog")).toBeOnTheScreen()
  expect(controller.getValue()).toBe("components")
  await act(() => controller.close())
  expect(screen.queryByText("Dialog")).toBeNull()
  expect(controller.isOpen()).toBe(false)
})

test("a controlled menu shows its value and asks to change it", async () => {
  const onValueChange = jest.fn()
  await render(<Example value="guides" onValueChange={onValueChange} />)
  expect(screen.getByText("Introduction")).toBeOnTheScreen()
  await press("trigger-components")
  expect(onValueChange).toHaveBeenLastCalledWith(
    "components",
    expect.objectContaining({ reason: "trigger-press" })
  )
  expect(screen.getByText("Introduction")).toBeOnTheScreen()
})

test("a disabled trigger reads as disabled and opens nothing", async () => {
  await render(
    <OverlayHost>
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem value="guides">
            <NavigationMenuTrigger disabled testID="trigger-guides">
              <Text>Guides</Text>
            </NavigationMenuTrigger>
            <NavigationMenuContent>
              <Text>Introduction</Text>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </OverlayHost>
  )
  expect(
    screen.getByRole("button", { name: "Guides", disabled: true })
  ).toBeOnTheScreen()
  await press("trigger-guides")
  expect(screen.queryByText("Introduction")).toBeNull()
})

test("kept-mounted content stays in its item while closed, hidden from screen readers", async () => {
  await render(
    <OverlayHost>
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem value="guides" testID="item">
            <NavigationMenuTrigger testID="trigger-guides">
              <Text>Guides</Text>
            </NavigationMenuTrigger>
            <NavigationMenuContent keepMounted>
              <Text>Introduction</Text>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
        <NavigationMenuViewport testID="viewport" />
      </NavigationMenu>
    </OverlayHost>
  )
  expect(screen.queryByText("Introduction")).toBeNull()
  expect(screen.getByTestId("item")).toContainElement(
    screen.getByText("Introduction", { includeHiddenElements: true })
  )
  await press("trigger-guides")
  expect(screen.getByTestId("viewport")).toContainElement(
    screen.getByText("Introduction")
  )
})

test("the indicator covers the open trigger, or the current page's link while every panel is closed, from the list's edges", async () => {
  let indicator: NavigationMenuIndicatorState | undefined
  await render(
    <OverlayHost>
      <NavigationMenu>
        <NavigationMenuList testID="list">
          <NavigationMenuItem value="guides">
            <NavigationMenuTrigger testID="trigger-guides">
              <Text>Guides</Text>
            </NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink current>
                <Text>Introduction</Text>
              </NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink current testID="link-docs">
              <Text>Docs</Text>
            </NavigationMenuLink>
          </NavigationMenuItem>
          <NavigationMenuIndicator
            style={(state) => {
              indicator = state
              return {}
            }}
          />
        </NavigationMenuList>
        <NavigationMenuViewport />
      </NavigationMenu>
    </OverlayHost>
  )
  await fireEvent(screen.getByTestId("list"), "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 40 } },
  })
  expect(indicator).toMatchObject({
    open: false,
    activeItemLeft: 230,
    activeItemTop: 10,
    activeItemRight: 30,
    activeItemBottom: 10,
    activeItemWidth: 40,
    activeItemHeight: 20,
  })
  await press("trigger-guides")
  expect(indicator).toMatchObject({
    open: true,
    activeItemLeft: 10,
    activeItemRight: 210,
    activeItemWidth: 80,
  })
})

test("the viewport's state holds the open content's size, the web's --viewport-width and --viewport-height", async () => {
  const sizes: unknown[] = []
  await render(
    <OverlayHost>
      <NavigationMenu>
        <NavigationMenuList>
          {["guides", "components"].map((value) => (
            <NavigationMenuItem key={value} value={value}>
              <NavigationMenuTrigger testID={`trigger-${value}`}>
                <Text>{value}</Text>
              </NavigationMenuTrigger>
              <NavigationMenuContent testID={`content-${value}`}>
                <Text>{`${value} links`}</Text>
              </NavigationMenuContent>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
        <NavigationMenuViewport
          style={(state) => {
            sizes.push([state.viewportWidth, state.viewportHeight])
            return {}
          }}
        />
      </NavigationMenu>
    </OverlayHost>
  )
  const layout = (testID: string, width: number, height: number) =>
    fireEvent(screen.getByTestId(testID), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width, height } },
    })
  await press("trigger-guides")
  expect(sizes.at(-1)).toEqual([undefined, undefined])
  await layout("content-guides", 280, 120)
  expect(sizes.at(-1)).toEqual([280, 120])
  await press("trigger-components")
  await layout("content-components", 320, 200)
  expect(sizes.at(-1)).toEqual([320, 200])
})

test("without a viewport, kept-mounted content stays in its item while closed and opens as its own popup", async () => {
  await render(
    <OverlayHost>
      <View testID="screen">
        <NavigationMenu>
          <NavigationMenuList>
            <NavigationMenuItem value="guides" testID="item">
              <NavigationMenuTrigger testID="trigger-guides">
                <Text>Guides</Text>
              </NavigationMenuTrigger>
              <NavigationMenuContent keepMounted testID="content-guides">
                <Text>Introduction</Text>
              </NavigationMenuContent>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      </View>
    </OverlayHost>
  )
  expect(screen.getByTestId("item")).toContainElement(
    screen.getByText("Introduction", { includeHiddenElements: true })
  )
  await press("trigger-guides")
  expect(screen.getByTestId("screen")).not.toContainElement(
    screen.getByText("Introduction")
  )
})

test("a screen reader's open moves it into the panel, and back closes it onto the trigger", async () => {
  const focused = jest.mocked(AccessibilityInfo.sendAccessibilityEvent)
  const screenReader = jest
    .mocked(AccessibilityInfo.addEventListener)
    .mock.calls.find(([event]) => event === "screenReaderChanged")![1] as (
    on: boolean
  ) => void
  await act(() => screenReader(true))
  try {
    await render(<Example />)
    focused.mockClear()
    const lastFocused = () =>
      (focused.mock.lastCall?.[0] as { props: { testID?: string } } | undefined)
        ?.props.testID
    await press("trigger-guides")
    // Once the placed panel has reached the screen.
    await act(() => new Promise(requestAnimationFrame))
    expect(lastFocused()).toBe("content-guides")
    await act(() => layerInput()!.back())
    expect(lastFocused()).toBe("trigger-guides")
  } finally {
    await act(() => screenReader(false))
  }
})

test("a touch open leaves the screen reader where it is", async () => {
  const focused = jest.mocked(AccessibilityInfo.sendAccessibilityEvent)
  await render(<Example />)
  focused.mockClear()
  await press("trigger-guides")
  await act(() => layerInput()!.back())
  expect(focused).not.toHaveBeenCalled()
})
