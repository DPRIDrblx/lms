import {
  Subtopic,
  Topic,
  Subject,
  EducationLevel,
  CURRICULUM_OPTIONS,
} from "./topics/types";
import { BASE_TUTORING_TOPICS } from "./topics/base-topics";
import { SD_EXTRA_SUBJECTS } from "./topics/sd-extra";
import { SMP_EXTRA_SUBJECTS } from "./topics/smp-extra";
import { SMA_EXTRA_SUBJECTS } from "./topics/sma-extra";
import { SPECIAL_CURRICULA_LEVELS } from "./topics/curricula-special";

export type { Subtopic, Topic, Subject, EducationLevel };
export { CURRICULUM_OPTIONS };

function mergeExtraSubjects(
  baseLevels: EducationLevel[],
  extraMaps: Record<string, Subject[]>[]
): EducationLevel[] {
  return baseLevels.map((lvl) => {
    const clonedSubjects: Subject[] = lvl.subjects.map((sub) => ({
      ...sub,
      topics: sub.topics.map((t) => ({ ...t, subtopics: [...t.subtopics] })),
    }));

    for (const extraMap of extraMaps) {
      const additions = extraMap[lvl.level];
      if (!additions) continue;

      for (const addSub of additions) {
        const existing = clonedSubjects.find((s) => s.name === addSub.name);
        if (existing) {
          for (const topic of addSub.topics) {
            if (!existing.topics.some((t) => t.name === topic.name)) {
              existing.topics.push({
                ...topic,
                subtopics: [...topic.subtopics],
              });
            }
          }
        } else {
          clonedSubjects.push({
            ...addSub,
            topics: addSub.topics.map((t) => ({
              ...t,
              subtopics: [...t.subtopics],
            })),
          });
        }
      }
    }

    return {
      ...lvl,
      curriculum: lvl.curriculum || "Kurikulum Merdeka & K13",
      subjects: clonedSubjects,
    };
  });
}

export const TUTORING_TOPICS: EducationLevel[] = [
  ...mergeExtraSubjects(BASE_TUTORING_TOPICS, [
    SD_EXTRA_SUBJECTS,
    SMP_EXTRA_SUBJECTS,
    SMA_EXTRA_SUBJECTS,
  ]),
  ...SPECIAL_CURRICULA_LEVELS,
];

export const SUBJECT_OPTIONS: string[] = Array.from(
  new Set(TUTORING_TOPICS.flatMap((lvl) => lvl.subjects.map((sub) => sub.name)))
).sort((a, b) => a.localeCompare(b, "id"));

function matchesCurriculum(
  itemCurriculum: string | undefined,
  levelCurriculum: string | undefined,
  filter: string
): boolean {
  if (!filter || filter === "Semua Kurikulum") return true;
  const f = filter.toLowerCase();
  const c1 = (itemCurriculum || "").toLowerCase();
  const c2 = (levelCurriculum || "").toLowerCase();

  if (f.includes("merdeka")) {
    return (
      c1.includes("merdeka") ||
      c2.includes("merdeka") ||
      (!c1 &&
        !c2.includes("cambridge") &&
        !c2.includes("ib") &&
        !c2.includes("utbk") &&
        !c2.includes("olimpiade"))
    );
  }
  if (f.includes("2013") || f.includes("k13")) {
    return (
      c1.includes("2013") ||
      c1.includes("k13") ||
      c2.includes("2013") ||
      c2.includes("k13") ||
      c2.includes("sd") ||
      c2.includes("smp") ||
      c2.includes("sma")
    );
  }
  return c1.includes(f) || c2.includes(f);
}

export function filterLevelsByCurriculum(curriculum: string): EducationLevel[] {
  if (!curriculum || curriculum === "Semua Kurikulum") return TUTORING_TOPICS;

  const filtered: EducationLevel[] = [];
  for (const lvl of TUTORING_TOPICS) {
    const subjects = lvl.subjects
      .map((sub) => {
        const subMatches = matchesCurriculum(
          sub.curriculum,
          lvl.curriculum,
          curriculum
        );
        const matchingTopics = sub.topics.filter((t) =>
          matchesCurriculum(
            t.curriculum || sub.curriculum,
            lvl.curriculum,
            curriculum
          )
        );
        if (matchingTopics.length > 0) {
          return { ...sub, topics: matchingTopics };
        }
        if (subMatches) {
          return sub;
        }
        return null;
      })
      .filter((s): s is Subject => s !== null);

    if (subjects.length > 0) {
      filtered.push({ ...lvl, subjects });
    }
  }
  return filtered;
}

export function findTopicInCatalog(
  topicName: string
): { level: string; subject: string; topic: Topic } | null {
  const normalized = (topicName || "").trim().toLowerCase();
  if (!normalized) return null;

  for (const lvl of TUTORING_TOPICS) {
    for (const sub of lvl.subjects) {
      for (const topic of sub.topics) {
        if (topic.name.toLowerCase() === normalized) {
          return { level: lvl.level, subject: sub.name, topic };
        }
      }
    }
  }
  return null;
}

export interface CatalogSearchResult {
  level: string;
  subject: string;
  topic: Topic;
  matchedSubtopic?: string;
  curriculum?: string;
}

export function searchTutoringCatalog(
  query: string,
  curriculumFilter = "Semua Kurikulum",
  limit = 20
): CatalogSearchResult[] {
  const q = (query || "").trim().toLowerCase();
  if (!q) return [];

  const levels = filterLevelsByCurriculum(curriculumFilter);
  const results: CatalogSearchResult[] = [];

  for (const lvl of levels) {
    for (const sub of lvl.subjects) {
      for (const topic of sub.topics) {
        const haystackBase = `${lvl.level} ${sub.name} ${topic.name}`.toLowerCase();
        const matchedSubtopic = topic.subtopics.find((st) =>
          st.toLowerCase().includes(q)
        );

        if (haystackBase.includes(q) || matchedSubtopic) {
          results.push({
            level: lvl.level,
            subject: sub.name,
            topic,
            matchedSubtopic,
            curriculum: topic.curriculum || sub.curriculum || lvl.curriculum,
          });
          if (results.length >= limit) return results;
        }
      }
    }
  }

  return results;
}
