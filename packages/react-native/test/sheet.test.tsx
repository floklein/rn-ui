import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { createRef } from "react"
import {
  AccessibilityInfo,
  Animated,
  DeviceEventEmitter,
  Dimensions,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  View,
  type HostInstance,
  type TextInputInstance,
} from "react-native"
import "../src/sheet"
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "../src/dialog"
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
} from "../src/autocomplete"
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxTrigger,
} from "../src/combobox"
import {
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
} from "../src/date-picker"
import { Drawer, DrawerContent, DrawerTitle } from "../src/drawer"
import {
  Menu,
  MenuContent,
  MenuContextTrigger,
  MenuItem,
  MenuTrigger,
} from "../src/menu"
import { OverlayHost } from "../src/overlays"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "../src/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../src/select"

// Taken before the first test's mocks are cleared.
const screenReader = jest
  .mocked(AccessibilityInfo.addEventListener)
  .mock.calls.find(([event]) => event === "screenReaderChanged")![1] as (
  on: boolean
) => void

// Gesture Handler's state calls go to its native module, which Jest lacks.
Object.assign(globalThis, { _setGestureStateAsync: () => {} })

// Jest's views don't lay out: every view is the content, the screen's lower half.
beforeAll(() => {
  Object.assign(View.prototype, {
    getBoundingClientRect: () => ({
      left: 0,
      top: 400,
      right: 400,
      bottom: 800,
      width: 400,
      height: 400,
    }),
  })
})

let measureInWindow: jest.Mock | undefined
beforeEach(async () => {
  const ref = createRef<HostInstance>()
  await render(<View ref={ref} />)
  measureInWindow = ref.current!.measureInWindow as unknown as jest.Mock
  measureInWindow.mockImplementation((onSuccess) => onSuccess(0, 0, 400, 800))
})
afterEach(() => measureInWindow?.mockReset())

const content = () =>
  screen.queryByTestId("content", { includeHiddenElements: true })

function inModal(node: { type: unknown; parent: unknown } | null): boolean {
  return !!node && (node.type === "Modal" || inModal(node.parent as never))
}

// The sheet's frame fills the screen, 800 tall; the content is 400 tall.
async function layOut(height = 400) {
  const sheet = content()!.parent!
  await fireEvent(sheet.parent!, "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 800 } },
  })
  await fireEvent(sheet, "layout", {
    nativeEvent: { layout: { x: 0, y: 800 - height, width: 400, height } },
  })
}

type Node = { props: any; parent: Node | null; children: unknown[] }

function within(node: Node | null, testID: string): boolean {
  return !!node && (node.props.testID === testID || within(node.parent, testID))
}

// The view right under the content that holds the node.
function headerOf(node: Node) {
  let at = node
  while (at.parent && at.parent.props.testID !== "content") {
    at = at.parent
  }
  return at.parent ? at : null
}

const sheetView = () => content()!.parent!

const inputLaidOut = () =>
  fireEvent(screen.getByTestId("input"), "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 44 } },
  })

const nextFrame = () =>
  act(() => new Promise((done) => requestAnimationFrame(() => done(0))))

async function layOutInput() {
  await inputLaidOut()
  await nextFrame()
}
const detector = () => sheetView().parent!.parent!
const translateY = () =>
  Object.assign(
    {},
    ...(StyleSheet.flatten(sheetView().props.style as never) as any).transform
  ).translateY

const settled = () => act(() => new Promise((done) => setTimeout(done, 700)))
const advance = (ms: number) => act(async () => jest.advanceTimersByTime(ms))

function touch(eventType: number, y: number) {
  return act(() =>
    detector().props.onGestureHandlerTouchEvent({
      handlerTag: detector().props.handlerTags[0],
      state: 2,
      eventType,
      numberOfTouches: 1,
      allTouches: [{ id: 0, x: 200, y, absoluteX: 200, absoluteY: y }],
      changedTouches: [{ id: 0, x: 200, y, absoluteX: 200, absoluteY: y }],
      pointerType: 0,
    })
  )
}

function release() {
  return act(() =>
    detector().props.onGestureHandlerStateChange({
      handlerTag: detector().props.handlerTags[0],
      state: 5,
      oldState: 4,
      handlerData: { velocityX: 0, velocityY: 2000, numberOfPointers: 1 },
    })
  )
}

