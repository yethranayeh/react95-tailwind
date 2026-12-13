// The fixed layout both fixtures render into. Plain data, no React.
//
// One 800x600 document per side, one 4x5 grid of 200x120 cells per stage, one cell
// per case. The same geometry on both sides is what makes a per-cell screenshot
// comparable.

export const STAGE = { width: 800, height: 600 };

export const GRID = {
  columns: 4,
  rows: 5,
  cellWidth: 200,
  cellHeight: 120,
  padding: 16,
};

// Index 0 is the top-left cell, index 3 the top-right, index 4 the second row left.
export function cellStyle(index) {
  const column = index % GRID.columns;
  const row = Math.floor(index / GRID.columns);
  return {
    position: 'absolute',
    left: `${column * GRID.cellWidth}px`,
    top: `${row * GRID.cellHeight}px`,
    width: `${GRID.cellWidth}px`,
    height: `${GRID.cellHeight}px`,
    padding: `${GRID.padding}px`,
    boxSizing: 'border-box',
    overflow: 'hidden',
  };
}

export function stageStyle() {
  return {
    position: 'relative',
    width: `${STAGE.width}px`,
    height: `${STAGE.height}px`,
  };
}
