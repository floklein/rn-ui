import { nativeHost, setNativeHost } from "@ui-sdk/core/native"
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
  DeviceEventEmitter,
  type HostInstance,
  Platform,
  Text,
  View,
} from "react-native"
import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxChipsOverflow,
  ComboboxContent,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  type ComboboxProps,
  ComboboxTrigger,
  ComboboxValue,
  createComboboxController,
} from "../src/combobox"
import { combobox } from "@ui-sdk/core/combobox"
import { OverlayHost } from "../src/overlays"
import { checkCreation, checkDirection, checkPattern } from "../src/testing"
import { layOutIn } from "./fixtures/direction"

const os = Platform.OS as "ios" | "android"

// Taken before the first test's mocks are cleared.
const screenReader = jest
  .mocked(AccessibilityInfo.addEventListener)
  .mock.calls.find(([event]) => event === "screenReaderChanged")![1] as (
  on: boolean
) => void

type Rect = [x: number, y: number, width: number, height: number]

const boxes = new Map<string | undefined, Rect>()
let measureInWindow: jest.Mock | undefined
beforeEach(async () => {
  boxes.clear()
  boxes.set(undefined, [0, 0, 400, 800])
  boxes.set("input", [20, 100, 200, 40])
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
afterEach(() => {
  measureInWindow?.mockReset()
  jest.clearAllMocks()
})

function Fruit(props: ComboboxProps) {
  return (
    <OverlayHost>
      <Combobox {...props}>
        <ComboboxLabel>Fruit</ComboboxLabel>
        <ComboboxInput testID="input" />
        <ComboboxTrigger testID="trigger" aria-label="Show fruit" />
        <ComboboxContent testID="content">
          <ComboboxItem value="Apple">
            <Text>Apple</Text>
          </ComboboxItem>
          <ComboboxItem value="Banana" disabled>
            <Text>Banana</Text>
          </ComboboxItem>
          <ComboboxItem value="Cherry">
            <Text>Cherry</Text>
          </ComboboxItem>
          <ComboboxEmpty testID="empty">
            <Text>No fruit</Text>
          </ComboboxEmpty>
        </ComboboxContent>
      </Combobox>
    </OverlayHost>
  )
}

const option = (name: string) =>
  screen.getByRole("button", { name, includeHiddenElements: true })
const input = () => screen.getByTestId("input")

test("the input is a combobox named by the label, collapsed", async () => {
  await render(<Fruit />)
  expect(input().props.accessibilityRole).toBe("combobox")
  expect(input().props.accessibilityLabel).toBe("Fruit")
  expect(input().props.accessibilityState).toMatchObject({ expanded: false })
})

test("typing filters the list and opens it", async () => {
  const onQueryChange = jest.fn()
  await render(<Fruit onQueryChange={onQueryChange} />)
  await fireEvent.changeText(input(), "ch")
  expect(onQueryChange).toHaveBeenCalledWith(
    "ch",
    expect.objectContaining({ reason: "input-change", source: "keyboard" })
  )
  expect(input().props.value).toBe("ch")
  expect(input().props.accessibilityState).toMatchObject({ expanded: true })
  expect(option("Cherry")).toBeTruthy()
  expect(screen.queryByRole("button", { name: "Apple" })).toBeNull()
})

test("pressing the input opens the list, as a click does on the web", async () => {
  const onOpenChange = jest.fn()
  await render(<Fruit onOpenChange={onOpenChange} />)
  await fireEvent.press(input())
  expect(onOpenChange).toHaveBeenCalledWith(
    true,
    expect.objectContaining({ reason: "trigger-press" })
  )
})

test("nothing matching shows the empty part", async () => {
  await render(<Fruit />)
  await fireEvent.changeText(input(), "kiwi")
  expect(screen.getByTestId("empty")).toHaveTextContent("No fruit")
})

test("pressing an item chooses it, shows its label and closes the list", async () => {
  const onValueChange = jest.fn()
  await render(<Fruit onValueChange={onValueChange} />)
  await fireEvent.press(screen.getByTestId("trigger"))
  await fireEvent.press(option("Cherry"))
  expect(onValueChange).toHaveBeenCalledWith(
    "Cherry",
    expect.objectContaining({ reason: "item-press" })
  )
  expect(input().props.value).toBe("Cherry")
  expect(input().props.accessibilityState).toMatchObject({ expanded: false })
})

test("the return key chooses the highlighted item; selected stays the committed value", async () => {
  const onValueChange = jest.fn()
  await render(<Fruit autoHighlight onValueChange={onValueChange} />)
  await fireEvent.changeText(input(), "ap")
  expect(option("Apple").props.accessibilityState).toMatchObject({
    selected: false,
  })
  await fireEvent(input(), "submitEditing")
  expect(onValueChange).toHaveBeenCalledWith("Apple", expect.anything())
  expect(input().props.value).toBe("Apple")
  await fireEvent.press(screen.getByTestId("trigger"))
  expect(option("Apple").props.accessibilityState).toMatchObject({
    selected: true,
  })
})

test("the return key keeps the keyboard up", async () => {
  await render(<Fruit />)
  expect(input().props.submitBehavior).toBe("submit")
})

test("typing announces the highlighted item", async () => {
  const host = nativeHost()!
  const announce = jest.fn()
  setNativeHost({ ...host, announce })
  try {
    await render(<Fruit autoHighlight />)
    await fireEvent.changeText(input(), "c")
    announce.mockClear()
    await fireEvent.changeText(input(), "ch")
    await fireEvent.changeText(input(), "a")
    expect(announce).toHaveBeenCalledWith("Apple", "polite")
  } finally {
    setNativeHost(host)
  }
})

test("closing with text nobody chose puts the value's label back", async () => {
  await render(<Fruit defaultValue="Apple" />)
  expect(input().props.value).toBe("Apple")
  await fireEvent.changeText(input(), "zz")
  await fireEvent.press(screen.getByTestId("trigger"))
  expect(input().props.value).toBe("Apple")
})

test("the create option creates from the text with the return key", async () => {
  const onCreate = jest.fn()
  await render(
    <OverlayHost>
      <Combobox items={["Apple"]}>
        <ComboboxInput testID="input" aria-label="Fruit" />
        <ComboboxContent>
          <ComboboxCreate onCreate={onCreate} />
        </ComboboxContent>
      </Combobox>
    </OverlayHost>
  )
  await fireEvent.changeText(input(), "Kiwi")
  expect(option("Create “Kiwi”")).toBeTruthy()
  await fireEvent(input(), "submitEditing")
  expect(onCreate).toHaveBeenCalledWith("Kiwi")
})

test("with multiple, chips show the values and their remove buttons remove them", async () => {
  const onValueChange = jest.fn()
  await render(
    <OverlayHost>
      <Combobox
        multiple
        items={["Apple", "Banana", "Cherry"]}
        defaultValue={["Apple", "Cherry"]}
        onValueChange={onValueChange}
      >
        <ComboboxChips>
          <ComboboxValue>
            {(state) =>
              (state.value as string[]).map((value) => (
                <ComboboxChip key={value} value={value} testID={value}>
                  <Text>{value}</Text>
                  <ComboboxChipRemove aria-label={`Remove ${value}`} />
                </ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxInput testID="input" aria-label="Fruit" />
        </ComboboxChips>
      </Combobox>
    </OverlayHost>
  )
  expect(screen.getByTestId("Apple").props.accessibilityLabel).toBe("Apple")
  // TalkBack reads the chip once, with its text, and its remove button apart.
  expect(screen.getByTestId("Apple").props.screenReaderFocusable).toBe(
    os === "android" || undefined
  )
  await fireEvent.press(screen.getByLabelText("Remove Apple"))
  expect(onValueChange).toHaveBeenCalledWith(
    ["Cherry"],
    expect.objectContaining({ reason: "remove-press" })
  )
  expect(screen.queryByTestId("Apple")).toBeNull()
})

function Chips(props: { onValueChange?: (value: string[]) => void }) {
  return (
    <OverlayHost>
      <Combobox
        multiple
        items={["Apple", "Banana", "Cherry"]}
        defaultValue={["Apple", "Cherry"]}
        onValueChange={props.onValueChange}
      >
        <ComboboxChips>
          <ComboboxValue>
            {(state) =>
              (state.value as string[]).map((value) => (
                <ComboboxChip key={value} value={value} testID={value}>
                  <Text>{value}</Text>
                  <ComboboxChipRemove aria-label={`Remove ${value}`} />
                </ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxInput testID="input" aria-label="Fruit" />
        </ComboboxChips>
      </Combobox>
    </OverlayHost>
  )
}

test("removing a chip sends focus back to the input", async () => {
  const host = nativeHost()!
  const focus = jest.fn()
  setNativeHost({ ...host, focus })
  try {
    await render(<Chips />)
    await fireEvent.press(screen.getByLabelText("Remove Apple"))
    expect(focus).toHaveBeenCalledWith(
      expect.objectContaining({ slot: "input" })
    )
  } finally {
    setNativeHost(host)
  }
})

test("a screen reader in the list goes back to the input when Back closes it", async () => {
  if (Platform.OS !== "android") {
    return
  }
  const host = nativeHost()!
  const focus = jest.fn(host.focus)
  setNativeHost({ ...host, focus })
  try {
    await render(<Fruit />)
    await act(() => screenReader(true))
    await fireEvent.press(screen.getByTestId("trigger"))
    expect(focus).toHaveBeenLastCalledWith(
      expect.objectContaining({ slot: "item" })
    )
    await act(() => {
      DeviceEventEmitter.emit("hardwareBackPress")
    })
    expect(screen.queryByTestId("content")).toBeNull()
    expect(focus).toHaveBeenLastCalledWith(
      expect.objectContaining({ slot: "input" })
    )
  } finally {
    await act(() => screenReader(false))
    setNativeHost(host)
  }
})

test("a screen reader's press on the trigger focuses the item once the list is placed and shown", async () => {
  const sent = jest.mocked(AccessibilityInfo.sendAccessibilityEvent)
  jest.useFakeTimers({ doNotFake: ["queueMicrotask"] })
  try {
    await render(<Fruit />)
    await act(() => screenReader(true))
    await fireEvent.press(screen.getByTestId("trigger"))
    expect(screen.getByTestId("content")).toHaveStyle({ top: 144 })
    expect(sent).not.toHaveBeenCalled()
    await act(() => jest.advanceTimersByTime(16))
    expect(sent).toHaveBeenCalledTimes(1)
    expect(sent.mock.lastCall![1]).toBe("focus")
  } finally {
    await act(() => screenReader(false))
    jest.useRealTimers()
  }
})

test("Backspace in the empty input removes the last chip", async () => {
  const onValueChange = jest.fn()
  await render(<Chips onValueChange={onValueChange} />)
  await fireEvent(input(), "keyPress", { nativeEvent: { key: "Backspace" } })
  expect(onValueChange).toHaveBeenCalledWith(["Apple"], expect.anything())
})

test("the Backspace that empties the input removes no chip", async () => {
  const onValueChange = jest.fn()
  await render(<Chips onValueChange={onValueChange} />)
  await fireEvent.changeText(input(), "b")
  const backspace = () =>
    fireEvent(input(), "keyPress", { nativeEvent: { key: "Backspace" } })
  // iOS reports the key before the text changes, Android after.
  if (os === "ios") {
    await backspace()
    await fireEvent.changeText(input(), "")
  } else {
    await fireEvent.changeText(input(), "")
    await backspace()
  }
  expect(onValueChange).not.toHaveBeenCalled()
})

test("the chips' border isn't room for chips", async () => {
  const values = ["Apple", "Banana"]
  await render(
    <OverlayHost>
      <Combobox multiple items={values} defaultValue={values}>
        <ComboboxChips testID="chips" style={{ borderWidth: 10 }}>
          {values.map((value) => (
            <ComboboxChip key={value} value={value} testID={value} />
          ))}
          <ComboboxChipsOverflow testID="more" />
          <ComboboxInput aria-label="Fruit" />
        </ComboboxChips>
      </Combobox>
    </OverlayHost>
  )
  const layout = (id: string, width: number) =>
    fireEvent(
      screen.getByTestId(id, { includeHiddenElements: true }),
      "layout",
      {
        nativeEvent: { layout: { x: 0, y: 0, width, height: 30 } },
      }
    )
  await layout("Apple", 45)
  await layout("Banana", 45)
  await layout("more", 10)
  await layout("chips", 100)
  expect(screen.getByTestId("more")).toHaveTextContent("+1 more")
})

test("chips that don't fit collapse into the overflow", async () => {
  const values = ["Apple", "Banana", "Cherry"]
  await render(
    <OverlayHost>
      <Combobox multiple items={values} defaultValue={values}>
        <ComboboxChips testID="chips">
          {values.map((value) => (
            <ComboboxChip key={value} value={value} testID={value} />
          ))}
          <ComboboxChipsOverflow testID="more" />
          <ComboboxInput aria-label="Fruit" />
        </ComboboxChips>
      </Combobox>
    </OverlayHost>
  )
  const layout = (id: string, width: number) =>
    fireEvent(
      screen.getByTestId(id, { includeHiddenElements: true }),
      "layout",
      {
        nativeEvent: { layout: { x: 0, y: 0, width, height: 30 } },
      }
    )
  await layout("Apple", 60)
  await layout("Banana", 60)
  await layout("Cherry", 60)
  await layout("more", 30)
  await layout("chips", 160)
  expect(screen.getByTestId("more")).toHaveTextContent("+1 more")
  expect(
    screen.getByTestId("Cherry", { includeHiddenElements: true }).props.style
  ).toMatchObject({ display: "none" })
})

test("data items render their options", async () => {
  await render(
    <OverlayHost>
      <Combobox items={["France", "Germany"]} defaultOpen>
        <ComboboxInput aria-label="Country" />
      </Combobox>
    </OverlayHost>
  )
  expect(option("France")).toBeTruthy()
  expect(option("Germany")).toBeTruthy()
})

test("a disabled combobox can't be edited", async () => {
  await render(<Fruit disabled />)
  expect(input().props.editable).toBe(false)
  expect(input().props.accessibilityState).toMatchObject({ disabled: true })
})

test("a controller sets the value, which shows its label", async () => {
  const controller = createComboboxController()
  await render(<Fruit controller={controller} />)
  await act(() => controller.setValue("Cherry"))
  expect(input().props.value).toBe("Cherry")
  await act(() => controller.setOpen(true))
  expect(input().props.accessibilityState).toMatchObject({ expanded: true })
})

test("a value set before the list opened shows its item's label", async () => {
  await render(
    <OverlayHost>
      <Combobox defaultValue="fr">
        <ComboboxInput testID="input" aria-label="Country" />
        <ComboboxContent>
          <ComboboxItem value="fr">
            <Text>France</Text>
          </ComboboxItem>
        </ComboboxContent>
      </Combobox>
    </OverlayHost>
  )
  expect(input().props.value).toBe("France")
})

test("the list is placed below the input, lined up with its start", async () => {
  const states: Record<string, unknown>[] = []
  await render(
    <OverlayHost>
      <Combobox defaultOpen>
        <ComboboxInput testID="input" aria-label="Fruit" />
        <ComboboxContent
          testID="content"
          style={(state) => {
            states.push(state)
            return {}
          }}
        >
          <ComboboxItem value="Apple">
            <Text>Apple</Text>
          </ComboboxItem>
        </ComboboxContent>
      </Combobox>
    </OverlayHost>
  )
  expect(states.at(-1)).toMatchObject({
    side: "bottom",
    align: "start",
    anchorWidth: 200,
    anchorHeight: 40,
  })
})

test("passes the combobox pattern", async () => {
  await render(<Fruit />)
  await expect(
    checkPattern(screen.container, "combobox", { os, act })
  ).resolves.toBeUndefined()
})

test("TalkBack's expand and collapse open and close the list", async () => {
  await render(<Fruit />)
  const perform = (actionName: string) =>
    fireEvent(input(), "accessibilityAction", { nativeEvent: { actionName } })
  await perform("expand")
  expect(input().props.accessibilityState).toMatchObject({ expanded: true })
  await perform("collapse")
  expect(input().props.accessibilityState).toMatchObject({ expanded: false })
})

test("passes the direction check", async () => {
  await expect(
    checkDirection(
      async (direction) => {
        layOutIn(direction)
        await cleanup()
        await render(<Fruit defaultOpen />)
        return screen.container
      },
      { os, act }
    )
  ).resolves.toBeUndefined()
})

test("is created and destroyed with no host api", () => {
  expect(() =>
    checkCreation(
      combobox,
      { items: ["Apple"], defaultOpen: true },
      { "group-label": { group: "fruit" } }
    )
  ).not.toThrow()
})
