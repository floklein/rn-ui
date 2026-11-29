import type { menubar } from "@ui-sdk/core/menubar"
import * as React from "react"
import { carry } from "./carried-context"
import type { PrimitiveHandle } from "./use-primitive"

// Apart from the menubar, so a menu can join one without bundling it.
const MenubarContext = carry(
  "Menubar",
  React.createContext<PrimitiveHandle<typeof menubar> | null>(null)
)

export { MenubarContext }
