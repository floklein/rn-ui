import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react-native"
import { createRef } from "react"
import { type HostInstance, Platform, Text, View } from "react-native"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../src/menu"
import { Menubar, type MenubarProps } from "../src/menubar"
import { OverlayHost } from "../src/overlays"
import { checkDirection, checkPattern } from "../src/testing"
import { layOutIn } from "./fixtures/direction"

const os = Platform.OS as "ios" | "android"
const itemRole = (role: string) => (os === "ios" ? "button" : role)

type Rect = [x: number, y: number, width: number, height: number]

const boxes = new Map<string | undefined, Rect>()
let measureInWindow: jest.Mock | undefined
beforeEach(async () => {
  boxes.clear()
  boxes.set(undefined, [0, 0, 400, 800])
  boxes.set("file", [0, 0, 80, 40])
  boxes.set("edit", [80, 0, 80, 40])
  boxes.set("view", [160, 0, 80, 40])
  const ref = createRef<HostInstance>()
  await render(<View ref={ref} />)
  measureInWindow = ref.current!.measureInWindow as unknown as jest.Mock
  await cleanup()
  measureInWindow.mockImplementation(function (
    this: { props: { testID?: string } },
    onSuccess: (...rect: Rect) => void
  ) {
    onSuccess(...(boxes.get(this.props.testID) ?? [0, 0, 0, 0]))
  })
})
afterEach(() => measureInWindow?.mockReset())

// Jest's views don't lay out.
beforeAll(() => {
  Object.assign(View.prototype, {
    getBoundingClientRect(this: { props: { testID?: string } }) {
      const [left, top, width, height] = boxes.get(this.props.testID) ?? [
        0, 0, 0, 0,
      ]
      return { left, top, width, height }
    },
  })
})

function App(
  props: MenubarProps & {
    editDisabled?: boolean
    onFileOpenChange?: (open: boolean, reason: string) => void
    fileExit?: boolean
    viewRef?: (view: unknown) => void
  }
) {
  const { editDisabled, onFileOpenChange, fileExit, viewRef, ...options } =
    props
  return (
    <OverlayHost>
      <Menubar aria-label="Text editor" testID="menubar" {...options}>
        <Menu
          onOpenChange={(open, details) =>
            onFileOpenChange?.(open, details.reason)
          }
        >
          <MenuTrigger testID="file">
            <Text>File</Text>
          </MenuTrigger>
          <MenuContent
            testID="file-content"
            onExit={fileExit ? (done) => setTimeout(done, 30) : undefined}
          >
            <MenuItem value="new">
              <Text>New</Text>
            </MenuItem>
            <MenuItem value="open">
              <Text>Open</Text>
            </MenuItem>
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger testID="edit" disabled={editDisabled}>
            <Text>Edit</Text>
          </MenuTrigger>
          <MenuContent testID="edit-content">
            <MenuItem value="undo">
              <Text>Undo</Text>
            </MenuItem>
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger testID="view">
            <Text>View</Text>
          </MenuTrigger>
          <MenuContent testID="view-content" ref={viewRef}>
            <MenuItem value="zoom">
              <Text>Zoom</Text>
            </MenuItem>
          </MenuContent>
        </Menu>
      </Menubar>
    </OverlayHost>
  )
}

const expanded = (id: string) =>
  screen.getByTestId(id).props.accessibilityState?.expanded

test("its triggers are menu items of a menubar, and a press on one opens its menu", async () => {
  await render(<App />)
  expect(screen.getByTestId("menubar").props.accessibilityRole).toBe("menubar")
  expect(screen.getByTestId("file").props.accessibilityRole).toBe(
    itemRole("menuitem")
  )
  await fireEvent.press(screen.getByTestId("file"))
  expect(expanded("file")).toBe(true)
  expect(screen.getByTestId("file-content").props.accessibilityRole).toBe(
    "menu"
  )
})

// The full-screen press layer of an open modal menu.
type Node = { props: Record<string, any>; children: (Node | string)[] }
function backdrop() {
  const find = (node: Node | string): Node | undefined =>
    typeof node === "string"
      ? undefined
      : node.props.accessible === false && node.props.onClick
        ? node
        : node.children.map(find).find(Boolean)
  return find(screen.container as never) as never
}

const pressAt = (x: number, y: number) =>
  fireEvent.press(backdrop(), { nativeEvent: { pageX: x, pageY: y } })

