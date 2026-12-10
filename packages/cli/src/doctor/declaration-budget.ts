/** The two limits of section 13.11 and the path prefixes exempt from them. */
export interface DeclarationBudget {
  readonly manifestBytes: number;
  readonly packageBytes: number;
  readonly exempt: readonly string[];
  /** Limits of single packages by path, each with the reason it differs from the default. */
  readonly overrides?: Readonly<
    Record<
      string,
      { readonly manifestBytes?: number; readonly packageBytes?: number; readonly reason: string }
    >
  >;
}

/** The two limits that apply to the module at `dir`: its override where it has one, else the defaults. */
export function limitsOf(
  budget: DeclarationBudget,
  dir: string,
): { readonly manifestBytes: number; readonly packageBytes: number } {
  const override = budget.overrides?.[dir];
  return {
    manifestBytes: override?.manifestBytes ?? budget.manifestBytes,
    packageBytes: override?.packageBytes ?? budget.packageBytes,
  };
}
