<script lang="ts">
  import { XIcon } from "@lucide/svelte"
  import { Field, FieldLabel } from "@ui-sdk/svelte/field"
  import {
    TokenInput,
    TokenInputEditor,
    TokenInputToken,
    TokenInputTokenRemove,
  } from "@ui-sdk/svelte/token-input"
  import {
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuList,
  } from "@ui-sdk/svelte/trigger-menu"

  const people = [
    { value: "hollis", label: "Hollis Grant" },
    { value: "ines", label: "Inès Moreau" },
    { value: "kofi", label: "Kofi Mensah" },
    { value: "wren", label: "Wren Takahashi" },
    { value: "tomasz", label: "Tomasz Wójcik" },
  ]
</script>

<Field>
  <FieldLabel>Message</FieldLabel>
  <TokenInput>
    {#snippet token(token)}
      <TokenInputToken>
        {token.label}
        <TokenInputTokenRemove>
          <XIcon aria-hidden="true" />
        </TokenInputTokenRemove>
      </TokenInputToken>
    {/snippet}
    <TokenInputEditor placeholder="Type @ to mention someone…" />
    <TriggerMenu triggers={[{ char: "@", type: "mention", items: people }]}>
      <TriggerMenuContent>
        <TriggerMenuList />
      </TriggerMenuContent>
    </TriggerMenu>
  </TokenInput>
</Field>
