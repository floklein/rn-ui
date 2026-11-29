import type { Token } from "../../foundation/text/text-editor"

/** The value as the input shows it. Its native twin puts the tokens before the text. */
const arrangeTokens = (value: (string | Token)[]) => value

/** Whether an inserted token gets a space after it, to type on from. */
const spaceAfterToken: boolean = true

export { arrangeTokens, spaceAfterToken }
