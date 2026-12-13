import type { ListData, SelectItemProps } from "@ui-sdk/core/select"

type Row = { id: string; name: string }

// Object values, through the generic.
const item: SelectItemProps<Row> = { value: { id: "a", name: "A" }, label: "A" }
const data: ListData<Row> = [{ value: { id: "a", name: "A" }, label: "A" }]

// A string is still the default.
const plain: SelectItemProps = { value: "react" }

// A number is allowed too.
const num: SelectItemProps<number> = { value: 1 }

export { item, data, plain, num }
