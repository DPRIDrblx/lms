import {
  Subtopic,
  Topic,
  Subject,
  EducationLevel,
  CURRICULUM_OPTIONS,
} from "./topics/types";
import { MERDEKA_SD_LOW } from "./topics/merdeka-sd-low";
import { MERDEKA_SD_MID } from "./topics/merdeka-sd-mid";
import { MERDEKA_SD_HIGH } from "./topics/merdeka-sd-high";
import { MERDEKA_SMP_7 } from "./topics/merdeka-smp-7";
import { MERDEKA_SMP_8 } from "./topics/merdeka-smp-8";
import { MERDEKA_SMP_9 } from "./topics/merdeka-smp-9";
import { MERDEKA_SMA_10 } from "./topics/merdeka-sma-10";
import { MERDEKA_SMA_11 } from "./topics/merdeka-sma-11";
import { MERDEKA_SMA_12 } from "./topics/merdeka-sma-12";
import { K13_SD } from "./topics/k13-sd";
import { K13_SMP } from "./topics/k13-smp";
import { K13_SMA } from "./topics/k13-sma";
import { CAMBRIDGE_LEVELS } from "./topics/cambridge";
import { IB_LEVELS, MADRASAH_LEVELS } from "./topics/ib-and-madrasah";
import { UTBK_OSN_SKILLS_LEVELS } from "./topics/utbk-osn-skills";

export type { Subtopic, Topic, Subject, EducationLevel };
export { CURRICULUM_OPTIONS };

export const TUTORING_TOPICS: EducationLevel[] = [
  ...MERDEKA_SD_LOW,
  ...MERDEKA_SD_MID,
  ...MERDEKA_SD_HIGH,
  ...MERDEKA_SMP_7,
  ...MERDEKA_SMP_8,
  ...MERDEKA_SMP_9,
  ...MERDEKA_SMA_10,
  ...MERDEKA_SMA_11,
  ...MERDEKA_SMA_12,
  ...K13_SD,
  ...K13_SMP,
  ...K13_SMA,
  ...CAMBRIDGE_LEVELS,
  ...IB_LEVELS,
  ...MADRASAH_LEVELS,
  ...UTBK_OSN_SKILLS_LEVELS,
];

export const SUBJECT_OPTIONS: string[] = Array.from(
  new Set(TUTORING_TOPICS.flatMap((lvl) => lvl.subjects.map((sub) => sub.name)))
).sort((a, b) => a.localeCompare(b, "id"));

function resolveCurriculum(
  topicCurriculum: string | undefined,
  subjectCurriculum: string | undefined,
  levelCurriculum: string | undefined
): string {
  return (topicCurriculum ?? subjectCurriculum ?? levelCurriculum ?? "").trim();
}

function matchesCurriculum(
  topicCurriculum: string | undefined,
  subjectCurriculum: string | undefined,
  levelCurriculum: string | undefined,
  filter: string
): boolean {
  const normalizedFilter = (filter || "").trim().toLowerCase();
  if (!normalizedFilter || normalizedFilter === "semua kurikulum") return true;

  const effective = resolveCurriculum(
    topicCurriculum,
    subjectCurriculum,
    levelCurriculum
  ).toLowerCase();
  return effective === normalizedFilter;
}

export function filterLevelsByCurriculum(curriculum: string): EducationLevel[] {
  const normalizedFilter = (curriculum || "").trim().toLowerCase();
  if (!normalizedFilter || normalizedFilter === "semua kurikulum") {
    return TUTORING_TOPICS;
  }

  const filtered: EducationLevel[] = [];
  for (const lvl of TUTORING_TOPICS) {
    const subjects = lvl.subjects
      .map((sub) => {
        const matchingTopics = sub.topics.filter((t) =>
          matchesCurriculum(t.curriculum, sub.curriculum, lvl.curriculum, curriculum)
        );
        if (matchingTopics.length > 0) {
          return { ...sub, topics: matchingTopics };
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
): { curriculum: string; level: string; subject: string; topic: Topic } | null {
  const normalized = (topicName || "").trim().toLowerCase();
  if (!normalized) return null;

  for (const lvl of TUTORING_TOPICS) {
    for (const sub of lvl.subjects) {
      for (const topic of sub.topics) {
        if (topic.name.toLowerCase() === normalized) {
          return {
            curriculum: resolveCurriculum(
              topic.curriculum,
              sub.curriculum,
              lvl.curriculum
            ),
            level: lvl.level,
            subject: sub.name,
            topic,
          };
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
            curriculum: resolveCurriculum(
              topic.curriculum,
              sub.curriculum,
              lvl.curriculum
            ),
          });
          if (results.length >= limit) return results;
        }
      }
    }
  }

  return results;
}

export const TOPIC_SEPARATOR = " | ";

export function parseTopics(raw?: string | null): string[] {
  if (!raw) return [];
  return String(raw)
    .split(/\s*\|\s*/)
    .map((t) => t.trim())
    .filter(Boolean);
}

export function serializeTopics(topics: string[]): string | null {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of topics) {
    const trimmed = (raw || "").trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
  }
  return cleaned.length > 0 ? cleaned.join(TOPIC_SEPARATOR) : null;
}

export function findSubtopicsForTopics(
  topicNames: string[]
): { topicName: string; subtopics: Subtopic[] }[] {
  const groups: { topicName: string; subtopics: Subtopic[] }[] = [];
  const seenTopics = new Set<string>();

  for (const name of topicNames) {
    const trimmed = (name || "").trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seenTopics.has(key)) continue;
    seenTopics.add(key);

    const found = findTopicInCatalog(trimmed);
    if (found && found.topic.subtopics.length > 0) {
      groups.push({
        topicName: found.topic.name,
        subtopics: found.topic.subtopics,
      });
    }
  }

  return groups;
}
