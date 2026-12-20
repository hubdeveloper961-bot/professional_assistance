/**
 * Exact-First Search Ranking Engine for NagaFile.
 * Guarantees exact tool, alias, and keyword hits (e.g., "letter" -> Pro Letters ?tab=letters)
 * always outrank parent-studio descriptions or sibling tools (e.g., CV Builder).
 */

import {
  STUDIOS,
  TOOL_REGISTRY,
  getLocalizedTool,
  type StudioMeta,
  type StudioSlug,
  type ToolRegistryItem,
} from "@/data/tools";
import type { AppLocale } from "@/src/i18n";
import { getCanonicalAliasesForTool, getCanonicalIdForTool, getToolHref } from "./toolRoutes";

export interface RankedSearchHit {
  type: "tool" | "studio";
  id: string;
  studio: StudioSlug;
  title: string;
  description: string;
  href: string;
  score: number;
  tool?: ToolRegistryItem;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function singularize(word: string): string {
  if (word.length > 3 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function hasWordBoundaryMatch(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  const hWords = haystack.split(" ");
  const nSing = singularize(needle);
  return hWords.some((w) => w === needle || singularize(w) === nSing || w.startsWith(needle));
}

function scoreTool(
  item: ToolRegistryItem,
  rawQuery: string,
  normQuery: string,
  queryTokens: string[],
  locale: AppLocale
): number {
  const loc = getLocalizedTool(item, locale);
  const titleNorm = normalizeText(loc.title);
  const enTitleNorm = normalizeText(item.title);
  const descNorm = normalizeText(loc.description);
  const idNorm = normalizeText(item.id);
  const canonicalIdNorm = normalizeText(getCanonicalIdForTool(item.id) ?? "");
  const aliases = [...getCanonicalAliasesForTool(item.id), ...item.keywords].map(normalizeText);
  const singularQuery = singularize(normQuery);

  let score = 0;

  // 1. Exact ID / Canonical ID / Title / Alias matches (highest priority)
  if (
    idNorm === normQuery ||
    (canonicalIdNorm && canonicalIdNorm === normQuery) ||
    titleNorm === normQuery ||
    enTitleNorm === normQuery
  ) {
    score += 1200;
  }
  if (aliases.some((a) => a === normQuery || (singularQuery.length >= 2 && a === singularQuery))) {
    score += 1050;
  }

  // 2. Prefix / Word-boundary hits on aliases or title
  if (titleNorm.startsWith(normQuery) || enTitleNorm.startsWith(normQuery)) {
    score += 650;
  } else if (hasWordBoundaryMatch(titleNorm, normQuery) || hasWordBoundaryMatch(enTitleNorm, normQuery)) {
    score += 560;
  }

  if (aliases.some((a) => a.startsWith(normQuery) || hasWordBoundaryMatch(a, normQuery))) {
    score += 480;
  }

  // 3. Phrase containment
  if (score === 0) {
    if (titleNorm.includes(normQuery) || enTitleNorm.includes(normQuery)) score += 320;
    else if (aliases.some((a) => a.includes(normQuery))) score += 220;
    else if (descNorm.includes(normQuery)) score += 90;
  } else if (descNorm.includes(normQuery)) {
    score += 40;
  }

  // 4. Multi-token coverage boost
  if (queryTokens.length > 1) {
    let matchedTokens = 0;
    for (const tok of queryTokens) {
      const tokSing = singularize(tok);
      const inTitle = hasWordBoundaryMatch(titleNorm, tok) || hasWordBoundaryMatch(enTitleNorm, tok);
      const inAlias = aliases.some((a) => a === tok || singularize(a) === tokSing || a.includes(tok));
      const inDesc = descNorm.includes(tok);
      if (inTitle) {
        score += 180;
        matchedTokens += 1;
      } else if (inAlias) {
        score += 140;
        matchedTokens += 1;
      } else if (inDesc) {
        score += 40;
        matchedTokens += 1;
      }
    }
    if (matchedTokens === queryTokens.length) {
      score += 240;
    }
  }

  // Small tie-breaker for exact raw match & popular tools
  if (score > 0 && item.popular) score += 15;
  if (score > 0 && rawQuery.length >= 2 && item.title.toLowerCase().includes(rawQuery)) score += 10;

  return score;
}

function scoreStudio(
  studio: StudioMeta,
  studioTitle: string,
  studioDesc: string,
  normQuery: string,
  queryTokens: string[]
): number {
  const titleNorm = normalizeText(studioTitle);
  const enTitleNorm = normalizeText(studio.title);
  const slugNorm = normalizeText(studio.slug);
  const descNorm = normalizeText(studioDesc);
  const keywords = studio.keywords.map(normalizeText);

  let score = 0;

  // Exact studio name or slug (e.g., "pdf", "design", "diagrams")
  if (slugNorm === normQuery || titleNorm === normQuery || enTitleNorm === normQuery) {
    score += 620;
  } else if (titleNorm.startsWith(normQuery) || enTitleNorm.startsWith(normQuery)) {
    score += 360;
  } else if (hasWordBoundaryMatch(titleNorm, normQuery) || hasWordBoundaryMatch(enTitleNorm, normQuery)) {
    score += 200;
  } else if (keywords.some((k) => k === normQuery)) {
    // Deliberately BELOW exact tool alias/title hits (1050/560) so sub-tools win over parent containers
    score += 110;
  } else if (keywords.some((k) => k.includes(normQuery)) || descNorm.includes(normQuery)) {
    score += 35;
  }

  if (queryTokens.length > 1 && score > 0) {
    const matched = queryTokens.filter(
      (tok) =>
        hasWordBoundaryMatch(titleNorm, tok) ||
        keywords.some((k) => k.includes(tok)) ||
        descNorm.includes(tok)
    ).length;
    if (matched === queryTokens.length) score += 50;
  }

  return score;
}

/**
 * Unified exact-first search across all NagaFile tools and 13 studios.
 * Always returns canonical deep links via getToolHref().
 */
export function searchNagaFile(
  query: string,
  locale: AppLocale,
  localizedStudios?: Record<StudioSlug, { title: string; short: string }>,
  limit = 12
): RankedSearchHit[] {
  const rawQuery = query.trim().toLowerCase();
  const normQuery = normalizeText(rawQuery);
  if (!normQuery) return [];
  const queryTokens = normQuery.split(" ").filter(Boolean);

  const hits: RankedSearchHit[] = [];

  for (const item of TOOL_REGISTRY) {
    const score = scoreTool(item, rawQuery, normQuery, queryTokens, locale);
    if (score > 0) {
      const loc = getLocalizedTool(item, locale);
      hits.push({
        type: "tool",
        id: item.id,
        studio: item.studio,
        title: loc.title,
        description: loc.description,
        href: getToolHref(item),
        score,
        tool: item,
      });
    }
  }

  for (const s of STUDIOS) {
    const title = localizedStudios?.[s.slug]?.title ?? s.title;
    const short = localizedStudios?.[s.slug]?.short ?? s.shortDesc;
    const score = scoreStudio(s, title, `${short} ${s.description}`, normQuery, queryTokens);
    if (score > 0) {
      hits.push({
        type: "studio",
        id: `studio-${s.slug}`,
        studio: s.slug,
        title,
        description: short,
        href: `/studio/${s.slug}`,
        score,
      });
    }
  }

  hits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    // Prefer specific tool over generic parent studio on exact ties
    if (a.type !== b.type) return a.type === "tool" ? -1 : 1;
    return a.title.localeCompare(b.title);
  });

  return hits.slice(0, limit);
}

/**
 * Exact-first ranked filter specifically for ToolRegistryItem arrays (e.g., AllToolsDirectory).
 */
export function rankToolsByQuery(
  query: string,
  locale: AppLocale,
  tools: ToolRegistryItem[] = TOOL_REGISTRY
): ToolRegistryItem[] {
  const rawQuery = query.trim().toLowerCase();
  const normQuery = normalizeText(rawQuery);
  if (!normQuery) return tools;
  const queryTokens = normQuery.split(" ").filter(Boolean);

  return tools
    .map((item) => ({
      item,
      score: scoreTool(item, rawQuery, normQuery, queryTokens, locale),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.item.title.localeCompare(b.item.title);
    })
    .map((entry) => entry.item);
}
