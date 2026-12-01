import { fireEvent, render, screen } from "@testing-library/react-native"
import { Fixture } from "../../../apps/native-playground/fixtures/trigger-menu"
import { OverlayHost } from "../src/overlays"

test("trigger-menu.spec's screen asks for an argument whose suggestions are strings", async () => {
  await render(
    <OverlayHost>
      <Fixture />
    </OverlayHost>
  )
  await fireEvent.changeText(screen.getByTestId("input"), "/")
  await fireEvent.press(screen.getByTestId("item-status"))
  expect(screen.getByTestId("input").props.value).toBe("/status ")
  await fireEvent.press(screen.getByTestId("item-busy"))
  expect(screen.getByTestId("input").props.value).toBe("/status busy ")
  expect(screen.getByTestId("changes")).toHaveTextContent(/chose:status:busy/)
})
