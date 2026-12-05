import { nativeHost, setNativeHost } from "@ui-sdk/core/native"
import { triggerMenu } from "@ui-sdk/core/trigger-menu"
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react-native"
import { createRef } from "react"
import { type HostInstance, Platform, Text, View } from "react-native"
import { Field, FieldLabel } from "../src/field"
import { OverlayHost } from "../src/overlays"
import { checkCreation, checkDirection, checkPattern } from "../src/testing"
import {
  createTriggerMenuController,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuHint,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
  type TriggerMenuProps,
} from "../src/trigger-menu"
import { layOutIn } from "./fixtures/direction"

const os = Platform.OS as "ios" | "android"

type Rect = [x: number, y: number, width: number, height: number]

const boxes = new Map<string | undefined, Rect>()
let measureInWindow: jest.Mock | undefined
beforeEach(async () => {
  boxes.clear()
  boxes.set(undefined, [0, 0, 400, 800])
  boxes.set("input", [20, 600, 300, 80])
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

const people = [
  { value: "hollis", label: "Hollis Grant" },
  { value: "ines", label: "Inès Moreau" },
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

function Message({
  multiline,
  onChangeText,
  onSubmit,
  value,
  ...props
}: Partial<TriggerMenuProps> & {
  multiline?: boolean
  onChangeText?: (text: string) => void
  onSubmit?: (text: string) => void
  value?: string
}) {
  return (
    <OverlayHost>
      <TriggerMenu
        triggers={[
          { char: "@", items: people },
          { char: "/", boundary: "start", items: commands },
        ]}
        {...props}
      >
        <Field>
          <FieldLabel>Message</FieldLabel>
          <TriggerMenuInput
            testID="input"
            multiline={multiline}
            value={value}
            onChangeText={onChangeText}
            onSubmit={onSubmit}
          />
        </Field>
        <TriggerMenuHint testID="hint" />
        <TriggerMenuContent testID="content">
          <TriggerMenuEmpty testID="empty">
            <Text>No one found</Text>
          </TriggerMenuEmpty>
          <TriggerMenuList />
        </TriggerMenuContent>
      </TriggerMenu>
    </OverlayHost>
  )
}

const option = (name: string) =>
  screen.getByRole("button", { name, includeHiddenElements: true })
const input = () => screen.getByTestId("input")
const caret = (start: number, end = start) =>
  fireEvent(input(), "selectionChange", {
    nativeEvent: { selection: { start, end } },
  })

test("the field is a multiline text field named by its label", async () => {
  await render(<Message />)
  expect(input().props.multiline).toBe(true)
  expect(input().props.accessibilityRole).toBeUndefined()
  expect(input().props.accessibilityLabel).toBe("Message")
})

test("a single-line field is a collapsed combobox", async () => {
  await render(<Message multiline={false} />)
  expect(input().props.accessibilityRole).toBe("combobox")
  expect(input().props.accessibilityState).toMatchObject({ expanded: false })
  expect(input().props.submitBehavior).toBe("submit")
})

test("typing a trigger opens the suggestions, and typing after it filters them", async () => {
  await render(<Message multiline={false} />)
  await fireEvent.changeText(input(), "hi @")
  expect(input().props.value).toBe("hi @")
  expect(input().props.accessibilityState).toMatchObject({ expanded: true })
  expect(option("Hollis Grant")).toBeTruthy()
  await fireEvent.changeText(input(), "hi @in")
  expect(option("Inès Moreau")).toBeTruthy()
  expect(screen.queryByRole("button", { name: "Hollis Grant" })).toBeNull()
})

test("nothing matching shows the empty part", async () => {
  await render(<Message />)
  await fireEvent.changeText(input(), "@")
  await fireEvent.changeText(input(), "@zz")
  expect(screen.getByTestId("empty")).toHaveTextContent("No one found")
})

test("pressing a suggestion writes it in, with the caret after it", async () => {
  const onChangeText = jest.fn()
  await render(<Message onChangeText={onChangeText} />)
  await fireEvent.changeText(input(), "hi @")
  await fireEvent.press(option("Inès Moreau"))
  expect(input().props.value).toBe("hi @Inès Moreau ")
  expect(input().props.selection).toEqual({ start: 16, end: 16 })
  expect(onChangeText).toHaveBeenLastCalledWith("hi @Inès Moreau ")
  expect(screen.queryByTestId("content")).toBeNull()
  await caret(16)
  expect(input().props.selection).toBeUndefined()
})

test("the first tap after a suggestion moves the caret, though iOS never reports the one it was given", async () => {
  await render(<Message />)
  await fireEvent.changeText(input(), "hi @")
  await fireEvent.press(option("Inès Moreau"))
  await caret(1)
  expect(input().props.selection).toBeUndefined()
})

test("the return key chooses the highlighted suggestion, then sends the text", async () => {
  const onSubmit = jest.fn()
  await render(<Message multiline={false} onSubmit={onSubmit} />)
  await fireEvent.changeText(input(), "@ho")
  await fireEvent(input(), "submitEditing")
  expect(input().props.value).toBe("@Hollis Grant ")
  expect(onSubmit).not.toHaveBeenCalled()
  await fireEvent(input(), "submitEditing")
  expect(onSubmit).toHaveBeenCalledWith("@Hollis Grant ")
})

test("a new line typed in a multiline field chooses while the list is open", async () => {
  await render(<Message />)
  await fireEvent.changeText(input(), "@ho")
  await fireEvent.changeText(input(), "@ho\n")
  expect(input().props.value).toBe("@Hollis Grant ")
  await fireEvent.changeText(input(), "@Hollis Grant \n")
  expect(input().props.value).toBe("@Hollis Grant \n")
})

test("an item's arguments are asked for, with the hint where it renders", async () => {
  const onSelect = jest.fn()
  await render(<Message onSelect={onSelect} />)
  await fireEvent.changeText(input(), "/")
  await fireEvent.press(option("status"))
  expect(input().props.value).toBe("/status ")
  expect(
    screen.getByTestId("hint", { includeHiddenElements: true })
  ).toHaveTextContent("<status>")
  await fireEvent.press(option("busy"))
  expect(input().props.value).toBe("/status busy ")
  expect(onSelect).toHaveBeenCalledWith(
    "status",
    expect.objectContaining({ arguments: { status: "busy" } })
  )
})

test("the text follows a value the app owns", async () => {
  const { rerender } = await render(<Message value="hello" />)
  expect(input().props.value).toBe("hello")
  await rerender(<Message value="hello @" />)
  expect(screen.queryByTestId("content")).toBeNull()
})

test("the list is placed against the field, above it when there's no room below", async () => {
  const states: Record<string, unknown>[] = []
  await render(
    <OverlayHost>
      <TriggerMenu triggers={[{ char: "@", items: people }]}>
        <TriggerMenuInput testID="input" aria-label="Message" />
        <TriggerMenuContent
          testID="content"
          style={(state) => {
            states.push(state)
            return {}
          }}
        >
          <TriggerMenuItem value="ines">
            <Text>Inès Moreau</Text>
          </TriggerMenuItem>
        </TriggerMenuContent>
      </TriggerMenu>
    </OverlayHost>
  )
  await fireEvent.changeText(input(), "@")
  expect(states.at(-1)).toMatchObject({
    side: "top",
    align: "start",
    anchorWidth: 300,
    anchorHeight: 80,
  })
})

test("a controller inserts at the caret", async () => {
  const controller = createTriggerMenuController()
  await render(<Message controller={controller} />)
  await fireEvent(input(), "focus")
  await act(() => controller.insert("Hi "))
  expect(input().props.value).toBe("Hi ")
  await act(() => {
    void controller.open({ trigger: "@" })
  })
  expect(input().props.value).toBe("Hi @")
  expect(option("Hollis Grant")).toBeTruthy()
})

test("the controller's focus starts editing the field", async () => {
  const host = nativeHost()!
  const focus = jest.fn()
  setNativeHost({ ...host, focus })
  try {
    const controller = createTriggerMenuController()
    await render(<Message controller={controller} />)
    await act(() => controller.focus())
    expect(focus).toHaveBeenCalledWith(
      expect.objectContaining({ slot: "input" })
    )
  } finally {
    setNativeHost(host)
  }
})

test("TalkBack's collapse closes the suggestions", async () => {
  await render(<Message multiline={false} />)
  await fireEvent.changeText(input(), "@")
  await fireEvent(input(), "accessibilityAction", {
    nativeEvent: { actionName: "collapse" },
  })
  expect(input().props.accessibilityState).toMatchObject({ expanded: false })
})

test("passes the trigger menu pattern", async () => {
  await render(<Message />)
  await expect(
    checkPattern(screen.container, "trigger-menu", { os, act })
  ).resolves.toBeUndefined()
})

test("passes the trigger menu pattern as a single-line combobox", async () => {
  await render(<Message multiline={false} />)
  await expect(
    checkPattern(screen.container, "trigger-menu", { os, act })
  ).resolves.toBeUndefined()
})

test("passes the direction check", async () => {
  await expect(
    checkDirection(
      async (direction) => {
        layOutIn(direction)
        await cleanup()
        await render(<Message />)
        await fireEvent.changeText(input(), "@")
        return screen.container
      },
      { os, act }
    )
  ).resolves.toBeUndefined()
})

test("is created and destroyed with no host api", () => {
  expect(() =>
    checkCreation(
      triggerMenu,
      { triggers: [{ char: "@", items: ["Hollis"] }] },
      { "group-label": { group: "people" } }
    )
  ).not.toThrow()
})
