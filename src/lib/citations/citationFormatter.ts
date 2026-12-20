/**
 * Pure client-side academic citation & reference formatter (zero AI, zero backend).
 * Supports APA 7th, APA 6th, MLA 9th, Chicago (Notes & Author-Date), Harvard, and IEEE.
 * Exports BibTeX, RIS, JSON, and sorted plain-text / HTML bibliographies.
 */

export type CitationStyleId =
  | "apa7"
  | "apa6"
  | "mla9"
  | "chicago-notes"
  | "chicago-author"
  | "harvard"
  | "ieee";

export type CitationSourceType =
  | "book"
  | "chapter"
  | "journal"
  | "website"
  | "thesis"
  | "report"
  | "conference"
  | "legal";

export interface CitationAuthor {
  first: string;
  last: string;
}

export interface CitationSource {
  id: string;
  type: CitationSourceType;
  authors: CitationAuthor[];
  year: string;
  title: string;
  containerTitle?: string; // Journal, Book title (for chapter), Conference, Website name
  editors?: string;
  publisher?: string;
  location?: string;
  edition?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  doi?: string;
  url?: string;
  accessDate?: string;
  institution?: string; // Thesis university / gov agency
  degree?: string; // e.g., Doctoral dissertation, Master's thesis
  reportNumber?: string;
  jurisdiction?: string; // Legal doc jurisdiction / court
  locator?: string; // optional page number for in-text citation
}

export interface CitationProject {
  id: string;
  name: string;
  defaultStyle: CitationStyleId;
  sources: CitationSource[];
  updatedAt: string;
}

export const CITATION_STYLES: Array<{ id: CitationStyleId; label: string; shortLabel: string }> = [
  { id: "apa7", label: "APA 7th Edition", shortLabel: "APA 7" },
  { id: "apa6", label: "APA 6th Edition", shortLabel: "APA 6" },
  { id: "mla9", label: "MLA 9th Edition", shortLabel: "MLA 9" },
  { id: "chicago-author", label: "Chicago (Author-Date)", shortLabel: "Chicago AD" },
  { id: "chicago-notes", label: "Chicago (Notes & Bib.)", shortLabel: "Chicago NB" },
  { id: "harvard", label: "Harvard", shortLabel: "Harvard" },
  { id: "ieee", label: "IEEE (Numeric)", shortLabel: "IEEE" },
];

export const CITATION_SOURCE_TYPES: Array<{ id: CitationSourceType; label: string }> = [
  { id: "book", label: "Book" },
  { id: "chapter", label: "Edited Book Chapter" },
  { id: "journal", label: "Journal Article" },
  { id: "website", label: "Website / URL" },
  { id: "thesis", label: "Thesis / Dissertation" },
  { id: "report", label: "Government / Institutional Report" },
  { id: "conference", label: "Conference Paper" },
  { id: "legal", label: "Legal / Policy Document" },
];

function initials(first: string): string {
  return first
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => `${part[0]?.toUpperCase() ?? ""}.`)
    .join(" ");
}

function clean(s?: string): string {
  return (s ?? "").trim();
}

