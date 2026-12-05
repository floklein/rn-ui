import { fireEvent, render, screen } from "@testing-library/react-native"
import { StyleSheet, Text } from "react-native"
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
} from "../src/combobox"
import { Dialog, DialogContent, DialogTitle } from "../src/dialog"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../src/menu"
import { OverlayHost } from "../src/overlays"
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

  test("presentation sheet gives a combobox, an autocomplete and a menu their own placed list", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {})
    const presentations: string[] = []
    const seen = (state: { presentation: string }) => {
      presentations.push(state.presentation)
      return null
    }
    await render(
      <OverlayHost>
        <Combobox presentation="sheet" defaultOpen>
          <ComboboxInput aria-label="Fruit" />
          <ComboboxContent testID="combobox" style={seen}>
            <ComboboxItem value="Apple">
              <Text>Apple</Text>
            </ComboboxItem>
          </ComboboxContent>
        </Combobox>
        <Autocomplete presentation="sheet" defaultOpen>
          <AutocompleteInput aria-label="Search" />
          <AutocompleteContent testID="autocomplete" style={seen}>
            <AutocompleteItem value="Apple">
              <Text>Apple</Text>
            </AutocompleteItem>
          </AutocompleteContent>
        </Autocomplete>
        <Menu presentation="sheet">
          <MenuTrigger testID="trigger">
            <Text>Edit</Text>
          </MenuTrigger>
          <MenuContent testID="menu" style={seen}>
            <MenuItem value="cut">
              <Text>Cut</Text>
            </MenuItem>
          </MenuContent>
        </Menu>
      </OverlayHost>
    )
    await fireEvent.press(screen.getByTestId("trigger"))
    for (const id of ["combobox", "autocomplete", "menu"]) {
      const content = screen.getByTestId(id, { includeHiddenElements: true })
      expect(StyleSheet.flatten(content.props.style).position).toBe("absolute")
    }
    expect(new Set(presentations)).toEqual(new Set(["popover"]))
    warn.mockRestore()
  })
})
