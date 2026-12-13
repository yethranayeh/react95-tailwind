import type { SelectItemProps } from "@ui-sdk/core/select"
type Row = { id: string }
// @ts-expect-error a Row is not a string
const wrong: SelectItemProps = { value: { id: "a" } }
export { wrong }
