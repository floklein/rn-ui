import { nativeElement } from "../../foundation/kernel/native-element"
import { nativeHost } from "../../foundation/kernel/native-host"
import type { Part } from "../../foundation/kernel/primitive-types"
import type { Twin } from "../../foundation/kernel/twin"
import type * as Mirrored from "./navigation-menu-order"
import type * as Native from "./navigation-menu-order.native"

function inOrder<Props extends object = object>(
  context: { parts(): Iterable<Part> },
  slot: string
) {
  const host = nativeHost()
  return [...context.parts()]
    .filter((part) => part.slot === slot && host?.seen(part))
    .sort((a, b) => host!.compare(a, b))
    .map((part) => ({
      el: nativeElement(part),
      key: part.key,
      props: part.props as Props,
    }))
}

true satisfies Twin<typeof Mirrored, typeof Native>

export { inOrder }
