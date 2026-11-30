import { render, screen } from "@testing-library/react-native"
import { Pressable, Text, View } from "react-native"
import { Collapsible, CollapsiblePanel } from "../src/collapsible"

let calls: string[] = []

function Order({ name, pressable }: { name: string; pressable?: boolean }) {
  return (
    <Collapsible open>
      <CollapsiblePanel
        ref={(view) => {
          calls.push(`${name}:${view ? "view" : "null"}`)
        }}
        render={pressable ? <Pressable /> : <View />}
      >
        <Text>Linen shirt</Text>
      </CollapsiblePanel>
    </Collapsible>
  )
}

beforeEach(() => {
  calls = []
})

describe("A part's ref", () => {
  test("a new inline ref gets the view and the one before lets go", async () => {
    await render(<Order name="first" />)
    await screen.rerender(<Order name="second" />)
    expect(calls).toEqual(["first:view", "first:null", "second:view"])
  })

  test("a new inline ref gets the new view when its host changes in the same render", async () => {
    await render(<Order name="first" />)
    await screen.rerender(<Order name="second" pressable />)
    expect(calls).toEqual(["first:view", "first:null", "second:view"])
  })
})
