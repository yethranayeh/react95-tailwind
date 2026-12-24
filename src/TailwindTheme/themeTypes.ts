import type { Color, Theme } from '../types';

// Two reference themes, coldGray and lilacRoseDark, carry an undeclared
// `background` value. It is preserved in the generated CSS but is not part of
// the public `Theme` contract, so the source type widens it as optional here.
export type ThemeData = Theme & { background?: Color };
