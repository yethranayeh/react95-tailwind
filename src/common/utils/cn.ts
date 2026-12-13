import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// The w95 border classes are project-specific, not Tailwind utilities: tailwind-merge
// misreads `border-w95` as a border width and the bevels as border colours. Registering
// them separately keeps the width independent of a bevel, lets bevels override each other
// (so a consumer's className wins over the component's variant), and leaves real colour
// utilities such as `border-red-500` free to coexist.
const twMerge = extendTailwindMerge<
  'w95-border-width' | 'w95-border-bevel' | 'w95-button-bevel'
>({
  extend: {
    classGroups: {
      'w95-border-width': ['border-w95'],
      'w95-button-bevel': [
        'button-bevel-raised',
        'button-bevel-window',
        'button-bevel-sunken',
        'button-bevel-window-invert',
      ],
      'w95-border-bevel': [
        'border-raised',
        'border-sunken',
        'border-thin-raised',
        'border-thin-sunken',
        'border-field',
        'border-field-invert',
        'border-grouping',
        'border-grouping-invert',
        'border-status',
        'border-status-invert',
        'border-window',
        'border-window-invert',
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
