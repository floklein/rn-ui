import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react-native"
import { createRef } from "react"
import {
  AccessibilityInfo,
  type HostInstance,
  Platform,
  Text,
  View,
} from "react-native"
import { nativeHost, setNativeHost } from "@ui-sdk/core/native"
import {
  createMenuController,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  type MenuProps,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "../src/menu"
import { layerInput } from "../src/native-host"
import { OverlayHost } from "../src/overlays"
import { checkPattern } from "../src/testing"

const os = Platform.OS as "ios" | "android"
const itemRole = (role: string) => (os === "ios" ? "button" : role)

type Rect = [x: number, y: number, width: number, height: number]

const boxes = new Map<string | undefined, Rect>()
let measureInWindow: jest.Mock | undefined
beforeEach(async () => {
  boxes.clear()
  boxes.set(undefined, [0, 0, 400, 800])
  boxes.set("trigger", [20, 100, 120, 40])
  boxes.set("content", [0, 0, 200, 160])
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

function Edit(props: MenuProps) {
  return (
    <OverlayHost>
      <Menu {...props}>
        <MenuTrigger testID="trigger">
          <Text>Edit</Text>
        </MenuTrigger>
        <MenuContent testID="content">
          <MenuItem value="cut">
            <Text>Cut</Text>
          </MenuItem>
          <MenuItem value="copy" disabled>
            <Text>Copy</Text>
          </MenuItem>
          <MenuItem value="paste">
            <Text>Paste</Text>
          </MenuItem>
        </MenuContent>
      </Menu>
    </OverlayHost>
  )
}

const item = (name: string) =>
  screen.getByRole(itemRole("menuitem"), { name, includeHiddenElements: true })
const expanded = () =>
  screen.getByTestId("trigger").props.accessibilityState?.expanded

test("a press on the trigger opens the menu, and a press on an item runs it and closes the menu", async () => {
  const onAction = jest.fn()
  await render(<Edit onAction={onAction} />)
  expect(expanded()).toBe(false)
  await fireEvent.press(screen.getByTestId("trigger"))
  expect(expanded()).toBe(true)
  expect(screen.getByTestId("content").props.accessibilityRole).toBe("menu")
  await fireEvent.press(item("Paste"))
  expect(onAction).toHaveBeenCalledWith("paste", expect.anything())
  expect(expanded()).toBe(false)
})

// The parts the host is asked to focus, by test ID or text.
async function focusing(run: () => Promise<unknown>) {
  const host = nativeHost()!
  const focused: string[] = []
  setNativeHost({
    ...host,
    focus(part) {
      const props = part.props as {
        id?: string
        value?: string
        label?: string
      }
      focused.push(`${part.slot}:${props.label ?? props.value ?? ""}`)
      host.focus(part)
    },
  })
  try {
    await run()
  } finally {
    setNativeHost(host)
  }
  return focused
}

test("a touch on the trigger moves focus to the menu, and a screen reader's activation to its first item", async () => {
  await render(<Edit />)
  expect(
    await focusing(() => fireEvent.press(screen.getByTestId("trigger")))
  ).toEqual(["content:"])
  await fireEvent.press(screen.getByTestId("trigger"))
  expect(expanded()).toBe(false)
  const screenReader = jest
    .mocked(AccessibilityInfo.addEventListener)
    .mock.calls.find(([event]) => event === "screenReaderChanged")![1] as (
    on: boolean
  ) => void
  await act(() => screenReader(true))
  try {
    expect(
      await focusing(() => fireEvent.press(screen.getByTestId("trigger")))
    ).toEqual(["item:Cut"])
  } finally {
    await act(() => screenReader(false))
  }
})

test("a disabled item reads as disabled and a press doesn't run it", async () => {
  const onAction = jest.fn()
  await render(<Edit onAction={onAction} defaultOpen />)
  expect(item("Copy").props.accessibilityState).toMatchObject({
    disabled: true,
  })
  await fireEvent.press(item("Copy"))
  expect(onAction).not.toHaveBeenCalled()
  expect(expanded()).toBe(true)
})

function View_() {
  return (
    <OverlayHost>
      <Menu defaultOpen>
        <MenuTrigger testID="trigger">
          <Text>View</Text>
        </MenuTrigger>
        <MenuContent>
          <MenuCheckboxItem value="grid" testID="grid">
            <MenuItemIndicator testID="grid-check" />
            <Text>Show grid</Text>
          </MenuCheckboxItem>
          <MenuRadioGroup defaultValue="name">
            <MenuGroupLabel>Sort by</MenuGroupLabel>
            <MenuRadioItem value="name">
              <Text>Name</Text>
            </MenuRadioItem>
            <MenuRadioItem value="date">
              <Text>Date</Text>
            </MenuRadioItem>
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
    </OverlayHost>
  )
}

test("a checkbox item toggles its checked state and leaves the menu open", async () => {
  await render(<View_ />)
  const grid = () =>
    screen.getByRole(itemRole("checkbox"), {
      name: "Show grid",
      includeHiddenElements: true,
    })
  expect(grid().props.accessibilityState).toMatchObject({ checked: false })
  expect(
    screen.queryByTestId("grid-check", { includeHiddenElements: true })
  ).toBeNull()
  await fireEvent.press(grid())
  expect(grid().props.accessibilityState).toMatchObject({ checked: true })
  expect(
    screen.getByTestId("grid-check", { includeHiddenElements: true })
  ).toBeTruthy()
  expect(expanded()).toBe(true)
})

test("a radio item checks its value in its group", async () => {
  await render(<View_ />)
  const radio = (name: string) =>
    screen.getByRole(itemRole("radio"), { name, includeHiddenElements: true })
  expect(radio("Name").props.accessibilityState).toMatchObject({
    checked: true,
  })
  await fireEvent.press(radio("Date"))
  expect(radio("Date").props.accessibilityState).toMatchObject({
    checked: true,
  })
  expect(radio("Name").props.accessibilityState).toMatchObject({
    checked: false,
  })
})

function Share(props: MenuProps) {
  return (
    <OverlayHost>
      <Menu {...props}>
        <MenuTrigger testID="trigger">
          <Text>File</Text>
        </MenuTrigger>
        <MenuContent testID="content">
          <MenuItem value="open">
            <Text>Open</Text>
          </MenuItem>
          <MenuSub>
            <MenuSubTrigger testID="sub-trigger">
              <Text>Share</Text>
            </MenuSubTrigger>
            <MenuSubContent testID="sub-content">
              <MenuItem value="mail">
                <Text>Mail</Text>
              </MenuItem>
            </MenuSubContent>
          </MenuSub>
        </MenuContent>
      </Menu>
    </OverlayHost>
  )
}

test("a submenu opens beside its trigger item, and its item closes the whole menu", async () => {
  boxes.set("sub-trigger", [0, 140, 200, 40])
  const onAction = jest.fn()
  await render(<Share onAction={onAction} />)
  await fireEvent.press(screen.getByTestId("trigger"))
  const sub = screen.getByTestId("sub-trigger")
  expect(sub.props.accessibilityRole).toBe(itemRole("menuitem"))
  expect(sub.props.accessibilityState).toMatchObject({ expanded: false })
  await fireEvent.press(sub)
  expect(
    screen.getByTestId("sub-trigger").props.accessibilityState
  ).toMatchObject({
    expanded: true,
  })
  expect(screen.getByTestId("sub-content").props.style).toEqual(
    expect.objectContaining({ left: 200, top: 140 })
  )
  await fireEvent.press(item("Mail"))
  expect(onAction).toHaveBeenCalledWith("mail", expect.anything())
  expect(expanded()).toBe(false)
  expect(screen.queryByTestId("sub-content")).toBeNull()
})

test("a second press on a submenu's trigger closes the submenu, as TalkBack's collapse does", async () => {
  await render(<Share />)
  await fireEvent.press(screen.getByTestId("trigger"))
  await fireEvent.press(screen.getByTestId("sub-trigger"))
  expect(screen.getByTestId("sub-content")).toBeTruthy()
  const sub = screen.getByTestId("sub-trigger")
  await (os === "android"
    ? act(() =>
        sub.props.onAccessibilityAction({
          nativeEvent: { actionName: "collapse" },
        })
      )
    : fireEvent.press(sub))
  expect(screen.queryByTestId("sub-content")).toBeNull()
  expect(expanded()).toBe(true)
})

test("keyboard focus on a submenu's trigger moves the highlight to it", async () => {
  const highlighted: boolean[] = []
  await render(
    <OverlayHost>
      <Menu defaultOpen>
        <MenuTrigger>
          <Text>File</Text>
        </MenuTrigger>
        <MenuContent>
          <MenuItem
            value="open"
            testID="open"
            style={(state) => {
              highlighted.push(state.highlighted)
              return {}
            }}
          >
            <Text>Open</Text>
          </MenuItem>
          <MenuSub>
            <MenuSubTrigger testID="sub-trigger">
              <Text>Share</Text>
            </MenuSubTrigger>
            <MenuSubContent>
              <MenuItem value="mail">
                <Text>Mail</Text>
              </MenuItem>
            </MenuSubContent>
          </MenuSub>
        </MenuContent>
      </Menu>
    </OverlayHost>
  )
  await fireEvent(screen.getByTestId("open"), "focus")
  expect(highlighted.at(-1)).toBe(true)
  await fireEvent(screen.getByTestId("sub-trigger"), "focus")
  expect(highlighted.at(-1)).toBe(false)
})

test("only Android's context area offers a long press action", async () => {
  await render(
    <OverlayHost>
      <Menu>
        <MenuContextTrigger testID="area">
          <Text>Photo</Text>
        </MenuContextTrigger>
        <MenuContent>
          <MenuItem value="delete">
            <Text>Delete</Text>
          </MenuItem>
        </MenuContent>
      </Menu>
    </OverlayHost>
  )
  expect(screen.getByTestId("area").props.accessibilityActions).toEqual(
    os === "android" ? [{ name: "longpress" }] : undefined
  )
})

test("a long press on a context area opens the menu at the touch", async () => {
  const onOpenChange = jest.fn()
  await render(
    <OverlayHost>
      <Menu onOpenChange={onOpenChange}>
        <MenuContextTrigger testID="area">
          <Text>Photo</Text>
        </MenuContextTrigger>
        <MenuContent testID="content">
          <MenuItem value="delete">
            <Text>Delete</Text>
          </MenuItem>
        </MenuContent>
      </Menu>
    </OverlayHost>
  )
  expect(screen.queryByTestId("content")).toBeNull()
  await fireEvent(screen.getByTestId("area"), "longPress", {
    nativeEvent: { pageX: 50, pageY: 300 },
  })
  expect(screen.getByTestId("content").props.style).toEqual(
    expect.objectContaining({ left: 50, top: 304 })
  )
  expect(onOpenChange).toHaveBeenCalledWith(
    true,
    expect.objectContaining({ reason: "trigger-press" })
  )
})

test("a non-modal menu renders in the app's OverlayHost, and a press outside closes it", async () => {
  await render(<Edit modal={false} defaultOpen />)
  expect(JSON.stringify(screen.toJSON())).not.toContain('"type":"Modal"')
  expect(item("Cut")).toBeTruthy()
  await act(() => layerInput()?.press([]))
  expect(expanded()).toBe(false)
})

test("a context area hands its payload to the content, and a disabled one opens nothing", async () => {
  const Photos = ({ disabled }: { disabled?: boolean }) => (
    <OverlayHost>
      <Menu>
        <MenuContextTrigger testID="area" payload="beach" disabled={disabled}>
          <Text>Photo</Text>
        </MenuContextTrigger>
        <MenuContent testID="content">
          {(state) => (
            <MenuItem value="delete">
              <Text>Delete {String(state.payload)}</Text>
            </MenuItem>
          )}
        </MenuContent>
      </Menu>
    </OverlayHost>
  )
  const press = { nativeEvent: { pageX: 50, pageY: 300 } }
  await render(<Photos disabled />)
  await fireEvent(screen.getByTestId("area"), "longPress", press)
  expect(screen.queryByTestId("content")).toBeNull()
  await cleanup()
  await render(<Photos />)
  await fireEvent(screen.getByTestId("area"), "longPress", press)
  expect(item("Delete beach")).toBeTruthy()
})

test("a controller opens it", async () => {
  const controller = createMenuController()
  await render(
    <OverlayHost>
      <Menu controller={controller}>
        <MenuTrigger testID="trigger">
          <Text>Edit</Text>
        </MenuTrigger>
        <MenuContent>
          <MenuGroup>
            <MenuGroupLabel>Clipboard</MenuGroupLabel>
            <MenuItem value="cut">
              <Text>Cut</Text>
            </MenuItem>
          </MenuGroup>
        </MenuContent>
      </Menu>
    </OverlayHost>
  )
  await act(() => controller.setOpen(true))
  expect(item("Cut")).toBeTruthy()
  await act(() => controller.setOpen(false))
  expect(await focusing(() => act(() => controller.focus()))).toEqual([
    "trigger:",
  ])
})

test("data items render their parts", async () => {
  await render(
    <OverlayHost>
      <Menu
        defaultOpen
        items={[
          "Cut",
          { type: "separator" },
          { type: "checkbox", value: "wrap", label: "Wrap lines" },
          { type: "submenu", label: "More", items: ["Find"] },
        ]}
      >
        <MenuTrigger testID="trigger">
          <Text>Edit</Text>
        </MenuTrigger>
      </Menu>
    </OverlayHost>
  )
  expect(item("Cut")).toBeTruthy()
  expect(item("More")).toBeTruthy()
  expect(
    screen.getByRole(itemRole("checkbox"), {
      name: "Wrap lines",
      includeHiddenElements: true,
    })
  ).toBeTruthy()
})

test("passes the menu pattern", async () => {
  await render(<Edit />)
  await expect(
    checkPattern(screen.container, "menu", { os, act })
  ).resolves.toBeUndefined()
})

test("passes the menu pattern with a submenu", async () => {
  await render(<Share />)
  await expect(
    checkPattern(screen.container, "menu", { os, act })
  ).resolves.toBeUndefined()
})

test("passes the menu pattern with checkbox and radio items", async () => {
  await render(<View_ />)
  await expect(
    checkPattern(screen.container, "menu", { os, act })
  ).resolves.toBeUndefined()
})

test("the menu pattern fails on a checkbox item that stays unchecked", async () => {
  await render(
    <OverlayHost>
      <Menu>
        <MenuTrigger>
          <Text>View</Text>
        </MenuTrigger>
        <MenuContent>
          <MenuCheckboxItem value="grid" checked={false}>
            <Text>Show grid</Text>
          </MenuCheckboxItem>
        </MenuContent>
      </Menu>
    </OverlayHost>
  )
  await expect(
    checkPattern(screen.container, "menu", { os, act })
  ).rejects.toThrow(
    os === "ios"
      ? "a menu checkbox or radio checks itself"
      : "a menu checkbox toggles"
  )
})

test("passes the menu pattern without a Modal", async () => {
  await render(<Edit modal={false} />)
  await expect(
    checkPattern(screen.container, "menu", { os, act })
  ).resolves.toBeUndefined()
})
