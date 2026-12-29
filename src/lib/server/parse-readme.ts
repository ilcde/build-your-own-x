import GithubSlugger from 'github-slugger';
import { lexer, type Token, type Tokens } from 'marked';
import {
  DIFFICULTY_LABELS,
  DOMAIN_ORDER,
  sortEasyToHard,
  type Catalog,
  type DifficultyLevel,
  type DomainGroup,
  type Format,
  type NamedCount,
  type Topic,
  type Tutorial,
} from '#lib/catalog.ts';
import { enrichTutorial } from '#lib/server/project-intel.ts';

const ANY_LANGUAGE = 'Any language';
const README_URL = 'https://github.com/ilcde/build-your-own-x/blob/master/';

export function parseReadme(markdown: string): Catalog {
  // Same slugs GitHub generates, so links to README anchors keep working here.
  const slugger = new GithubSlugger();
  const topics: Topic[] = [];

  for (const token of lexer(markdown)) {
    if (token.type === 'heading') {
      if (token.depth === 4) {
        const heading = plainText([token]);
        topics.push({
          id: slugger.slug(heading),
          name: heading.replace(/^build your own\s+/i, ''),
          tutorials: [],
        });
      } else if (token.depth < 4 && topics.length > 0) {
        break;
      }
    } else if (token.type === 'list' && topics.length > 0) {
      const currentTopic = topics[topics.length - 1];
      const tutorials = token.items.flatMap((item: Tokens.ListItem) =>
        parseTutorial(item, currentTopic.id, currentTopic.name),
      );
      currentTopic.tutorials.push(...tutorials);
    }
  }

  // Sort projects from easy to hard inside every topic (all languages, no exceptions).
  for (const topic of topics) {
    topic.tutorials.sort(sortEasyToHard);
  }

  const tutorials = topics.flatMap((topic) => topic.tutorials);
  return {
    topics,
    languages: countLanguages(tutorials),
    domains: countDomains(tutorials),
    difficulties: countDifficulties(tutorials),
    tutorialCount: tutorials.length,
  };
}

function parseTutorial(
  item: Tokens.ListItem,
  topicId: string,
  topicName: string,
): Tutorial[] {
  const inline = item.tokens.flatMap((token) =>
    'tokens' in token && token.tokens ? token.tokens : [],
  );
  const linkIndex = inline.findIndex((token) => token.type === 'link');
  if (linkIndex === -1) return [];

  const link = inline[linkIndex] as Tokens.Link;
  const url = new URL(link.href, README_URL);
  const strong = link.tokens.find((token) => token.type === 'strong');
  const languages = strong
    ? plainText([strong])
        .split('/')
        .map((language) => normalizeLanguage(language.trim()))
    : [];
  const title = plainText(link.tokens.filter((token) => token !== strong))
    .replace(/^\s*:/, '')
    .trim();
  const suffix = plainText(inline.slice(linkIndex + 1));
  const format = suffix.match(/\[(video|pdf)\]/)?.[1] as Format | undefined;
  const meta = enrichTutorial(title, url.href, topicName, languages);

  return [
    {
      title,
      url: url.href,
      host: url.hostname.replace(/^www\./, ''),
      languages,
      ...(format && { format }),
      topicId,
      topicName,
      ...meta,
    },
  ];
}

function normalizeLanguage(language: string) {
  return /^\(?any\)?$/i.test(language) ? ANY_LANGUAGE : language;
}

function countLanguages(tutorials: Tutorial[]): NamedCount[] {
  const counts = new Map<string, number>();
  for (const language of tutorials.flatMap((tutorial) => tutorial.languages)) {
    counts.set(language, (counts.get(language) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function countDomains(tutorials: Tutorial[]): NamedCount<DomainGroup>[] {
  const counts = new Map<DomainGroup, number>();
  for (const tutorial of tutorials) {
    counts.set(tutorial.domain, (counts.get(tutorial.domain) ?? 0) + 1);
  }
  return DOMAIN_ORDER.map((name) => ({
    name,
    count: counts.get(name) ?? 0,
  })).filter((entry) => entry.count > 0);
}

function countDifficulties(tutorials: Tutorial[]) {
  const counts = new Map<DifficultyLevel, number>();
  for (const tutorial of tutorials) {
    counts.set(tutorial.difficulty, (counts.get(tutorial.difficulty) ?? 0) + 1);
  }
  return ([1, 2, 3, 4] as DifficultyLevel[]).map((level) => ({
    level,
    label: DIFFICULTY_LABELS[level],
    count: counts.get(level) ?? 0,
  }));
}

function plainText(tokens: Token[]): string {
  return tokens
    .map((token) => {
      if ('tokens' in token && token.tokens) return plainText(token.tokens);
      if ('text' in token) return token.text;
      return '';
    })
    .join('');
}
