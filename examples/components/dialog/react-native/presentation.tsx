import "@ui-sdk/react-native/sheet"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react-native/dialog"
import { Field, FieldLabel } from "@ui-sdk/react-native/field"
import { Input } from "@ui-sdk/react-native/input"
import { StyleSheet, Text, View } from "react-native"

function Example() {
  return (
    <Dialog presentation="sheet">
      <DialogTrigger style={styles.button}>
        <Text>Edit Profile</Text>
      </DialogTrigger>
      <DialogContent style={styles.content}>
        <View style={styles.grabber} />
        <View style={styles.stack}>
          <DialogTitle style={styles.title}>Edit profile</DialogTitle>
          <DialogDescription style={styles.description}>
            Make changes to your profile here. Save when you're done.
          </DialogDescription>
        </View>
        <Field style={styles.stack}>
          <FieldLabel style={styles.label}>Name</FieldLabel>
          <Input defaultValue="Hollis Grant" style={styles.input} />
        </Field>
        <Field style={styles.stack}>
          <FieldLabel style={styles.label}>Username</FieldLabel>
          <Input defaultValue="@hollis" style={styles.input} />
        </Field>
        <View style={styles.row}>
          <DialogClose style={styles.button}>
            <Text>Cancel</Text>
          </DialogClose>
          <DialogClose value="save" style={[styles.button, styles.solid]}>
            <Text style={styles.solidText}>Save Changes</Text>
          </DialogClose>
        </View>
      </DialogContent>
    </Dialog>
  )
}

const styles = StyleSheet.create({
  button: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
  },
  solid: { backgroundColor: "#18181b", borderColor: "#18181b" },
  solidText: { color: "#fafafa", fontWeight: "500" },
  content: {
    gap: 16,
    padding: 20,
    paddingBottom: 40,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: "#ffffff",
  },
  grabber: {
    alignSelf: "center",
    width: 36,
    height: 5,
    marginTop: -12,
    borderRadius: 3,
    backgroundColor: "#d4d4d8",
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
