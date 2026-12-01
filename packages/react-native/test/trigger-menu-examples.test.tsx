import { act, fireEvent, render, screen } from "@testing-library/react-native"
import type { ComponentType, ReactNode } from "react"
import { Example as Async } from "../../../examples/components/trigger-menu/react-native/async"
import { Example as Controller } from "../../../examples/components/trigger-menu/react-native/controller"
import { Example as Demo } from "../../../examples/components/trigger-menu/react-native/demo"
import { Example as Input } from "../../../examples/components/trigger-menu/react-native/input"
import { Example as Positioning } from "../../../examples/components/trigger-menu/react-native/positioning"
import { OverlayHost } from "../src/overlays"
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuInput,
  TriggerMenuList,
} from "../src/trigger-menu"

let renderList: unknown

jest.mock("../src/trigger-menu", () => {
  const actual = jest.requireActual("../src/trigger-menu")
  return {
    ...actual,
    TriggerMenuInput: (props: object) =>
      actual.TriggerMenuInput({ testID: "input", ...props }),
    TriggerMenuList: (props: { children?: unknown }) => {
      renderList = props.children
      return actual.TriggerMenuList(props)
    },
  }
})

const examples: [string, ComponentType, string][] = [
  ["async", Async, "#"],
  ["controller", Controller, "@"],
  ["demo", Demo, "@"],
  ["input", Input, "@"],
  ["positioning", Positioning, "@"],
]

const suggestions = [
  "away",
  { value: "status", label: "Status" },
  { type: "separator" as const },
  { type: "group" as const, label: "Later", items: ["remind"] },
]

test.each(examples)(
  "the %s example's list renders string suggestions, groups and separators",
  async (_, Example, char) => {
    renderList = undefined
    await render(
      <OverlayHost>
        <Example />
      </OverlayHost>
    )
    await fireEvent.changeText(screen.getByTestId("input"), char)
    await act(() => new Promise((resolve) => setTimeout(resolve, 500)))
    expect(renderList).toBeInstanceOf(Function)

    await render(
      <OverlayHost>
        <TriggerMenu triggers={[{ char: "/", items: suggestions }]}>
          <TriggerMenuInput />
          <TriggerMenuContent>
            <TriggerMenuList>{renderList as () => ReactNode}</TriggerMenuList>
          </TriggerMenuContent>
        </TriggerMenu>
      </OverlayHost>
    )
    await fireEvent.changeText(screen.getByTestId("input"), "/")
    expect(screen.getByText("Status")).toBeTruthy()
    expect(screen.getByText("remind")).toBeTruthy()
    await fireEvent.press(screen.getByText("away"))
    expect(screen.getByTestId("input").props.value).toBe("/away ")
  }
)
