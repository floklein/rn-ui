<script lang="ts">
  import { Field, FieldControl, FieldLabel } from "@ui-sdk/svelte/field"
  import {
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuEmpty,
    TriggerMenuInput,
    TriggerMenuList,
    TriggerMenuStatus,
  } from "@ui-sdk/svelte/trigger-menu"

  const people = [
    { value: "hollis", label: "Hollis Grant" },
    { value: "ines", label: "Inès Moreau" },
    { value: "kofi", label: "Kofi Mensah" },
    { value: "wren", label: "Wren Takahashi" },
    { value: "tomasz", label: "Tomasz Wójcik" },
  ]
</script>

<TriggerMenu triggers={[{ char: "@", type: "mention", items: people }]}>
  <Field>
    <FieldLabel>Message</FieldLabel>
    <FieldControl>
      {#snippet render({ props })}
        <TriggerMenuInput {...props} placeholder="Type @ to mention someone…" />
      {/snippet}
    </FieldControl>
  </Field>
  <div data-slot="visually-hidden">
    <TriggerMenuStatus />
  </div>
  <TriggerMenuContent>
    <TriggerMenuEmpty>No one found</TriggerMenuEmpty>
    <TriggerMenuList />
  </TriggerMenuContent>
</TriggerMenu>
