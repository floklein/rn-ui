import type { Token } from "../../foundation/text/text-editor"
import type { Twin } from "../../foundation/kernel/twin"
import type * as Mirrored from "./token-input-layout"
import type * as Native from "./token-input-layout.native"

// A TextInput can't hold a token, so the tokens sit in a row before the
// field and text between them joins the field's text. Spaces that only
// set tokens apart go, and the text keeps the space it ends with.
function arrangeTokens(value: (string | Token)[]) {
  const firstText = value.findIndex((segment) => typeof segment === "string")
  if (
    firstText === -1 ||
    value.slice(firstText).every((segment) => typeof segment === "string")
  ) {
    return value
  }
  const tokens: (string | Token)[] = []
  const texts: string[] = []
  for (const segment of value) {
    if (typeof segment === "string") {
      texts.push(segment)
    } else {
      tokens.push(segment)
    }
  }
  const text =
    texts
      .map((segment) => segment.trim())
      .filter(Boolean)
      .join(" ") + (/\s+$/.exec(texts[texts.length - 1])?.[0] ?? "")
  return text.trim() ? [...tokens, text] : tokens
}

const spaceAfterToken: boolean = false

true satisfies Twin<typeof Mirrored, typeof Native>

export { arrangeTokens, spaceAfterToken }
