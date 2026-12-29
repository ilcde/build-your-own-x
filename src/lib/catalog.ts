export type Format = 'video' | 'pdf';

export type DifficultyLevel = 1 | 2 | 3 | 4;

export type DifficultyLabel =
  'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type DomainGroup =
  | 'Embedded'
  | 'Backend'
  | 'App & CLI'
  | 'Systems'
  | 'Compilers'
  | 'Graphics & Game'
  | 'AI & ML';

export const DOMAIN_ORDER: DomainGroup[] = [
  'Embedded',
  'Backend',
  'App & CLI',
  'Systems',
  'Compilers',
  'Graphics & Game',
  'AI & ML',
];

export const DIFFICULTY_LABELS: Record<DifficultyLevel, DifficultyLabel> = {
  1: 'Beginner',
  2: 'Intermediate',
  3: 'Advanced',
  4: 'Expert',
};

export type ProjectPrep = {
  math: string[];
  dsa: string[];
  core: string[];
  tip: string;
};

export type Tutorial = {
  title: string;
  url: string;
  host: string;
  languages: string[];
  format?: Format;
  topicId: string;
  topicName: string;
  domain: DomainGroup;
  difficulty: DifficultyLevel;
  difficultyLabel: DifficultyLabel;
  prep: ProjectPrep;
};

export type Topic = {
  id: string;
  name: string;
  tutorials: Tutorial[];
};

export type NamedCount<T extends string = string> = {
  name: T;
  count: number;
};

export type LanguageCount = NamedCount<string>;

export type Catalog = {
  topics: Topic[];
  languages: NamedCount[];
  domains: NamedCount<DomainGroup>[];
  difficulties: {
    level: DifficultyLevel;
    label: DifficultyLabel;
    count: number;
  }[];
  tutorialCount: number;
};

export type GroupBy = 'domain' | 'topic' | 'difficulty' | 'assembly';

export type AsmArch = 'RISC-V' | 'ARM' | 'x86' | '6502';

export const ASM_ARCHS: AsmArch[] = ['RISC-V', 'ARM', 'x86', '6502'];

export type Filter = {
  query: string;
  languages: ReadonlySet<string>;
  domains: ReadonlySet<DomainGroup>;
  levels: ReadonlySet<DifficultyLevel>;
  asmArchs: ReadonlySet<AsmArch>;
};

/** A section as currently shown, with tutorials sorted Easy -> Hard. */
export type Section = {
  id: string;
  name: string;
  number: string;
  tutorials: Tutorial[];
};

export function countGuides(count: number) {
  return `${count} ${count === 1 ? 'guide' : 'guides'}`;
}

export function sortEasyToHard(a: Tutorial, b: Tutorial): number {
  return (
    a.difficulty - b.difficulty ||
    a.title.localeCompare(b.title) ||
    (a.languages[0] ?? '').localeCompare(b.languages[0] ?? '')
  );
}

