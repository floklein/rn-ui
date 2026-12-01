import { Field, FieldControl, FieldLabel } from "@ui-sdk/solid/field"
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuInput,
  TriggerMenuList,
} from "@ui-sdk/solid/trigger-menu"

const people = [
  { value: "hollis", label: "Hollis Grant" },
  { value: "ines", label: "Inès Moreau" },
  { value: "kofi", label: "Kofi Mensah" },
  { value: "wren", label: "Wren Takahashi" },
  { value: "tomasz", label: "Tomasz Wójcik" },
]

function Example() {
  return (
    <TriggerMenu
      triggers={[{ char: "@", items: people }]}
      autoHighlight={false}
      loop={false}
    >
      <Field>
        <FieldLabel>Task</FieldLabel>
        <FieldControl
          render={(props) => (
            <TriggerMenuInput
              {...props}
              render={(inputProps) => <input {...inputProps} />}
              placeholder="Type @ to assign someone…"
            />
          )}
        />
      </Field>
      <TriggerMenuContent>
        <TriggerMenuList />
      </TriggerMenuContent>
    </TriggerMenu>
  )
}

export { Example }
