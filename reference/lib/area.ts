import type { ReactNode } from 'react';

/** One drawn case: a fixed box holding real mistri components. The Blood gallery draws the same id at the same size. */
export interface Cell {
  id: string;
  w: number;
  h: number;
  node: ReactNode;
  /** Drawn alone in a window of w by h: for a dialog, a menu, a drawer, anything that leaves its box. */
  solo?: boolean;
}

/** An element whose computed style the theme tables carry, by CSS selector under its area's page. */
export interface PartSpec {
  sel: string;
  /** Read this pseudo-element of it instead: '::before' or '::after'. */
  pseudo?: '::before' | '::after';
  /** Text that wraps: its face is cut with the line height in it. */
  prose?: boolean;
  /** Also record it hovered, pressed and focused. */
  states?: boolean;
  /** Force the state on this ancestor-or-other selector instead of the part itself: on every element it matches. */
  on?: string;
  /** The part holds the control instead of being it, as a field's box holds its input: focused means focus is inside. */
  within?: boolean;
}

export interface Area {
  name: string;
  cells: Cell[];
  parts: Record<string, string | PartSpec>;
}

export const cell = (id: string, w: number, h: number, node: ReactNode, solo = false): Cell => ({ id, w, h, node, solo });
/** A part with hover, press and focus recorded. */
export const live = (sel: string, more: Partial<PartSpec> = {}): PartSpec => ({ sel, states: true, ...more });
/** A part whose text wraps. */
export const prose = (sel: string, more: Partial<PartSpec> = {}): PartSpec => ({ sel, prose: true, ...more });
export const before = (sel: string, more: Partial<PartSpec> = {}): PartSpec => ({ sel, pseudo: '::before', ...more });
export const after = (sel: string, more: Partial<PartSpec> = {}): PartSpec => ({ sel, pseudo: '::after', ...more });
export const area = (a: Area): Area => a;
