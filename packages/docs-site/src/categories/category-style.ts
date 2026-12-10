/** How one category looks: its label, a colour-blind-safe colour and an icon (an SVG path in a 24 by 24 box). */
export interface CategoryStyle {
  readonly label: string;
  readonly colour: string;
  readonly icon: string;
}