test("while a menu is open over the screen, a press on another trigger switches to its menu", async () => {
  await render(<App />)
  await fireEvent.press(screen.getByTestId("file"))
  await pressAt(200, 20)
  expect(expanded("file")).toBe(false)
  expect(expanded("view")).toBe(true)
  expect(screen.getByRole(itemRole("menuitem"), { name: "Zoom" })).toBeTruthy()
  expect(screen.queryByRole(itemRole("menuitem"), { name: "New" })).toBeNull()
})

test("a press on a disabled trigger leaves the open menu open, and one elsewhere closes it", async () => {
  await render(<App editDisabled />)
  await fireEvent.press(screen.getByTestId("file"))
  await pressAt(100, 20)
  expect(expanded("file")).toBe(true)
  expect(expanded("edit")).toBe(false)
  await pressAt(200, 400)
  expect(expanded("file")).toBe(false)
})

test("a disabled menubar disables every trigger, and a press opens nothing", async () => {
  await render(<App disabled />)
  const file = screen.getByTestId("file")
  expect(file.props.accessibilityState?.disabled).toBe(true)
  await fireEvent.press(file)
  expect(expanded("file")).toBe(false)
})

test("the root's state says whether one of its menus is open", async () => {
  await render(
    <App
      style={(state: { open: boolean }) => ({ opacity: state.open ? 1 : 0.5 })}
    />
  )
  const opacity = () =>
    [screen.getByTestId("menubar").props.style].flat().at(-1)?.opacity
  expect(opacity()).toBe(0.5)
  await fireEvent.press(screen.getByTestId("file"))
  expect(opacity()).toBe(1)
  await fireEvent.press(screen.getByRole(itemRole("menuitem"), { name: "New" }))
  expect(opacity()).toBe(0.5)
})

test("passes the menubar pattern", async () => {
  await render(<App />)
  await expect(
    checkPattern(screen.container, "menubar", { os, act })
  ).resolves.toBeUndefined()
})

test("passes the menubar pattern without a Modal, switching menus from a trigger", async () => {
  await render(<App modal={false} />)
  await expect(
    checkPattern(screen.container, "menubar", { os, act })
  ).resolves.toBeUndefined()
})

test("passes the menubar pattern when it's disabled", async () => {
  await render(<App disabled />)
  await expect(
    checkPattern(screen.container, "menubar", { os, act })
  ).resolves.toBeUndefined()
})

test("acts the same right to left", async () => {
  await expect(
    checkDirection(
      async (direction) => {
        layOutIn(direction)
        await render(<App />)
        return screen.container
      },
      { os, act }
    )
  ).resolves.toBeUndefined()
})

test("a vertical menubar opens its menus to the side", async () => {
  await render(<App orientation="vertical" />)
  await fireEvent.press(screen.getByTestId("file"))
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
  const content = screen.getByTestId("file-content")
  const side = [content.props.style].flat().find((style) => style?.left)
  expect(side?.left).toBe(84)
})

// A finger's touch, as the host sees it: the part it lands on, then the host.
async function touch(id: string) {
  const node = screen.getByTestId(id)
  await act(() => node.props.onTouchStart?.({ nativeEvent: {} }))
  let host: any = node.parent
  while (host && !host.props.onTouchEnd) {
    host = host.parent
  }
  const nativeEvent = { pageX: 0, pageY: 0, timestamp: 1 }
  await act(() => {
    host.props.onTouchStart({ nativeEvent })
    host.props.onTouchEnd({ nativeEvent })
  })
  await fireEvent.press(node)
}

test("without a Modal, a touch on another trigger switches menus as the menubar does", async () => {
  const reasons: string[] = []
  await render(
    <App
      modal={false}
      onFileOpenChange={(open, reason) => reasons.push(`${open}:${reason}`)}
    />
  )
  await touch("file")
  await touch("view")
  expect(reasons).toEqual(["true:trigger-press", "false:submenu-switch"])
  expect(expanded("view")).toBe(true)
})

test("a menu animating out as another opens over the screen mounts the next menu once", async () => {
  const mounts: string[] = []
  await render(<App fileExit viewRef={(view) => view && mounts.push("view")} />)
  await fireEvent.press(screen.getByTestId("file"))
  await pressAt(200, 20)
  await act(() => new Promise((resolve) => setTimeout(resolve, 60)))
  expect(mounts).toEqual(["view"])
  expect(screen.getByRole(itemRole("menuitem"), { name: "Zoom" })).toBeTruthy()
})
