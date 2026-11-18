// The keys the status names after the count, which need a keyboard in the field.
const statusKeys = (next: boolean) =>
  `. Up and Down to choose, Enter to insert${next ? ", Tab for the next" : ""}`

export { statusKeys }
