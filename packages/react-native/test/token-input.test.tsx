import { nativeHost, setNativeHost } from "@ui-sdk/core/native"
import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { AccessibilityInfo, Platform, Text, TextInput } from "react-native"
import { Field, FieldLabel } from "../src/field"
import {
  createTokenInputController,
  TokenInput,
  TokenInputEditor,
  type TokenInputProps,
  TokenInputToken,
  TokenInputTokenRemove,
  type TokenInputValue,
} from "../src/token-input"

// Taken before the first test's mocks are cleared.
const screenReader = jest
  .mocked(AccessibilityInfo.addEventListener)
  .mock.calls.find(([event]) => event === "screenReaderChanged")![1] as (
  on: boolean
) => void

const announced = jest.spyOn(
  AccessibilityInfo,
  "announceForAccessibilityWithOptions"
)

afterEach(() => {
  jest.clearAllMocks()
})

const ada = { type: "mention", value: "ada", label: "Ada" }
const lin = { type: "mention", value: "lin", label: "Lin" }

const editor = () => screen.getByLabelText("To")

const backspace = () =>
  fireEvent(editor(), "keyPress", { nativeEvent: { key: "Backspace" } })

const keyDown = (key: string) =>
  fireEvent(editor(), "keyDown", { nativeEvent: { key } })

const labels = (value: TokenInputValue) =>
  value.map((segment) =>
    typeof segment === "string" ? segment : `[${segment.label}]`
  )

function Recipients(props: TokenInputProps) {
  return (
    <Field>
      <FieldLabel>To</FieldLabel>
      <TokenInput {...props}>
        <TokenInputEditor />
      </TokenInput>
    </Field>
  )
}

const lastValue = (onValueChange: jest.Mock) =>
  labels(onValueChange.mock.lastCall[0])