function ensurePeriod(s: string): string {
  const t = s.trim();
  if (!t) return "";
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function formatAuthorsApa(authors: CitationAuthor[], isApa6: boolean): string {
  const valid = authors.filter((a) => clean(a.last) || clean(a.first));
  if (valid.length === 0) return "";
  const fmt = (a: CitationAuthor) =>
    clean(a.first) ? `${clean(a.last)}, ${initials(a.first)}` : clean(a.last);

  if (valid.length === 1) return fmt(valid[0]);
  if (valid.length === 2) return `${fmt(valid[0])}, & ${fmt(valid[1])}`;
  const maxShow = isApa6 ? 7 : 20;
  if (valid.length <= maxShow) {
    return `${valid.slice(0, -1).map(fmt).join(", ")}, & ${fmt(valid[valid.length - 1])}`;
  }
  return `${valid.slice(0, isApa6 ? 6 : 19).map(fmt).join(", ")}, . . . ${fmt(valid[valid.length - 1])}`;
}

function formatAuthorsMla(authors: CitationAuthor[]): string {
  const valid = authors.filter((a) => clean(a.last) || clean(a.first));
  if (valid.length === 0) return "";
  const first = clean(valid[0].first)
    ? `${clean(valid[0].last)}, ${clean(valid[0].first)}`
    : clean(valid[0].last);
  if (valid.length === 1) return first;
  if (valid.length === 2) {
    const second = [clean(valid[1].first), clean(valid[1].last)].filter(Boolean).join(" ");
    return `${first}, and ${second}`;
  }
  return `${first}, et al.`;
}

function formatAuthorsIeee(authors: CitationAuthor[]): string {
  const valid = authors.filter((a) => clean(a.last) || clean(a.first));
  if (valid.length === 0) return "";
  const fmt = (a: CitationAuthor) =>
    clean(a.first) ? `${initials(a.first)} ${clean(a.last)}` : clean(a.last);
  if (valid.length === 1) return fmt(valid[0]);
  if (valid.length === 2) return `${fmt(valid[0])} and ${fmt(valid[1])}`;
  if (valid.length > 6) return `${fmt(valid[0])} et al.`;
  return `${valid.slice(0, -1).map(fmt).join(", ")}, and ${fmt(valid[valid.length - 1])}`;
}

function formatAuthorsHarvard(authors: CitationAuthor[]): string {
  const valid = authors.filter((a) => clean(a.last) || clean(a.first));
  if (valid.length === 0) return "";
  const fmt = (a: CitationAuthor) =>
    clean(a.first) ? `${clean(a.last)}, ${initials(a.first)}` : clean(a.last);
  if (valid.length === 1) return fmt(valid[0]);
  if (valid.length === 2) return `${fmt(valid[0])} and ${fmt(valid[1])}`;
  return `${valid.slice(0, -1).map(fmt).join(", ")} and ${fmt(valid[valid.length - 1])}`;
}

function formatAuthorsChicago(authors: CitationAuthor[]): string {
  const valid = authors.filter((a) => clean(a.last) || clean(a.first));
  if (valid.length === 0) return "";
  const first = clean(valid[0].first)
    ? `${clean(valid[0].last)}, ${clean(valid[0].first)}`
    : clean(valid[0].last);
  if (valid.length === 1) return first;
  const rest = valid
    .slice(1)
    .map((a) => [clean(a.first), clean(a.last)].filter(Boolean).join(" "));
  if (rest.length === 1) return `${first}, and ${rest[0]}`;
  return `${first}, ${rest.slice(0, -1).join(", ")}, and ${rest[rest.length - 1]}`;
}

function doiLink(doi?: string): string {
  const d = clean(doi);
  if (!d) return "";
  if (d.startsWith("http")) return d;
  return `https://doi.org/${d.replace(/^doi:\s*/i, "")}`;
}

export function formatInTextCitation(
  source: CitationSource,
  style: CitationStyleId,
  indexNumber = 1
): string {
  const valid = source.authors.filter((a) => clean(a.last) || clean(a.first));
  const yr = clean(source.year) || "n.d.";
  const loc = clean(source.locator);

  if (style === "ieee") {
    return loc ? `[${indexNumber}, p. ${loc}]` : `[${indexNumber}]`;
  }

  let authorShort = clean(source.title).slice(0, 24) || "Untitled";
  if (valid.length === 1) {
    authorShort = clean(valid[0].last) || clean(valid[0].first);
  } else if (valid.length === 2) {
    const a1 = clean(valid[0].last) || clean(valid[0].first);
    const a2 = clean(valid[1].last) || clean(valid[1].first);
    authorShort = style === "apa7" || style === "apa6" ? `${a1} & ${a2}` : `${a1} and ${a2}`;
  } else if (valid.length >= 3) {
    authorShort = `${clean(valid[0].last) || clean(valid[0].first)} et al.`;
  }

  if (style === "mla9") {
    return loc ? `(${authorShort} ${loc})` : `(${authorShort})`;
  }
  if (style === "chicago-notes") {
    return `${indexNumber}. ${authorShort}, *${clean(source.title)}* (${yr})${loc ? `, ${loc}` : ""}.`;
  }
  if (style === "harvard") {
    return loc ? `(${authorShort}, ${yr}, p. ${loc})` : `(${authorShort}, ${yr})`;
  }
  if (style === "chicago-author") {
    return loc ? `(${authorShort} ${yr}, ${loc})` : `(${authorShort} ${yr})`;
  }
  // APA 7 / APA 6
  return loc ? `(${authorShort}, ${yr}, p. ${loc})` : `(${authorShort}, ${yr})`;
}

export function formatReferenceEntry(
  source: CitationSource,
  style: CitationStyleId,
  indexNumber = 1
): string {
  const yr = clean(source.year) || "n.d.";
  const title = clean(source.title) || "Untitled";
  const container = clean(source.containerTitle);
  const pub = clean(source.publisher);
  const loc = clean(source.location);
  const vol = clean(source.volume);
  const iss = clean(source.issue);
  const pages = clean(source.pages);
  const ed = clean(source.edition);
  const doi = doiLink(source.doi);
  const url = clean(source.url);
  const access = clean(source.accessDate);
  const inst = clean(source.institution);
  const deg = clean(source.degree);
  const repNo = clean(source.reportNumber);
  const editors = clean(source.editors);
  const juris = clean(source.jurisdiction);

  if (style === "apa7" || style === "apa6") {
    const isApa6 = style === "apa6";
    const auth = formatAuthorsApa(source.authors, isApa6) || inst || "Anonymous";
    const pubPart = isApa6 && loc && pub ? `${loc}: ${pub}` : pub || inst;
    const linkPart = doi
      ? doi
      : url
        ? isApa6 && access
          ? `Retrieved ${access}, from ${url}`
          : url
        : "";
    const head = `${ensurePeriod(auth)} (${yr}). `;

    switch (source.type) {
      case "journal": {
        const volIss = vol ? (iss ? `${vol}(${iss})` : vol) : "";
        return `${head}${ensurePeriod(title)} ${container}${volIss ? `, ${volIss}` : ""}${pages ? `, ${pages}` : ""}.${linkPart ? ` ${linkPart}` : ""}`;
      }
      case "chapter":
        return `${head}${ensurePeriod(title)} In ${editors ? `${editors} (Ed.), ` : ""}${container}${pages ? ` (pp. ${pages})` : ""}. ${ensurePeriod(pubPart)}${linkPart ? ` ${linkPart}` : ""}`.trim();
      case "website":
        return `${head}${ensurePeriod(title)} ${container ? `${ensurePeriod(container)} ` : ""}${!isApa6 && access ? `Retrieved ${access}, from ` : ""}${url || doi}`.trim();
      case "thesis":
        return `${head}${title} [${deg || "Thesis"}${inst ? `, ${inst}` : ""}].${linkPart ? ` ${linkPart}` : ""}`;
      case "report":
        return `${head}${title}${repNo ? ` (Report No. ${repNo})` : ""}. ${ensurePeriod(pubPart)}${linkPart ? ` ${linkPart}` : ""}`.trim();
      case "conference":
        return `${head}${ensurePeriod(title)} In ${container || "Conference Proceedings"}${pages ? ` (pp. ${pages})` : ""}. ${ensurePeriod(pubPart)}${linkPart ? ` ${linkPart}` : ""}`.trim();
      case "legal":
        return `${ensurePeriod(title)} (${yr}). ${juris ? `${ensurePeriod(juris)} ` : ""}${linkPart}`.trim();
      default:
        return `${head}${title}${ed ? ` (${ed} ed.)` : ""}. ${ensurePeriod(pubPart)}${linkPart ? ` ${linkPart}` : ""}`.trim();
    }
  }

  if (style === "mla9") {
    const auth = formatAuthorsMla(source.authors);
    const prefix = auth ? `${ensurePeriod(auth)} ` : "";
    const link = doi || url;
    switch (source.type) {
      case "journal":
        return `${prefix}"${ensurePeriod(title)}" ${container}${vol ? `, vol. ${vol}` : ""}${iss ? `, no. ${iss}` : ""}, ${yr}${pages ? `, pp. ${pages}` : ""}.${link ? ` ${link}.` : ""}`;
      case "chapter":
        return `${prefix}"${ensurePeriod(title)}" ${container}${editors ? `, edited by ${editors}` : ""}, ${pub || inst}, ${yr}${pages ? `, pp. ${pages}` : ""}.`;
      case "website":
        return `${prefix}"${ensurePeriod(title)}" ${container ? `${container}, ` : ""}${yr}${url ? `, ${url}` : ""}${access ? `. Accessed ${access}.` : "."}`;
      case "thesis":
        return `${prefix}${ensurePeriod(title)} ${yr}. ${inst}${deg ? `, ${deg}` : ""}.`;
      case "conference":
        return `${prefix}"${ensurePeriod(title)}" ${container || "Proceedings"}, ${yr}${pages ? `, pp. ${pages}` : ""}.`;
      default:
        return `${prefix}${ensurePeriod(title)} ${ed ? `${ed} ed., ` : ""}${pub || inst ? `${pub || inst}, ` : ""}${yr}.${link ? ` ${link}.` : ""}`;
    }
  }

  if (style === "ieee") {
    const auth = formatAuthorsIeee(source.authors) || inst || "Anonymous";
    switch (source.type) {
      case "journal":
        return `[${indexNumber}] ${auth}, "${title}," ${container}${vol ? `, vol. ${vol}` : ""}${iss ? `, no. ${iss}` : ""}${pages ? `, pp. ${pages}` : ""}, ${yr}.${doi ? ` doi: ${clean(source.doi)}.` : ""}`;
      case "conference":
        return `[${indexNumber}] ${auth}, "${title}," in ${container || "Proc."}${pages ? `, pp. ${pages}` : ""}, ${yr}.`;
      case "website":
        return `[${indexNumber}] ${auth}, "${title}," ${container ? `${container}, ` : ""}${yr}. [Online]. Available: ${url || doi}.${access ? ` [Accessed: ${access}].` : ""}`;
      case "thesis":
        return `[${indexNumber}] ${auth}, "${title}," ${deg || "M.S. thesis"}, ${inst}, ${yr}.`;
      case "report":
        return `[${indexNumber}] ${auth}, "${title}," ${inst || pub}${repNo ? `, Tech. Rep. ${repNo}` : ""}, ${yr}.`;
      default:
        return `[${indexNumber}] ${auth}, ${title}${ed ? `, ${ed} ed.` : ""}. ${loc ? `${loc}: ` : ""}${pub || inst}, ${yr}.`;
    }
  }

  if (style === "harvard") {
    const auth = formatAuthorsHarvard(source.authors) || inst || "Anon.";
    switch (source.type) {
      case "journal":
        return `${auth} (${yr}) '${title}', ${container}${vol ? `, ${vol}` : ""}${iss ? `(${iss})` : ""}${pages ? `, pp. ${pages}` : ""}.${doi ? ` doi: ${clean(source.doi)}.` : ""}`;
      case "website":
        return `${auth} (${yr}) ${title}. Available at: ${url || doi}${access ? ` (Accessed: ${access})` : ""}.`;
      case "chapter":
        return `${auth} (${yr}) '${title}', in ${editors ? `${editors} (ed.) ` : ""}${container}. ${loc ? `${loc}: ` : ""}${pub || inst}${pages ? `, pp. ${pages}` : ""}.`;
      case "thesis":
        return `${auth} (${yr}) ${title}. ${deg || "Thesis"}. ${inst}.`;
      default:
        return `${auth} (${yr}) ${title}${ed ? `. ${ed} edn` : ""}. ${loc ? `${loc}: ` : ""}${pub || inst}.`;
    }
  }

  // Chicago (Notes & Author-Date)
  const auth = formatAuthorsChicago(source.authors) || inst || "Anonymous";
  if (style === "chicago-notes") {
    switch (source.type) {
      case "journal":
        return `${ensurePeriod(auth)} "${ensurePeriod(title)}" ${container}${vol ? ` ${vol}` : ""}${iss ? `, no. ${iss}` : ""} (${yr})${pages ? `: ${pages}` : ""}.${doi ? ` ${doi}.` : ""}`;
      case "website":
        return `${ensurePeriod(auth)} "${ensurePeriod(title)}" ${container ? `${ensurePeriod(container)} ` : ""}${access ? `Accessed ${access}. ` : ""}${url || doi}.`;
      default:
        return `${ensurePeriod(auth)} ${ensurePeriod(title)} ${loc ? `${loc}: ` : ""}${pub || inst}, ${yr}.`;
    }
  }
  // Chicago Author-Date
  switch (source.type) {
    case "journal":
      return `${ensurePeriod(auth)} ${yr}. "${ensurePeriod(title)}" ${container}${vol ? ` ${vol}` : ""}${iss ? ` (${iss})` : ""}${pages ? `: ${pages}` : ""}.${doi ? ` ${doi}.` : ""}`;
    case "website":
      return `${ensurePeriod(auth)} ${yr}. "${ensurePeriod(title)}" ${container ? `${ensurePeriod(container)} ` : ""}${url || doi}.`;
    default:
      return `${ensurePeriod(auth)} ${yr}. ${ensurePeriod(title)} ${loc ? `${loc}: ` : ""}${pub || inst}.`;
  }
}

export function sortSourcesForStyle(sources: CitationSource[], style: CitationStyleId): CitationSource[] {
  if (style === "ieee") return [...sources];
  return [...sources].sort((a, b) => {
    const ka = (a.authors[0]?.last || a.institution || a.title || "").toLowerCase();
    const kb = (b.authors[0]?.last || b.institution || b.title || "").toLowerCase();
    if (ka !== kb) return ka.localeCompare(kb);
    return (a.year || "").localeCompare(b.year || "");
  });
}

export function exportSourcesToBibtex(sources: CitationSource[]): string {
  const typeMap: Record<CitationSourceType, string> = {
    book: "book",
    chapter: "incollection",
    journal: "article",
    website: "misc",
    thesis: "phdthesis",
    report: "techreport",
    conference: "inproceedings",
    legal: "misc",
  };
  return sources
    .map((s, idx) => {
      const lead = (s.authors[0]?.last || "ref").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
      const key = `${lead}${s.year || "nd"}${idx + 1}`;
      const authors = s.authors
        .filter((a) => clean(a.last) || clean(a.first))
        .map((a) => (clean(a.first) ? `${clean(a.last)}, ${clean(a.first)}` : clean(a.last)))
        .join(" and ");
      const fields: Array<[string, string | undefined]> = [
        ["author", authors],
        ["title", s.title],
        ["year", s.year],
        ["journal", s.type === "journal" ? s.containerTitle : undefined],
        ["booktitle", s.type === "chapter" || s.type === "conference" ? s.containerTitle : undefined],
        ["publisher", s.publisher],
        ["address", s.location],
        ["institution", s.institution],
        ["volume", s.volume],
        ["number", s.issue],
        ["pages", s.pages],
        ["doi", s.doi],
        ["url", s.url],
      ];
      const body = fields
        .filter(([, v]) => clean(v))
        .map(([k, v]) => `  ${k} = {${clean(v)}}`)
        .join(",\n");
      return `@${typeMap[s.type]}{${key},\n${body}\n}`;
    })
    .join("\n\n");
}

export function exportSourcesToRis(sources: CitationSource[]): string {
  const typeMap: Record<CitationSourceType, string> = {
    book: "BOOK",
    chapter: "CHAP",
    journal: "JOUR",
    website: "ELEC",
    thesis: "THES",
    report: "RPRT",
    conference: "CONF",
    legal: "STAT",
  };
  return sources
    .map((s) => {
      const lines = [`TY  - ${typeMap[s.type]}`];
      s.authors
        .filter((a) => clean(a.last) || clean(a.first))
        .forEach((a) => lines.push(`AU  - ${clean(a.last)}${clean(a.first) ? `, ${clean(a.first)}` : ""}`));
      if (clean(s.title)) lines.push(`TI  - ${clean(s.title)}`);
      if (clean(s.year)) lines.push(`PY  - ${clean(s.year)}`);
      if (clean(s.containerTitle)) lines.push(`JO  - ${clean(s.containerTitle)}`);
      if (clean(s.publisher)) lines.push(`PB  - ${clean(s.publisher)}`);
      if (clean(s.volume)) lines.push(`VL  - ${clean(s.volume)}`);
      if (clean(s.issue)) lines.push(`IS  - ${clean(s.issue)}`);
      if (clean(s.pages)) lines.push(`SP  - ${clean(s.pages)}`);
      if (clean(s.doi)) lines.push(`DO  - ${clean(s.doi)}`);
      if (clean(s.url)) lines.push(`UR  - ${clean(s.url)}`);
      lines.push("ER  - ");
      return lines.join("\n");
    })
    .join("\n\n");
}

export function createSampleCitationProject(): CitationProject {
  return {
    id: "proj-default",
    name: "Research Paper Draft",
    defaultStyle: "apa7",
    updatedAt: new Date().toISOString(),
    sources: [
      {
        id: "src-1",
        type: "book",
        authors: [{ first: "Ian", last: "Sommerville" }],
        year: "2016",
        title: "Software Engineering",
        edition: "10th",
        publisher: "Pearson",
        location: "London",
        locator: "42",
      },
      {
        id: "src-2",
        type: "journal",
        authors: [
          { first: "Alan", last: "Dennis" },
          { first: "Barbara", last: "Wixom" },
          { first: "Roberta", last: "Roth" },
        ],
        year: "2022",
        title: "Structured Systems Analysis and Modeling in Practice",
        containerTitle: "Journal of Information Systems",
        volume: "18",
        issue: "3",
        pages: "112–129",
        doi: "10.1000/jis.2022.183",
      },
    ],
  };
}
