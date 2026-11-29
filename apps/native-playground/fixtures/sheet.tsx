import "@ui-sdk/react-native/sheet"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react-native/dialog"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react-native/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react-native/select"
import { useState } from "react"
import { StyleSheet, Text, View } from "react-native"

const reason = (open: boolean, details: { reason: string }) =>
  `${open ? "open" : "closed"} by ${details.reason}`

function Fixture() {
  const [dialog, setDialog] = useState("closed")
  const [auto, setAuto] = useState("closed")
  const [popover, setPopover] = useState("closed")
  const [select, setSelect] = useState("closed")
  const [value, setValue] = useState<string | null>("apple")
  return (
    <View style={styles.screen}>
      <Text testID="dialog-readout">{dialog}</Text>
      <Text testID="auto-readout">{auto}</Text>
      <Text testID="popover-readout">{popover}</Text>
      <Text testID="select-readout">{`${select}, ${value}`}</Text>
      <Dialog
        presentation="sheet"
        onOpenChange={(open, details) => setDialog(reason(open, details))}
      >
        <DialogTrigger testID="open-dialog" style={styles.button}>
          <Text>Edit Profile</Text>
        </DialogTrigger>
        <DialogContent testID="dialog" style={styles.sheet}>
          <DialogTitle testID="dialog-title" style={styles.title}>
            Edit profile
          </DialogTitle>
          <Text>Make changes to your profile here.</Text>
          <DialogClose testID="close-dialog" style={styles.button}>
            <Text>Done</Text>
          </DialogClose>
        </DialogContent>
      </Dialog>
      <Dialog
        presentation="auto"
        onOpenChange={(open, details) => setAuto(reason(open, details))}
      >
        <DialogTrigger testID="open-auto" style={styles.button}>
          <Text>Share</Text>
        </DialogTrigger>
        <DialogContent testID="auto" style={styles.sheet}>
          <DialogTitle style={styles.title}>Share link</DialogTitle>
          <DialogClose testID="close-auto" style={styles.button}>
            <Text>Close</Text>
          </DialogClose>
        </DialogContent>
      </Dialog>
      <Popover
        presentation="sheet"
        onOpenChange={(open, details) => setPopover(reason(open, details))}
      >
        <PopoverTrigger testID="open-popover" style={styles.button}>
          <Text>Add Reminder</Text>
        </PopoverTrigger>
        <PopoverContent testID="popover" style={styles.sheet}>
          <PopoverTitle testID="popover-title" style={styles.title}>
            New reminder
          </PopoverTitle>
          <PopoverClose testID="close-popover" style={styles.button}>
            <Text>Save</Text>
          </PopoverClose>
        </PopoverContent>
      </Popover>
      <Select<string>
        presentation="sheet"
        value={value}
        onValueChange={setValue}
        onOpenChange={(open, details) => setSelect(reason(open, details))}
      >
        <SelectTrigger
          testID="open-select"
          aria-label="Fruit"
          style={styles.button}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent testID="select" style={styles.sheet}>
          {["apple", "banana", "cherry"].map((fruit) => (
            <SelectItem
              key={fruit}
              value={fruit}
              testID={`option-${fruit}`}
              style={styles.option}
            >
              <Text>{fruit}</Text>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { gap: 12, padding: 16 },
  button: {
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
  },
  sheet: {
    gap: 12,
    padding: 20,
    paddingBottom: 40,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: "#ffffff",
  },
  title: { fontSize: 17, fontWeight: "600" },
  option: { minHeight: 44, justifyContent: "center", paddingHorizontal: 8 },
})

export { Fixture }
