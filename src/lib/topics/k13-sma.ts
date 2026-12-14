import { EducationLevel } from "./types";
import { K13_SMA_10_SUBJECTS } from "./k13-sma-10";
import { K13_SMA_11_SUBJECTS } from "./k13-sma-11";
import { K13_SMA_12_SUBJECTS } from "./k13-sma-12";

const C = "Kurikulum 2013 (K13)";

export const K13_SMA: EducationLevel[] = [
  { level: "Kelas 10 SMA (K13 Revisi)", curriculum: C, subjects: K13_SMA_10_SUBJECTS },
  { level: "Kelas 11 SMA (K13 Revisi)", curriculum: C, subjects: K13_SMA_11_SUBJECTS },
  { level: "Kelas 12 SMA (K13 Revisi)", curriculum: C, subjects: K13_SMA_12_SUBJECTS },
];
