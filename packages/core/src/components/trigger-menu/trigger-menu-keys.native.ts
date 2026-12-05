import type { Twin } from "../../foundation/kernel/twin"
import type * as Mirrored from "./trigger-menu-keys"
import type * as Native from "./trigger-menu-keys.native"

// A TextInput reports no arrow keys or Tab, so the status says only the count.
const statusKeys = (_next: boolean) => ""

true satisfies Twin<typeof Mirrored, typeof Native>

export { statusKeys }
