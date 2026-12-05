import { nativeHost, setNativeHost } from "@ui-sdk/core/native"
import { command } from "@ui-sdk/core/command"
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react-native"
import { useState } from "react"
import { Platform, Text } from "react-native"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPage,
  type CommandProps,
  createCommandController,
} from "../src/command"
import { checkCreation, checkDirection, checkPattern } from "../src/testing"
import { layOutIn } from "./fixtures/direction"

const os = Platform.OS as "ios" | "android"

// Typing queues the result count's announcement, which must not outlive the test.
beforeEach(() => jest.useFakeTimers({ doNotFake: ["queueMicrotask"] }))
afterEach(() => {
  jest.clearAllTimers()
  jest.useRealTimers()
})

function Palette(props: Omit<CommandProps, "children">) {
  return (
    <Command {...props}>
      <CommandInput testID="input" aria-label="Search commands" />
      <CommandList testID="list">
        <CommandPage>
          <CommandGroup>
            <CommandGroupLabel>Suggestions</CommandGroupLabel>
            <CommandItem value="calendar">
              <Text>Calendar</Text>
            </CommandItem>
            <CommandItem value="calculator" disabled>
              <Text>Calculator</Text>
            </CommandItem>
            <CommandItem value="theme" page="theme">
              <Text>Change theme</Text>
            </CommandItem>
          </CommandGroup>
        </CommandPage>
        <CommandPage value="theme">
          <CommandItem value="light">
            <Text>Light</Text>
          </CommandItem>
          <CommandItem value="dark">
            <Text>Dark</Text>
          </CommandItem>
        </CommandPage>
      </CommandList>
      <CommandEmpty testID="empty">
        <Text>No results</Text>
      </CommandEmpty>
    </Command>
  )
}

const option = (name: string) => screen.getByRole("button", { name })
const input = () => screen.getByTestId("input")

test("the field is a combobox named by its label, over a list of commands", async () => {
  await render(<Palette />)
  expect(input().props.accessibilityRole).toBe("combobox")
  expect(input().props.accessibilityLabel).toBe("Search commands")
  expect(option("Calendar")).toBeTruthy()
  expect(option("Change theme")).toBeTruthy()
})

test("the first command is highlighted, as selected", async () => {
  await render(<Palette />)
  expect(option("Calendar").props.accessibilityState).toMatchObject({
    selected: true,
  })
})

test("typing filters the commands and highlights the best match", async () => {
  const onQueryChange = jest.fn()
  await render(<Palette onQueryChange={onQueryChange} />)
  await fireEvent.changeText(input(), "the")
  expect(onQueryChange).toHaveBeenCalledWith(
    "the",
    expect.objectContaining({ reason: "input-change", source: "keyboard" })
  )
  expect(input().props.value).toBe("the")
  expect(screen.queryByRole("button", { name: "Calendar" })).toBeNull()
  expect(option("Change theme").props.accessibilityState).toMatchObject({
    selected: true,
  })
})

test("nothing matching shows the empty part", async () => {
  await render(<Palette />)
  await fireEvent.changeText(input(), "zzz")
  expect(screen.getByTestId("empty")).toHaveTextContent("No results")
})

test("pressing a command runs it with a touch", async () => {
  const onAction = jest.fn()
  await render(<Palette onAction={onAction} />)
  await fireEvent.press(option("Calendar"))
  expect(onAction).toHaveBeenCalledWith("calendar", expect.anything())
})

test("a disabled command doesn't run", async () => {
  const onAction = jest.fn()
  await render(<Palette onAction={onAction} />)
  await fireEvent.press(option("Calculator"))
  expect(onAction).not.toHaveBeenCalled()
  expect(option("Calculator").props.accessibilityState).toMatchObject({
    disabled: true,
  })
})

test("the return key runs the highlighted command, and keeps the keyboard up", async () => {
  const onAction = jest.fn()
  await render(<Palette onAction={onAction} />)
  expect(input().props.submitBehavior).toBe("submit")
  await fireEvent.changeText(input(), "cal")
  await fireEvent(input(), "submitEditing")
  expect(onAction).toHaveBeenCalledWith("calendar", expect.anything())
})

test("a command with a page opens it, and Backspace in the empty field goes back", async () => {
  await render(<Palette />)
  await fireEvent.press(option("Change theme"))
  expect(option("Dark")).toBeTruthy()
  expect(screen.queryByRole("button", { name: "Calendar" })).toBeNull()
  await fireEvent(input(), "keyPress", { nativeEvent: { key: "Backspace" } })
  expect(option("Calendar")).toBeTruthy()
})

test("on Android with key events on, a hardware Backspace in the empty field goes back", async () => {
  await render(<Palette defaultPages={["theme"]} />)
  if (os !== "android") {
    expect(input().props.onKeyDown).toBeUndefined()
    return
  }
  const keyDown = (key: string) =>
    fireEvent(input(), "keyDown", { nativeEvent: { key } })
  await fireEvent.changeText(input(), "d")
  await keyDown("Backspace")
  await fireEvent.changeText(input(), "")
  expect(option("Dark")).toBeTruthy()
  await keyDown("a")
  expect(option("Dark")).toBeTruthy()
  await keyDown("Backspace")
  expect(option("Calendar")).toBeTruthy()
})

