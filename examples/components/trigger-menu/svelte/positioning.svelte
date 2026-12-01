<script lang="ts">
  import { Field, FieldControl, FieldLabel } from "@ui-sdk/svelte/field"
  import {
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuInput,
    TriggerMenuList,
  } from "@ui-sdk/svelte/trigger-menu"

  const people = [
    { value: "hollis", label: "Hollis Grant" },
    { value: "ines", label: "Inès Moreau" },
    { value: "kofi", label: "Kofi Mensah" },
    { value: "wren", label: "Wren Takahashi" },
    { value: "tomasz", label: "Tomasz Wójcik" },
  ]

  let field: HTMLElement | undefined = $state()
</script>

<TriggerMenu triggers={[{ char: "@", items: people }]}>
  <Field
    {@attach (element) => {
      field = element
    }}
  >
    <FieldLabel>Comment</FieldLabel>
    <FieldControl>
      {#snippet render({ props })}
        <TriggerMenuInput {...props} placeholder="Type @ to mention someone…" />
      {/snippet}
    </FieldControl>
  </Field>
  <TriggerMenuContent
    side="top"
    align="start"
    sideOffset={8}
    alignOffset={-5}
    collisionPadding={16}
    anchor={field}
    container={field}
    keepMounted
  >
    <TriggerMenuList />
  </TriggerMenuContent>
</TriggerMenu>
