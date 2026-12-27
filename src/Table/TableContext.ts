import { createContext } from 'react';

export type TableContextValue = { dense: boolean; stickyHeader: boolean };

const TableContext = createContext<TableContextValue>({
  dense: false,
  stickyHeader: false
});

export default TableContext;