describe("TokenInput", () => {
  test("shows its tokens beside the field and reports typing after them", async () => {
    const onValueChange = jest.fn()
    await render(
      <Field>
        <FieldLabel>To</FieldLabel>
        <TokenInput defaultValue={[ada, lin]} onValueChange={onValueChange}>
          <TokenInputEditor />
        </TokenInput>
      </Field>
    )
    expect(screen.getByLabelText("Ada, mention")).toBeTruthy()
    expect(screen.getByLabelText("Lin, mention")).toBeTruthy()
    expect(editor().props.value).toBe("")
    await fireEvent.changeText(editor(), "hi")
    expect(onValueChange).toHaveBeenCalledWith(
      [
        expect.objectContaining({ label: "Ada" }),
        expect.objectContaining({ label: "Lin" }),
        "hi",
      ],
      expect.objectContaining({ reason: "input-change", source: "keyboard" })
    )
    expect(editor().props.value).toBe("hi")
  })

  test("Backspace in the empty field removes the last token and says so", async () => {
    const onValueChange = jest.fn()
    await render(
      <Recipients defaultValue={[ada, lin]} onValueChange={onValueChange} />
    )
    await backspace()
    expect(lastValue(onValueChange)).toEqual(["[Ada]"])
    expect(onValueChange).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({
        reason: "input-change",
        source: "keyboard",
        removed: [expect.objectContaining({ label: "Lin" })],
      })
    )
    expect(screen.queryByLabelText("Lin, mention")).toBeNull()
    expect(announced).toHaveBeenCalledWith(
      "Removed mention Lin",
      expect.anything()
    )
  })

  test("a Backspace paired with the deletion it made removes no token, before it, and on Android after it", async () => {
    const onValueChange = jest.fn()
    await render(
      <Recipients defaultValue={[ada, "x"]} onValueChange={onValueChange} />
    )
    await backspace()
    await fireEvent.changeText(editor(), "")
    expect(lastValue(onValueChange)).toEqual(["[Ada]"])
    if (Platform.OS === "android") {
      await fireEvent.changeText(editor(), "y")
      await fireEvent.changeText(editor(), "")
      await backspace()
      expect(lastValue(onValueChange)).toEqual(["[Ada]"])
    }
    await backspace()
    expect(lastValue(onValueChange)).toEqual([])
  })

  test("a deletion typed over a selection leaves the next Backspace to the tokens", async () => {
    const onValueChange = jest.fn()
    await render(
      <Recipients defaultValue={[ada, lin]} onValueChange={onValueChange} />
    )
    await fireEvent.changeText(editor(), "hello")
    await fireEvent(editor(), "keyPress", { nativeEvent: { key: "a" } })
    await fireEvent.changeText(editor(), "a")
    await backspace()
    await fireEvent.changeText(editor(), "")
    await backspace()
    expect(lastValue(onValueChange)).toEqual(["[Ada]"])
  })

  test("on iOS, a Cut, which reports no key, leaves the next Backspace to the tokens", async () => {
    if (Platform.OS !== "ios") {
      return
    }
    const onValueChange = jest.fn()
    await render(
      <Recipients defaultValue={[ada, lin]} onValueChange={onValueChange} />
    )
    await fireEvent.changeText(editor(), "hello")
    await fireEvent.changeText(editor(), "")
    await backspace()
    expect(lastValue(onValueChange)).toEqual(["[Ada]"])
  })

  test("on Android with key events on, a hardware Backspace in the empty field removes the last token", async () => {
    if (Platform.OS !== "android") {
      return
    }
    const onValueChange = jest.fn()
    await render(
      <Recipients
        defaultValue={[ada, lin, "x"]}
        onValueChange={onValueChange}
      />
    )
    await keyDown("Backspace")
    await fireEvent.changeText(editor(), "")
    expect(lastValue(onValueChange)).toEqual(["[Ada]", "[Lin]"])
    await keyDown("a")
    await keyDown("Backspace")
    expect(lastValue(onValueChange)).toEqual(["[Ada]"])
    await backspace()
    expect(lastValue(onValueChange)).toEqual([])
  })

  test("on Android, a Backspace the on-screen keyboard reports and then sends as a key removes one token", async () => {
    if (Platform.OS !== "android") {
      return
    }
    const onValueChange = jest.fn()
    await render(
      <Recipients defaultValue={[ada, lin]} onValueChange={onValueChange} />
    )
    await backspace()
    await keyDown("Backspace")
    expect(lastValue(onValueChange)).toEqual(["[Ada]"])
    await keyDown("Backspace")
    expect(lastValue(onValueChange)).toEqual([])
  })

  test("on iOS the field takes no key events", async () => {
    await render(<Recipients defaultValue={[ada]} />)
    if (Platform.OS === "ios") {
      expect(editor().props.onKeyDown).toBeUndefined()
    }
  })

  test('tokenDeletion "select" selects the last token first', async () => {
    const onValueChange = jest.fn()
    await render(
      <Recipients
        tokenDeletion="select"
        defaultValue={[ada, lin]}
        onValueChange={onValueChange}
        renderToken={(token) => (
          <TokenInputToken
            style={(state) => ({ opacity: state.selected ? 0.5 : 1 })}
          >
            <Text>{token.label}</Text>
          </TokenInputToken>
        )}
      />
    )
    await backspace()
    expect(onValueChange).not.toHaveBeenCalled()
    expect(screen.getByLabelText("Lin, mention")).toHaveStyle({ opacity: 0.5 })
    expect(announced).toHaveBeenCalledWith(
      "Lin, mention, selected. Press Backspace again to remove it",
      expect.anything()
    )
    await backspace()
    expect(lastValue(onValueChange)).toEqual(["[Ada]"])
  })

  test('tokenDeletion "revert" turns the last token back into its text', async () => {
    const onValueChange = jest.fn()
    await render(
      <Recipients
        tokenDeletion="revert"
        defaultValue={[ada, { ...lin, data: { trigger: "@" } }]}
        onValueChange={onValueChange}
      />
    )
    await backspace()
    expect(lastValue(onValueChange)).toEqual(["[Ada]", "@Lin"])
    expect(editor().props.value).toBe("@Lin")
  })

  test("a token's remove button and its screen reader action remove it", async () => {
    const onValueChange = jest.fn()
    await render(
      <Recipients
        defaultValue={[ada, lin]}
        onValueChange={onValueChange}
        renderToken={(token) => (
          <TokenInputToken>
            <Text>{token.label}</Text>
            <TokenInputTokenRemove testID={`remove ${token.label}`} />
          </TokenInputToken>
        )}
      />
    )
    const removeAda = screen.getByTestId("remove Ada", {
      includeHiddenElements: true,
    })
    // Android keeps an accessible view a Tab stop whatever `focusable` says.
    expect(removeAda.props).toMatchObject({
      accessible: Platform.OS !== "android",
      focusable: false,
    })
    expect(screen.getByLabelText("Ada, mention").props.focusable).toBe(false)
    await fireEvent.press(removeAda)
    expect(lastValue(onValueChange)).toEqual(["[Lin]"])
    expect(onValueChange).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ reason: "remove-press", source: "touch" })
    )
    await fireEvent(
      screen.getByLabelText("Lin, mention"),
      "accessibilityAction",
      {
        nativeEvent: { actionName: "remove" },
      }
    )
    expect(lastValue(onValueChange)).toEqual([])
    expect(onValueChange).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ reason: "remove-press", source: "virtual" })
    )
  })

  test("a screen reader that removes a token goes on to the field, and a touch leaves focus alone", async () => {
    const host = nativeHost()!
    const focus = jest.fn(host.focus)
    setNativeHost({ ...host, focus })
    try {
      await render(
        <Recipients
          defaultValue={[ada, lin, { ...ada, value: "eve", label: "Eve" }]}
          renderToken={(token) => (
            <TokenInputToken>
              <Text>{token.label}</Text>
              <TokenInputTokenRemove testID={`remove ${token.label}`} />
            </TokenInputToken>
          )}
        />
      )
      const remove = (label: string) =>
        fireEvent.press(
          screen.getByTestId(`remove ${label}`, { includeHiddenElements: true })
        )
      await remove("Ada")
      expect(focus).not.toHaveBeenCalled()
      await fireEvent(
        screen.getByLabelText("Lin, mention"),
        "accessibilityAction",
        { nativeEvent: { actionName: "remove" } }
      )
      expect(focus).toHaveBeenCalledTimes(1)
      expect(focus).toHaveBeenLastCalledWith(
        expect.objectContaining({ slot: "editor" })
      )
      await act(() => screenReader(true))
      await remove("Eve")
      expect(focus).toHaveBeenCalledTimes(2)
      expect(focus).toHaveBeenLastCalledWith(
        expect.objectContaining({ slot: "editor" })
      )
    } finally {
      await act(() => screenReader(false))
      setNativeHost(host)
    }
  })

  test("a value with text between tokens shows the tokens first and the text joined", async () => {
    const onValueChange = jest.fn()
    await render(
      <Recipients
        defaultValue={["Ask ", ada, " and ", lin, " about it"]}
        onValueChange={onValueChange}
      />
    )
    expect(editor().props.value).toBe("Ask and about it")
    await fireEvent.changeText(editor(), "Ask and about it!")
    expect(lastValue(onValueChange)).toEqual([
      "[Ada]",
      "[Lin]",
      "Ask and about it!",
    ])
  })

  test("a controller inserts a token into the row, leaving the text as it is", async () => {
    const controller = createTokenInputController()
    const onValueChange = jest.fn()
    await render(
      <Recipients
        controller={controller}
        defaultValue={[ada, "hi"]}
        onValueChange={onValueChange}
      />
    )
    await act(() => {
      controller.insert(lin, { at: "end" })
    })
    expect(lastValue(onValueChange)).toEqual(["[Ada]", "[Lin]", "hi"])
    expect(editor().props.value).toBe("hi")
    expect(screen.getByLabelText("Lin, mention")).toBeTruthy()
  })

  test("the controller's focus() focuses the field", async () => {
    const controller = createTokenInputController()
    await render(<Recipients controller={controller} />)
    await act(() => controller.focus())
    expect(
      (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype
        .focus
    ).toHaveBeenCalled()
  })

  test("the return key submits the value", async () => {
    const onSubmit = jest.fn()
    await render(<Recipients defaultValue={[ada, "hi"]} onSubmit={onSubmit} />)
    await fireEvent(editor(), "submitEditing")
    expect(labels(onSubmit.mock.lastCall[0])).toEqual(["[Ada]", "hi"])
  })

  test("disabled or read-only, the field takes no typing and Backspace and remove do nothing", async () => {
    const onValueChange = jest.fn()
    const view = await render(
      <Recipients
        disabled
        defaultValue={[ada]}
        onValueChange={onValueChange}
        renderToken={(token) => (
          <TokenInputToken>
            <Text>{token.label}</Text>
            <TokenInputTokenRemove testID="remove" />
          </TokenInputToken>
        )}
      />
    )
    expect(editor().props.editable).toBe(false)
    expect(
      screen.getByLabelText("Ada, mention").props.accessibilityActions
    ).toEqual([])
    expect(editor().props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true })
    )
    await backspace()
    await fireEvent.press(
      screen.getByTestId("remove", { includeHiddenElements: true })
    )
    await view.rerender(
      <Recipients readOnly defaultValue={[ada]} onValueChange={onValueChange} />
    )
    expect(editor().props.editable).toBe(false)
    await backspace()
    expect(onValueChange).not.toHaveBeenCalled()
  })
})