function Edit(props: React.ComponentProps<typeof Dialog>) {
  return (
    <Dialog {...props}>
      <DialogTrigger>
        <Text>Edit profile</Text>
      </DialogTrigger>
      <DialogBackdrop testID="backdrop" />
      <DialogContent testID="content">
        <DialogTitle>Edit profile</DialogTitle>
      </DialogContent>
    </Dialog>
  )
}

describe("with the sheet entry", () => {
  test("presentation sheet presents a dialog as a sheet in a Modal, which slides up to rest", async () => {
    const timing = Animated.timing
    const inJavaScript = jest
      .spyOn(Animated, "timing")
      .mockImplementation((value, config) =>
        timing(value, { ...config, useNativeDriver: false })
      )
    await render(<Edit presentation="sheet" />)
    await fireEvent.press(screen.getByRole("button", { name: "Edit profile" }))
    await layOut()
    expect(inModal(content() as never)).toBe(true)
    expect(translateY()).toBeGreaterThan(0)
    await settled()
    await screen.rerender(<Edit presentation="sheet" />)
    expect(screen.getByRole("header", { name: "Edit profile" })).toBeTruthy()
    expect(Math.abs(translateY())).toBeLessThan(1)
    inJavaScript.mockRestore()
  })

  test("a swipe down past half its height dismisses it with the swipe reason", async () => {
    const onOpenChange = jest.fn()
    await render(<Edit presentation="sheet" onOpenChange={onOpenChange} />)
    await fireEvent.press(screen.getByRole("button", { name: "Edit profile" }))
    await layOut()
    await settled()
    await touch(1, 450)
    await touch(2, 500)
    await touch(2, 700)
    await release()
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "swipe" })
    )
    await settled()
    expect(content()).toBeNull()
  })

  test("presentation auto presents as a sheet on a phone-sized window, and as a dialog on a wider one", async () => {
    const window = Dimensions.get("window")
    const size = jest.spyOn(Dimensions, "get")
    size.mockReturnValue({ ...window, width: 390, height: 844 })
    await render(<Edit presentation="auto" />)
    await fireEvent.press(screen.getByRole("button", { name: "Edit profile" }))
    expect(detector().props.handlerTags).toBeDefined()
    await screen.unmount()
    size.mockReturnValue({ ...window, width: 1024, height: 768 })
    await render(<Edit presentation="auto" />)
    await fireEvent.press(screen.getByRole("button", { name: "Edit profile" }))
    expect(content()!.parent!.props.handlerTags).toBeUndefined()
    size.mockRestore()
  })

  test("presentation auto open from the start presents as a sheet on a phone", async () => {
    const window = Dimensions.get("window")
    const size = jest.spyOn(Dimensions, "get")
    size.mockReturnValue({ ...window, width: 390, height: 844 })
    await render(<Edit presentation="auto" defaultOpen />)
    expect(detector().props.handlerTags).toBeDefined()
    size.mockRestore()
  })

  test("a sheet taller than the screen is capped below the top inset, so its content can shrink and scroll", async () => {
    await render(
      <OverlayHost insets={{ top: 50 }}>
        <Edit presentation="sheet" defaultOpen />
      </OverlayHost>
    )
    await layOut(1600)
    expect(StyleSheet.flatten(sheetView().props.style).maxHeight).toBe(750)
  })

  test("a drawer, a sheet of its own, isn't presented in a second sheet", async () => {
    await render(
      <Drawer defaultOpen>
        <DrawerContent testID="content">
          <DrawerTitle>Notes</DrawerTitle>
        </DrawerContent>
      </Drawer>
    )
    type Node = { props: any; children: (Node | string)[] }
    const all = (node: Node): Node[] => [
      node,
      ...node.children.flatMap((child) =>
        typeof child === "string" ? [] : all(child)
      ),
    ]
    const detectors = all(screen.container as unknown as Node).filter(
      (node) => node.props.handlerTags
    )
    expect(detectors).toHaveLength(1)
  })

  test("a popover presented as a sheet is modal, unplaced, and its dim takes an outside press", async () => {
    const onOpenChange = jest.fn()
    await render(
      <OverlayHost>
        <Popover presentation="sheet" onOpenChange={onOpenChange}>
          <PopoverTrigger>
            <Text>Filters</Text>
          </PopoverTrigger>
          <PopoverContent testID="content">
            <PopoverTitle>Filters</PopoverTitle>
          </PopoverContent>
        </Popover>
      </OverlayHost>
    )
    await fireEvent.press(screen.getByRole("button", { name: "Filters" }))
    await layOut()
    expect(inModal(content() as never)).toBe(true)
    expect(StyleSheet.flatten(content()!.props.style)?.position).toBeUndefined()
    const dim = sheetView().parent!.parent!.parent!.children[0] as any
    await fireEvent.press(dim.children[0])
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "outside-press" })
    )
  })

  test("a sheet's dim is no stop for a screen reader or the keyboard", async () => {
    await render(
      <OverlayHost>
        <Popover presentation="sheet" defaultOpen>
          <PopoverTrigger>
            <Text>Filters</Text>
          </PopoverTrigger>
          <PopoverContent testID="content">
            <PopoverTitle>Filters</PopoverTitle>
          </PopoverContent>
        </Popover>
      </OverlayHost>
    )
    await layOut()
    const dim = sheetView().parent!.parent!.parent!.children[0] as any
    const { accessible, focusable } = dim.children[0].props
    expect({ accessible, focusable }).toEqual({
      accessible: false,
      focusable: false,
    })
  })

  test("a select presented as a sheet lists its options in the sheet, and choosing one closes it", async () => {
    const onValueChange = jest.fn()
    await render(
      <OverlayHost>
        <Select<string> presentation="sheet" onValueChange={onValueChange}>
          <SelectTrigger testID="trigger" aria-label="Fruit">
            <SelectValue />
          </SelectTrigger>
          <SelectContent testID="content">
            <SelectItem value="apple">
              <Text>Apple</Text>
            </SelectItem>
            <SelectItem value="cherry">
              <Text>Cherry</Text>
            </SelectItem>
          </SelectContent>
        </Select>
      </OverlayHost>
    )
    await fireEvent.press(screen.getByTestId("trigger"))
    await layOut(200)
    expect(inModal(content() as never)).toBe(true)
    expect(detector().props.handlerTags).toBeDefined()
    await fireEvent.press(
      screen.getByRole("button", {
        name: "Cherry",
        includeHiddenElements: true,
      })
    )
    expect(onValueChange).toHaveBeenLastCalledWith("cherry", expect.anything())
  })

  test("a date picker presented as a sheet shows its calendar in the sheet, unplaced", async () => {
    await render(
      <OverlayHost>
        <DatePicker locale="en-US" today="2026-10-01" presentation="sheet">
          <DatePickerInput aria-label="Due date" />
          <DatePickerTrigger testID="trigger" />
          <DatePickerContent testID="content" />
        </DatePicker>
      </OverlayHost>
    )
    await fireEvent.press(screen.getByTestId("trigger"))
    await layOut(300)
    expect(detector().props.handlerTags).toBeDefined()
    expect(StyleSheet.flatten(content()!.props.style)?.position).toBeUndefined()
  })

  test("a combobox presented as a sheet lists its options in the sheet, unplaced, and choosing one closes it", async () => {
    jest.useFakeTimers()
    try {
      const onValueChange = jest.fn()
      const onOpenChange = jest.fn()
      await render(
        <OverlayHost>
          <Combobox
            presentation="sheet"
            onValueChange={onValueChange}
            onOpenChange={onOpenChange}
          >
            <ComboboxInput aria-label="Fruit" />
            <ComboboxTrigger testID="trigger" aria-label="Show fruit" />
            <ComboboxContent testID="content">
              <ComboboxItem value="Apple">
                <Text>Apple</Text>
              </ComboboxItem>
              <ComboboxItem value="Cherry">
                <Text>Cherry</Text>
              </ComboboxItem>
            </ComboboxContent>
          </Combobox>
        </OverlayHost>
      )
      await fireEvent.press(screen.getByTestId("trigger"))
      await layOut(200)
      await advance(700)
      expect(detector().props.handlerTags).toBeDefined()
      expect(
        StyleSheet.flatten(content()!.props.style)?.position
      ).toBeUndefined()
      await fireEvent.press(
        screen.getByRole("button", {
          name: "Cherry",
          includeHiddenElements: true,
        })
      )
      expect(onValueChange).toHaveBeenLastCalledWith(
        "Cherry",
        expect.anything()
      )
      expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything())
      expect(content()).not.toBeNull()
      await advance(700)
      expect(content()).toBeNull()
    } finally {
      jest.useRealTimers()
    }
  })

  test("a closed combobox or autocomplete sheet leaves no layer over the screen to take a touch", async () => {
    type Rendered = { props: any; children: unknown } | string
    const takesTouches = (node: Rendered): boolean =>
      typeof node !== "string" &&
      ((StyleSheet.flatten(node.props.style)?.position === "absolute" &&
        !["box-none", "none"].includes(node.props.pointerEvents)) ||
        ((node.children ?? []) as Rendered[]).some(takesTouches))
    const covering = () => takesTouches(screen.toJSON() as Rendered)
    await render(
      <OverlayHost>
        <Combobox presentation="sheet">
          <ComboboxInput aria-label="Fruit" />
          <ComboboxTrigger testID="trigger" aria-label="Show fruit" />
          <ComboboxContent testID="content">
            <ComboboxItem value="Apple">
              <Text>Apple</Text>
            </ComboboxItem>
          </ComboboxContent>
        </Combobox>
        <Autocomplete presentation="sheet">
          <AutocompleteInput aria-label="Search" />
          <AutocompleteContent>
            <AutocompleteItem value="Apple">
              <Text>Apple</Text>
            </AutocompleteItem>
          </AutocompleteContent>
        </Autocomplete>
      </OverlayHost>
    )
    expect(covering()).toBe(false)
    await fireEvent.press(screen.getByTestId("trigger"))
    await layOut(200)
    expect(covering()).toBe(true)
    await fireEvent.press(
      screen.getByRole("button", { name: "Apple", includeHiddenElements: true })
    )
    await settled()
    expect(covering()).toBe(false)
  })

  test("a screen reader's press on a sheet's trigger focuses its item", async () => {
    const sent = jest.mocked(AccessibilityInfo.sendAccessibilityEvent)
    sent.mockClear()
    await render(
      <OverlayHost>
        <Combobox presentation="sheet">
          <ComboboxInput aria-label="Fruit" />
          <ComboboxTrigger testID="trigger" aria-label="Show fruit" />
          <ComboboxContent testID="content">
            <ComboboxItem value="Apple">
              <Text>Apple</Text>
            </ComboboxItem>
          </ComboboxContent>
        </Combobox>
      </OverlayHost>
    )
    await act(() => screenReader(true))
    try {
      await fireEvent.press(screen.getByTestId("trigger"))
      await layOut()
      await act(() => new Promise(requestAnimationFrame))
      expect(sent).toHaveBeenCalledWith(expect.anything(), "focus")
    } finally {
      await act(() => screenReader(false))
    }
  })

  test("a closed non-modal popup keeps its keepMounted content", async () => {
    await render(
      <OverlayHost>
        <Popover modal={false}>
          <PopoverTrigger testID="trigger">
            <Text>Details</Text>
          </PopoverTrigger>
          <PopoverContent testID="content" keepMounted>
            <PopoverTitle>Details</PopoverTitle>
          </PopoverContent>
        </Popover>
      </OverlayHost>
    )
    expect(content()).not.toBeNull()
    await fireEvent.press(screen.getByTestId("trigger"))
    await fireEvent.press(screen.getByTestId("trigger"))
    await settled()
    expect(content()).not.toBeNull()
  })

  test("a sheet that opens over a keyboard already shown rises above it", async () => {
    const metrics = jest
      .spyOn(Keyboard, "metrics")
      .mockReturnValue({ screenX: 0, screenY: 500, width: 400, height: 300 })
    const visible = jest.spyOn(Keyboard, "isVisible").mockReturnValue(true)
    await render(
      <OverlayHost>
        <Autocomplete presentation="sheet">
          <AutocompleteInput testID="input" aria-label="Fruit" />
          <AutocompleteContent testID="content">
            <AutocompleteItem value="Cherry">
              <Text>Cherry</Text>
            </AutocompleteItem>
          </AutocompleteContent>
        </Autocomplete>
      </OverlayHost>
    )
    await fireEvent.changeText(screen.getByTestId("input"), "ch")
    await layOut(200)
    const frame = sheetView().parent!
    expect(StyleSheet.flatten(frame.props.style).paddingBottom).toBe(300)
    metrics.mockRestore()
    visible.mockRestore()
  })

  test("a sheet that opens while the keyboard is still rising rises above it once it's shown", async () => {
    await render(
      <OverlayHost>
        <Autocomplete presentation="sheet">
          <AutocompleteInput testID="input" aria-label="Fruit" />
          <AutocompleteContent testID="content">
            <AutocompleteItem value="Cherry">
              <Text>Cherry</Text>
            </AutocompleteItem>
          </AutocompleteContent>
        </Autocomplete>
      </OverlayHost>
    )
    await fireEvent.changeText(screen.getByTestId("input"), "ch")
    await layOut(200)
    await act(() =>
      DeviceEventEmitter.emit("keyboardDidShow", {
        duration: 0,
        easing: "keyboard",
        endCoordinates: { screenX: 0, screenY: 500, width: 400, height: 300 },
      })
    )
    const frame = sheetView().parent!
    expect(StyleSheet.flatten(frame.props.style).paddingBottom).toBe(300)
    await act(() =>
      DeviceEventEmitter.emit("keyboardDidHide", {
        duration: 0,
        easing: "keyboard",
        endCoordinates: { screenX: 0, screenY: 800, width: 400, height: 0 },
      })
    )
  })

  test("on iOS, the keyboard's shown event after its frame change keeps the room it made", async () => {
    if (Platform.OS !== "ios") {
      return
    }
    await render(<Edit presentation="sheet" defaultOpen />)
    await layOut(200)
    const keyboard = { screenX: 0, screenY: 500, width: 400, height: 300 }
    await act(() =>
      DeviceEventEmitter.emit("keyboardWillChangeFrame", {
        duration: 250,
        easing: "keyboard",
        endCoordinates: keyboard,
      })
    )
    measureInWindow!.mockImplementation((onSuccess) =>
      onSuccess(0, 300, 400, 800)
    )
    await act(() =>
      DeviceEventEmitter.emit("keyboardDidShow", {
        duration: 0,
        easing: "keyboard",
        endCoordinates: keyboard,
      })
    )
    const frame = sheetView().parent!
    expect(StyleSheet.flatten(frame.props.style).paddingBottom).toBe(300)
    await act(() =>
      DeviceEventEmitter.emit("keyboardDidHide", {
        duration: 0,
        easing: "keyboard",
        endCoordinates: { screenX: 0, screenY: 800, width: 400, height: 0 },
      })
    )
  })

  test("a keyboard heard before the sheet first lays out lifts it once it does", async () => {
    await render(<Edit presentation="sheet" defaultOpen />)
    await act(() =>
      DeviceEventEmitter.emit(
        Platform.OS === "ios" ? "keyboardWillChangeFrame" : "keyboardDidShow",
        {
          duration: 250,
          easing: "keyboard",
          endCoordinates: { screenX: 0, screenY: 500, width: 400, height: 300 },
        }
      )
    )
    await layOut(200)
    const frame = sheetView().parent!
    expect(StyleSheet.flatten(frame.props.style).paddingBottom).toBe(300)
    await act(() =>
      DeviceEventEmitter.emit("keyboardDidHide", {
        duration: 0,
        easing: "keyboard",
        endCoordinates: { screenX: 0, screenY: 800, width: 400, height: 0 },
      })
    )
  })

  test("a keyboard that hides and shows again at once leaves the sheet above it, though the frame is still sliding", async () => {
    const keyboard = (screenY: number) => ({
      duration: 250,
      easing: "keyboard",
      endCoordinates: { screenX: 0, screenY, width: 400, height: 300 },
    })
    const [shown, hidden] =
      Platform.OS === "ios"
        ? ["keyboardWillChangeFrame", "keyboardWillChangeFrame"]
        : ["keyboardDidShow", "keyboardDidHide"]
    await render(<Edit presentation="sheet" defaultOpen />)
    await layOut(200)
    await act(() => DeviceEventEmitter.emit(shown, keyboard(500)))
    const frame = sheetView().parent!
    expect(StyleSheet.flatten(frame.props.style).paddingBottom).toBe(300)
    await act(() => DeviceEventEmitter.emit(hidden, keyboard(800)))
    expect(StyleSheet.flatten(frame.props.style).paddingBottom).toBe(0)
    measureInWindow!.mockImplementation((onSuccess) =>
      onSuccess(0, -300, 400, 800)
    )
    await act(() => DeviceEventEmitter.emit(shown, keyboard(500)))
    expect(StyleSheet.flatten(frame.props.style).paddingBottom).toBe(300)
    await act(() =>
      DeviceEventEmitter.emit("keyboardDidHide", {
        duration: 0,
        easing: "keyboard",
        endCoordinates: { screenX: 0, screenY: 800, width: 400, height: 0 },
      })
    )
  })

  test("an autocomplete presented as a sheet shows its suggestions in the sheet, unplaced, and slides out once one is chosen", async () => {
    jest.useFakeTimers()
    try {
      await render(
        <OverlayHost>
          <Autocomplete presentation="sheet">
            <AutocompleteInput testID="input" aria-label="Fruit" />
            <AutocompleteContent testID="content">
              <AutocompleteItem value="Apple">
                <Text>Apple</Text>
              </AutocompleteItem>
              <AutocompleteItem value="Cherry">
                <Text>Cherry</Text>
              </AutocompleteItem>
            </AutocompleteContent>
          </Autocomplete>
        </OverlayHost>
      )
      await fireEvent.changeText(screen.getByTestId("input"), "ch")
      await layOut(200)
      await advance(700)
      expect(detector().props.handlerTags).toBeDefined()
      expect(
        StyleSheet.flatten(content()!.props.style)?.position
      ).toBeUndefined()
      await fireEvent.press(
        screen.getByRole("button", {
          name: "Cherry",
          includeHiddenElements: true,
        })
      )
      expect(screen.getByTestId("input").props.value).toBe("Cherry")
      expect(content()).not.toBeNull()
      await advance(700)
      expect(content()).toBeNull()
    } finally {
      jest.useRealTimers()
    }
  })

  test("an autocomplete's field moves into the sheet's header with its text and focus, and back once the sheet closes", async () => {
    const field = createRef<TextInputInstance>()
    await render(
      <OverlayHost>
        <Autocomplete presentation="sheet">
          <AutocompleteInput ref={field} testID="input" aria-label="Fruit" />
          <AutocompleteContent testID="content">
            <AutocompleteItem value="Cherry">
              <Text>Cherry</Text>
            </AutocompleteItem>
          </AutocompleteContent>
        </Autocomplete>
      </OverlayHost>
    )
    expect(within(screen.getByTestId("input"), "content")).toBe(false)
    await fireEvent(screen.getByTestId("input"), "focus")
    const focus = field.current!.focus as jest.Mock
    focus.mockClear()
    await fireEvent.changeText(screen.getByTestId("input"), "ch")
    await layOut(200)
    expect(screen.getAllByTestId("input")).toHaveLength(1)
    expect(headerOf(screen.getByTestId("input"))).toBe(content()!.children[0])
    expect(screen.getByTestId("input").props.value).toBe("ch")
    await layOutInput()
    expect(focus).toHaveBeenCalledTimes(1)
    focus.mockClear()
    await fireEvent.press(
      screen.getByRole("button", {
        name: "Cherry",
        includeHiddenElements: true,
      })
    )
    expect(within(screen.getByTestId("input"), "content")).toBe(false)
    expect(screen.getByTestId("input").props.value).toBe("Cherry")
    await layOutInput()
    expect(focus).toHaveBeenCalledTimes(1)
  })

  test("on Android, a field moved into the sheet's header takes focus back a frame after its first layout, so its keyboard stays up", async () => {
    const field = createRef<TextInputInstance>()
    await render(
      <OverlayHost>
        <Autocomplete presentation="sheet">
          <AutocompleteInput ref={field} testID="input" aria-label="Fruit" />
          <AutocompleteContent testID="content">
            <AutocompleteItem value="Cherry">
              <Text>Cherry</Text>
            </AutocompleteItem>
          </AutocompleteContent>
        </Autocomplete>
      </OverlayHost>
    )
    await fireEvent(screen.getByTestId("input"), "focus")
    const focus = field.current!.focus as jest.Mock
    focus.mockClear()
    await fireEvent.changeText(screen.getByTestId("input"), "ch")
    await layOut(200)
    expect(focus).toHaveBeenCalledTimes(Platform.OS === "android" ? 0 : 1)
    await inputLaidOut()
    expect(focus).toHaveBeenCalledTimes(Platform.OS === "android" ? 0 : 1)
    await nextFrame()
    await layOutInput()
    expect(focus).toHaveBeenCalledTimes(1)
  })

  test("an autocomplete that opens on focus stays closed when its field takes focus back after the sheet", async () => {
    const field = createRef<TextInputInstance>()
    await render(
      <OverlayHost>
        <Autocomplete presentation="sheet" openOnFocus>
          <AutocompleteInput ref={field} testID="input" aria-label="Fruit" />
          <AutocompleteContent testID="content">
            <AutocompleteItem value="Cherry">
              <Text>Cherry</Text>
            </AutocompleteItem>
          </AutocompleteContent>
        </Autocomplete>
      </OverlayHost>
    )
    const focus = field.current!.focus as jest.Mock
    focus.mockImplementation(() =>
      screen.getByTestId("input").props.onFocus?.({ nativeEvent: {} })
    )
    try {
      await fireEvent(screen.getByTestId("input"), "focus")
      await layOut(200)
      expect(within(screen.getByTestId("input"), "content")).toBe(true)
      await fireEvent.press(
        screen.getByRole("button", {
          name: "Cherry",
          includeHiddenElements: true,
        })
      )
      expect(within(screen.getByTestId("input"), "content")).toBe(false)
    } finally {
      focus.mockReset()
    }
  })

  test("a combobox's input moves into the sheet's header without taking focus when the trigger opens it", async () => {
    const field = createRef<TextInputInstance>()
    await render(
      <OverlayHost>
        <Combobox presentation="sheet">
          <ComboboxInput ref={field} testID="input" aria-label="Fruit" />
          <ComboboxTrigger testID="trigger" aria-label="Show fruit" />
          <ComboboxContent testID="content">
            <ComboboxItem value="Apple">
              <Text>Apple</Text>
            </ComboboxItem>
          </ComboboxContent>
        </Combobox>
      </OverlayHost>
    )
    const focus = field.current!.focus as jest.Mock
    focus.mockClear()
    await fireEvent.press(screen.getByTestId("trigger"))
    await layOut(200)
    expect(screen.getAllByTestId("input")).toHaveLength(1)
    expect(headerOf(screen.getByTestId("input"))).toBe(content()!.children[0])
    expect(focus).not.toHaveBeenCalled()
  })

  test("a combobox presented as a popover keeps its input where it is", async () => {
    await render(
      <OverlayHost>
        <Combobox presentation="popover">
          <ComboboxInput testID="input" aria-label="Fruit" />
          <ComboboxTrigger testID="trigger" aria-label="Show fruit" />
          <ComboboxContent testID="content">
            <ComboboxItem value="Apple">
              <Text>Apple</Text>
            </ComboboxItem>
          </ComboboxContent>
        </Combobox>
      </OverlayHost>
    )
    await fireEvent.press(screen.getByTestId("trigger"))
    expect(content()).not.toBeNull()
    expect(within(screen.getByTestId("input"), "content")).toBe(false)
  })

  test("a menu presented as a sheet shows its items in the sheet, unplaced, and slides out once one runs", async () => {
    jest.useFakeTimers()
    try {
      const onAction = jest.fn()
      await render(
        <OverlayHost>
          <Menu presentation="sheet" onAction={onAction}>
            <MenuTrigger testID="trigger">
              <Text>Edit</Text>
            </MenuTrigger>
            <MenuContent testID="content">
              <MenuItem value="cut">
                <Text>Cut</Text>
              </MenuItem>
              <MenuItem value="paste">
                <Text>Paste</Text>
              </MenuItem>
            </MenuContent>
          </Menu>
        </OverlayHost>
      )
      await fireEvent.press(screen.getByTestId("trigger"))
      await layOut(200)
      await advance(700)
      expect(inModal(content() as never)).toBe(true)
      expect(detector().props.handlerTags).toBeDefined()
      expect(
        StyleSheet.flatten(content()!.props.style)?.position
      ).toBeUndefined()
      await fireEvent.press(
        screen.getByRole(Platform.OS === "ios" ? "button" : "menuitem", {
          name: "Paste",
          includeHiddenElements: true,
        })
      )
      expect(onAction).toHaveBeenCalledWith("paste", expect.anything())
      expect(content()).not.toBeNull()
      await advance(700)
      expect(content()).toBeNull()
    } finally {
      jest.useRealTimers()
    }
  })

  test("a context menu stays a popover, placed at the press", async () => {
    await render(
      <OverlayHost>
        <Menu presentation="sheet">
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
    await fireEvent(screen.getByTestId("area"), "longPress", {
      nativeEvent: { pageX: 40, pageY: 60 },
    })
    expect(content()).not.toBeNull()
    expect(StyleSheet.flatten(content()!.props.style)?.position).toBe(
      "absolute"
    )
  })
})
