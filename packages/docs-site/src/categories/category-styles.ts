import type { CategoryStyle } from './category-style.ts';
import type { PackageCategory } from './package-category.ts';

/** The look of every category; the key order is the order of the lanes, the sidebar groups and the gantt sections. */
export const categoryStyles: Readonly<Record<PackageCategory, CategoryStyle>> = {
  kernel: { label: 'Kernel', colour: '#0072B2', icon: 'M12 2 21 7v10l-9 5-9-5V7z' },
  storage: { label: 'Storage', colour: '#E69F00', icon: 'M4 4h16v16H4z' },
  'runtime-services': {
    label: 'Runtime services',
    colour: '#009E73',
    icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z',
  },
  transports: { label: 'Transports', colour: '#CC79A7', icon: 'M12 2 22 12 12 22 2 12z' },
  modules: { label: 'Modules', colour: '#D55E00', icon: 'M12 3 22 20H2z' },
  'clients-and-tooling': {
    label: 'Clients and tooling',
    colour: '#56B4E9',
    icon: 'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z',
  },
};
