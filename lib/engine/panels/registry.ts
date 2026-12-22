import type { PanelId } from "../types";
import { attendance } from "./attendance";
import { exam } from "./exam";
import { lab } from "./lab";
import { math } from "./math";
import { phone } from "./phone";
import type { PanelSpec } from "./spec";
import { writing } from "./writing";

/** Every playable mini-game. Add a new one here after writing its spec file. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each spec owns its own task type
const SPECS: Partial<Record<PanelId, PanelSpec<any>>> = {
  attendance,
  writing,
  math,
  phone,
  lab,
  exam,
};

/** Panels that levels already use but are not built yet. Shrink this list as they land. */
export const NOT_BUILT_YET: PanelId[] = [];

export function isBuilt(id: PanelId): boolean {
  return SPECS[id] !== undefined;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getPanelSpec(id: PanelId): PanelSpec<any> {
  const spec = SPECS[id];
  if (!spec) throw new Error(`Panel "${id}" is not built yet`);
  return spec;
}
