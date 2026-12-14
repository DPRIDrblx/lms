export type Subtopic = string;

export interface Topic {
  name: string;
  subtopics: Subtopic[];
  curriculum?: string;
}

export interface Subject {
  name: string;
  topics: Topic[];
  curriculum?: string;
}

export interface EducationLevel {
  level: string;
  subjects: Subject[];
  curriculum?: string;
}

export const CURRICULUM_OPTIONS = [
  "Kurikulum Merdeka",
  "Kurikulum 2013 (K13)",
  "Cambridge International",
  "IB (International Baccalaureate)",
  "Madrasah / Pesantren (Kemenag)",
  "UTBK-SNBT & Seleksi PTN",
  "Olimpiade & Kompetisi",
  "Bahasa & Keterampilan",
  "Semua Kurikulum",
] as const;

export type CurriculumOption = (typeof CURRICULUM_OPTIONS)[number];

export function t(name: string, subtopics: Subtopic[], curriculum?: string): Topic {
  return curriculum ? { name, subtopics, curriculum } : { name, subtopics };
}
