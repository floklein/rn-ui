import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react-native/dialog"
import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import { Input } from "@ui-sdk/react-native/input"
import {
  Menu,
  MenuContent,
  MenuItem,
  type MenuItemState,
  MenuTrigger,
} from "@ui-sdk/react-native/menu"
import { useState } from "react"
import { StyleSheet, Text, View } from "react-native"

function Example() {
  const [rename] = useState(() => createDialogController())
  return (
    <>
      <Menu>
        <MenuTrigger aria-label="File actions" style={styles.more}>
          <Text aria-hidden style={styles.moreText}>
            ⋯
          </Text>
        </MenuTrigger>
        <MenuContent style={styles.menu}>
          <MenuItem onSelect={() => rename.open()} style={itemStyle}>
            <Text aria-hidden style={styles.icon}>
              ✎
            </Text>
            <Text style={styles.itemText}>Rename…</Text>
          </MenuItem>
          <MenuItem style={itemStyle}>
            <Text aria-hidden style={styles.icon}>
              ⧉
            </Text>
            <Text style={styles.itemText}>Duplicate</Text>
          </MenuItem>
        </MenuContent>
      </Menu>
      <Dialog controller={rename}>
        <DialogBackdrop style={styles.backdrop} />
        <DialogContent style={styles.content}>
          <View style={styles.stack}>
            <DialogTitle style={styles.title}>Rename file</DialogTitle>
            <DialogDescription style={styles.description}>
              Names must be unique in a folder.
            </DialogDescription>
          </View>
          <Field style={styles.stack}>
            <FieldLabel style={styles.label}>Name</FieldLabel>
            <Input defaultValue="report.pdf" style={styles.input} />
          </Field>
          <View style={styles.row}>
            <DialogClose style={styles.button}>
              <Text>Cancel</Text>
            </DialogClose>
            <DialogClose value="rename" style={[styles.button, styles.solid]}>
              <Text style={styles.solidText}>Rename</Text>
            </DialogClose>
          </View>
        </DialogContent>
      </Dialog>
    </>
  )
}

const itemStyle = (state: MenuItemState, { pressed }: { pressed: boolean }) => [
  styles.item,
  (state.highlighted || pressed) && styles.highlighted,
]

const styles = StyleSheet.create({
  more: {
    alignSelf: "flex-start",
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
  },
  moreText: { fontSize: 18, color: "#52525b" },
  menu: {
    minWidth: 180,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
  },
  highlighted: { backgroundColor: "#f4f4f5" },
  icon: { width: 18, fontSize: 15, color: "#52525b" },
  itemText: { fontSize: 16 },
  button: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
  },
  solid: { backgroundColor: "#18181b", borderColor: "#18181b" },
  solidText: { color: "#fafafa", fontWeight: "500" },
  backdrop: { position: "absolute", inset: 0, backgroundColor: "#00000066" },
  content: {
    marginTop: "auto",
    marginBottom: "auto",
    marginHorizontal: 24,
    gap: 16,
    padding: 20,
    borderRadius: 12,
    backgroundColor: "#ffffff",
  },
  stack: { gap: 6 },
  title: { fontSize: 17, fontWeight: "600" },
  description: { fontSize: 14, color: "#71717a" },
  label: { fontSize: 14, fontWeight: "500" },
  input: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
  },
  row: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
})

export { Example }
