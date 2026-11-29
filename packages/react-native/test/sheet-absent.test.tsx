import { render, screen } from "@testing-library/react-native"
import { Text } from "react-native"
import { Dialog, DialogContent, DialogTitle } from "../src/dialog"
import { Popover, PopoverContent, PopoverTitle } from "../src/popover"

const presentations: string[] = []

function Edit(props: React.ComponentProps<typeof Dialog>) {
  return (
    <Dialog defaultOpen {...props}>
      <DialogContent
        testID="content"
        style={(state) => {
          presentations.push(state.presentation)
          return null
        }}
      >
        <DialogTitle>Edit profile</DialogTitle>
      </DialogContent>
    </Dialog>
  )
}

afterEach(() => {
  presentations.length = 0
})

describe("without the sheet entry", () => {
  test("presentation auto gives a dialog its own form, in a Modal", async () => {
    await render(<Edit presentation="auto" />)
    expect(screen.getByTestId("content")).toBeTruthy()
    expect(presentations.at(-1)).toBe("dialog")
  })

  test("presentation sheet gives a dialog its own form, and development warns", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {})
    await render(<Edit presentation="sheet" />)
    expect(presentations.at(-1)).toBe("dialog")
    expect(warn.mock.calls.map(([message]) => message).join("\n")).toMatch(
      /@ui-sdk\/react-native\/sheet/
    )
    warn.mockRestore()
  })

  test("presentation sheet gives a popover its own form, not modal", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {})
    const states: { presentation: string; modal: unknown }[] = []
    await render(
      <Popover defaultOpen presentation="sheet">
        <PopoverContent
          style={(state) => {
            states.push(state)
            return null
          }}
        >
          <PopoverTitle>Filters</PopoverTitle>
          <Text>Body</Text>
        </PopoverContent>
      </Popover>
    )
    expect(states.at(-1)).toMatchObject({
      presentation: "popover",
      modal: false,
    })
    warn.mockRestore()
  })
})