export function mergeCatalog(base: Catalog, extra: Tutorial[]): Catalog {
  if (extra.length === 0) return base;

  const existingUrls = new Set(
    base.topics.flatMap((t) => t.tutorials.map((tut) => tut.url)),
  );
  const uniqueExtra = extra.filter((tut) => !existingUrls.has(tut.url));
  if (uniqueExtra.length === 0) return base;

  const topicMap = new Map<string, Topic>();
  for (const topic of base.topics) {
    topicMap.set(topic.id, {
      id: topic.id,
      name: topic.name,
      tutorials: [...topic.tutorials],
    });
  }

  for (const tut of uniqueExtra) {
    const existingTopic = topicMap.get(tut.topicId);
    if (existingTopic) {
      existingTopic.tutorials.push(tut);
    } else {
      topicMap.set(tut.topicId, {
        id: tut.topicId,
        name: tut.topicName,
        tutorials: [tut],
      });
    }
  }

  const topics = [...topicMap.values()].map((topic) => ({
    ...topic,
    tutorials: topic.tutorials.sort(sortEasyToHard),
  }));

  const allTutorials = topics.flatMap((t) => t.tutorials);

  const langCounts = new Map<string, number>();
  const domainCounts = new Map<DomainGroup, number>();
  const levelCounts = new Map<DifficultyLevel, number>();

  for (const tut of allTutorials) {
    for (const lang of tut.languages) {
      langCounts.set(lang, (langCounts.get(lang) ?? 0) + 1);
    }
    domainCounts.set(tut.domain, (domainCounts.get(tut.domain) ?? 0) + 1);
    levelCounts.set(tut.difficulty, (levelCounts.get(tut.difficulty) ?? 0) + 1);
  }

  return {
    topics,
    languages: [...langCounts]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    domains: DOMAIN_ORDER.map((name) => ({
      name,
      count: domainCounts.get(name) ?? 0,
    })).filter((entry) => entry.count > 0),
    difficulties: ([1, 2, 3, 4] as DifficultyLevel[]).map((level) => ({
      level,
      label: DIFFICULTY_LABELS[level],
      count: levelCounts.get(level) ?? 0,
    })),
    tutorialCount: allTutorials.length,
  };
}

export function filterCatalog(
  catalog: Catalog,
  filter: Filter,
  groupBy: GroupBy = 'domain',
): Section[] {
  const words = filter.query.toLowerCase().split(/\s+/).filter(Boolean);
  const allMatched = catalog.topics
    .flatMap((topic) => topic.tutorials)
    .filter((tutorial) => matches(tutorial, words, filter))
    .sort(sortEasyToHard);

  if (groupBy === 'topic') {
    return catalog.topics.map((topic, index) => ({
      id: topic.id,
      name: topic.name,
      number: String(index + 1).padStart(2, '0'),
      tutorials: topic.tutorials
        .filter((tutorial) => matches(tutorial, words, filter))
        .sort(sortEasyToHard),
    }));
  }

  if (groupBy === 'difficulty') {
    return ([1, 2, 3, 4] as DifficultyLevel[]).map((level, index) => ({
      id: `level-${level}`,
      name: `Level ${level} · ${DIFFICULTY_LABELS[level]}`,
      number: String(index + 1).padStart(2, '0'),
      tutorials: allMatched.filter((t) => t.difficulty === level),
    }));
  }

  if (groupBy === 'assembly') {
    return ASM_ARCHS.map((arch, index) => ({
      id: `asm-${arch.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: arch,
      number: String(index + 1).padStart(2, '0'),
      tutorials: allMatched.filter((t) => t.languages.includes(arch)),
    }));
  }

  // Group by Domain (Embedded, Backend, App & CLI, Systems, Compilers, Graphics & Game, AI & ML)
  return DOMAIN_ORDER.map((domain, index) => ({
    id: `group-${domain.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: domain,
    number: String(index + 1).padStart(2, '0'),
    tutorials: allMatched.filter((t) => t.domain === domain),
  }));
}

function matches(tutorial: Tutorial, words: string[], filter: Filter) {
  if (
    filter.languages.size > 0 &&
    !tutorial.languages.some((language) => filter.languages.has(language))
  ) {
    return false;
  }

  if (filter.domains.size > 0 && !filter.domains.has(tutorial.domain)) {
    return false;
  }

  if (filter.levels.size > 0 && !filter.levels.has(tutorial.difficulty)) {
    return false;
  }

  if (
    filter.asmArchs.size > 0 &&
    !tutorial.languages.some((language) =>
      filter.asmArchs.has(language as AsmArch),
    )
  ) {
    return false;
  }

  if (words.length === 0) return true;

  const haystack = [
    tutorial.title,
    tutorial.host,
    tutorial.topicName,
    tutorial.domain,
    tutorial.difficultyLabel,
    ...tutorial.languages,
    ...tutorial.prep.math,
    ...tutorial.prep.dsa,
    ...tutorial.prep.core,
  ]
    .join(' ')
    .toLowerCase();
  return words.every((word) => haystack.includes(word));
}