test("on Android, a Backspace the on-screen keyboard reports and then sends as a key goes back once", async () => {
  if (os !== "android") {
    return
  }
  await render(<Palette defaultPages={["theme", "theme"]} />)
  await fireEvent(input(), "keyPress", { nativeEvent: { key: "Backspace" } })
  await fireEvent(input(), "keyDown", { nativeEvent: { key: "Backspace" } })
  expect(option("Dark")).toBeTruthy()
  await fireEvent(input(), "keyDown", { nativeEvent: { key: "Backspace" } })
  expect(option("Calendar")).toBeTruthy()
})

test("VoiceOver's escape gesture empties the field, then goes back a page, then is left alone", async () => {
  await render(<Palette defaultPages={["theme"]} />)
  await fireEvent.changeText(input(), "da")
  await fireEvent(input(), "accessibilityEscape")
  expect(input().props.value).toBe("")
  await fireEvent(input(), "accessibilityEscape")
  expect(option("Calendar")).toBeTruthy()
  expect(input().props.onAccessibilityEscape).toBeUndefined()
})

test("typing announces the highlighted command, but mounting doesn't", async () => {
  const host = nativeHost()!
  const announce = jest.fn()
  setNativeHost({ ...host, announce })
  try {
    await render(<Palette />)
    expect(announce).not.toHaveBeenCalled()
    await fireEvent.changeText(input(), "the")
    expect(announce).toHaveBeenCalledWith("Change theme", "polite")
  } finally {
    setNativeHost(host)
  }
})

test("keyboard focus on a command highlights it", async () => {
  const onValueChange = jest.fn()
  await render(<Palette onValueChange={onValueChange} />)
  await fireEvent(option("Change theme"), "focus")
  expect(onValueChange).toHaveBeenCalledWith(
    "theme",
    expect.objectContaining({ reason: "list-navigation" })
  )
})

test("data commands render, ranked, with their groups and pages", async () => {
  await render(
    <Command
      items={[
        { type: "group", label: "Files", items: ["Open", "Save"] },
        { value: "theme", label: "Theme", items: ["Light", "Dark"] },
      ]}
    >
      <CommandInput testID="input" aria-label="Search" />
    </Command>
  )
  expect(option("Open")).toBeTruthy()
  await fireEvent.press(option("Theme"))
  expect(option("Light")).toBeTruthy()
})

test("a pending action keeps its command from running again until it settles", async () => {
  let resolve!: () => void
  const onAction = () => new Promise<void>((done) => (resolve = done))
  await render(<Palette onAction={onAction} />)
  await fireEvent.press(option("Calendar"))
  expect(option("Calendar").props.accessibilityState).toMatchObject({
    disabled: true,
  })
  await act(async () => resolve())
  expect(option("Calendar").props.accessibilityState?.disabled).toBeFalsy()
})

test("a controller sets the search text and opens a page", async () => {
  const controller = createCommandController()
  await render(<Palette controller={controller} />)
  await act(() => controller.setQuery("cal"))
  expect(input().props.value).toBe("cal")
  await act(() => controller.push("theme"))
  expect(option("Light")).toBeTruthy()
})

test("the field reports the list as expanded on iOS, and no expanded state TalkBack could collapse on Android", async () => {
  await render(<Palette />)
  if (os === "ios") {
    expect(input().props.accessibilityState).toMatchObject({ expanded: true })
  } else {
    expect(input().props.accessibilityState?.expanded).toBeUndefined()
    expect(input().props.accessibilityActions ?? []).toEqual([])
  }
})

test("passes the command pattern", async () => {
  await render(<Palette />)
  await expect(
    checkPattern(screen.container, "command", { os, act })
  ).resolves.toBeUndefined()
})

test("passes the direction check", async () => {
  await expect(
    checkDirection(
      async (direction) => {
        layOutIn(direction)
        await cleanup()
        await render(<Palette />)
        return screen.container
      },
      { os, act }
    )
  ).resolves.toBeUndefined()
})

test("is created and destroyed with no host api", () => {
  expect(() =>
    checkCreation(
      command,
      { items: ["Open"] },
      { "group-label": { group: "files" } }
    )
  ).not.toThrow()
})

test("a palette that closes as a command runs says nothing after it's gone", async () => {
  const host = nativeHost()!
  const announce = jest.fn()
  setNativeHost({ ...host, announce })
  try {
    function Closing() {
      const [open, setOpen] = useState(true)
      return open ? <Palette onAction={() => setOpen(false)} /> : null
    }
    await render(<Closing />)
    await fireEvent.changeText(input(), "cal")
    await fireEvent(input(), "submitEditing")
    announce.mockClear()
    await act(async () => jest.advanceTimersByTime(1000))
    expect(announce).not.toHaveBeenCalled()
  } finally {
    setNativeHost(host)
  }
})

test("the field keeps the app's own accessibility actions", async () => {
  await render(
    <Command>
      <CommandInput
        testID="input"
        aria-label="Search"
        accessibilityActions={[{ name: "magicTap" }]}
      />
      <CommandList>
        <CommandItem value="open">
          <Text>Open</Text>
        </CommandItem>
      </CommandList>
    </Command>
  )
  expect(input().props.accessibilityActions).toEqual([{ name: "magicTap" }])
})
