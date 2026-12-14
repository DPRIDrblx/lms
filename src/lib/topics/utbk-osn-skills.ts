import { EducationLevel } from "./types";
import { UTBK_LEVELS } from "./utbk-levels";
import { OSN_LEVELS } from "./osn-levels";
import { SKILLS_LEVELS } from "./skills-levels";

export const UTBK_OSN_SKILLS_LEVELS: EducationLevel[] = [
  ...UTBK_LEVELS,
  ...OSN_LEVELS,
  ...SKILLS_LEVELS,
];
