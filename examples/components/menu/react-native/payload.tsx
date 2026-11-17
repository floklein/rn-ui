import {
  createMenuController,
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  type MenuItemState,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react-native/menu"
import { useRef, useState } from "react"
import {
  type HostInstance,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { useLog } from "../../../shared/react/log"

type File = { name: string; size: string }

const files: File[] = [
  { name: "Roadmap.pdf", size: "2.4 MB" },
  { name: "Budget.xlsx", size: "860 KB" },
  { name: "Team photo.jpg", size: "5.1 MB" },
]

function Example() {
  const [menu] = useState(() => createMenuController<File>())
  const opener = useRef<HostInstance>(null)
  const log = useLog()
  return (
    <View style={styles.stack}>
      <Pressable
        ref={opener}
        style={styles.button}
        onPress={async () => {
          const result = await menu.open({
            payload: files[0],
            anchor: opener.current as never,
          })
          log(`Closed with ${result.reason}`)
        }}
      >
        <Text>Open {files[0].name} Actions</Text>
      </Pressable>
      <View style={styles.list}>
        {files.map((file) => (
          <View key={file.name} style={styles.fileRow}>
            <Text style={styles.name}>{file.name}</Text>
            <Text style={styles.hint}>{file.size}</Text>
            <MenuTrigger
              controller={menu}
              payload={file}
              aria-label={`Actions for ${file.name}`}
              style={styles.more}
            >
              <Text aria-hidden style={styles.moreText}>
                ⋯
              </Text>
            </MenuTrigger>
          </View>
        ))}
      </View>
      <Menu
        controller={menu}
        onAction={(action) => log(`${action} ${menu.getPayload()?.name}`)}
      >
        <MenuContent align="end" style={styles.content}>
          {(state) => (
            <>
              <MenuGroup>
                <MenuGroupLabel style={styles.groupLabel}>
                  {(state.payload as File | undefined)?.name}
                </MenuGroupLabel>
                <MenuItem value="open" style={itemStyle}>
                  <Text style={styles.itemText}>Open</Text>
                </MenuItem>
                <MenuItem value="rename" style={itemStyle}>
                  <Text style={styles.itemText}>Rename</Text>
                </MenuItem>
                <MenuItem value="duplicate" style={itemStyle}>
                  <Text style={styles.itemText}>Duplicate</Text>
                </MenuItem>
              </MenuGroup>
              <MenuSeparator style={styles.separator} />
              <MenuItem value="delete" style={itemStyle}>
                <Text style={styles.itemText}>Delete</Text>
              </MenuItem>
            </>
          )}
        </MenuContent>
      </Menu>
    </View>
  )
}

const itemStyle = (state: MenuItemState, { pressed }: { pressed: boolean }) => [
  styles.item,
  (state.highlighted || pressed) && styles.highlighted,
  state.disabled && styles.disabled,
]

const styles = StyleSheet.create({
  button: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d4d4d8",
  },
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
  },
  hint: { fontSize: 13, color: "#71717a" },
  list: { gap: 2 },
  more: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  moreText: { fontSize: 18, color: "#52525b" },
  name: { flex: 1, fontSize: 16 },
  stack: { gap: 12, width: 300 },
  content: {
    minWidth: 200,
    padding: 4,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  disabled: { opacity: 0.4 },
  groupLabel: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    fontWeight: "500",
    color: "#71717a",
  },
  highlighted: { backgroundColor: "#f4f4f5" },
  item: { paddingHorizontal: 10, paddingVertical: 10, borderRadius: 8 },
  itemText: { fontSize: 16 },
  separator: { height: 1, marginVertical: 4, backgroundColor: "#e4e4e7" },
})

export { Example }
