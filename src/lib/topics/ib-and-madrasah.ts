import { EducationLevel } from "./types";
import { IB_PYP_MYP_LEVELS } from "./ib-levels-pyp-myp";
import { IB_DP_LEVELS } from "./ib-levels-dp";
export { MADRASAH_LEVELS } from "./madrasah-levels";

export const IB_LEVELS: EducationLevel[] = [
  ...IB_PYP_MYP_LEVELS,
  ...IB_DP_LEVELS,
];
