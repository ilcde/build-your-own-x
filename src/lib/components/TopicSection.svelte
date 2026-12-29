<script lang="ts">
  import {
    type AsmArch,
    type DifficultyLevel,
    type DomainGroup,
    type GroupBy,
    type Section,
    type Tutorial,
  } from '#lib/catalog.ts';
  import {
    ASM_LABELS,
    DOMAIN_LABELS,
    formatCount,
    LEVEL_LABELS,
    TEXT,
    type Locale,
  } from '#lib/i18n.ts';
  import ArrowUpRight from '~icons/ph/arrow-up-right';
  import CaretDown from '~icons/ph/caret-down';
  import CheckIcon from '~icons/ph/check';

  let {
    section,
    locale,
    groupBy,
    completedSet,
    onToggleDone,
  }: {
    section: Section;
    locale: Locale;
    groupBy: GroupBy;
    completedSet: ReadonlySet<string>;
    onToggleDone: (projectKey: string) => void;
  } = $props();

  let expandedUrl = $state<string | null>(null);
  const t = $derived(TEXT[locale]);

  function displaySectionName(): string {
    if (groupBy === 'domain') {
      return DOMAIN_LABELS[locale][section.name as DomainGroup] ?? section.name;
    }
    if (groupBy === 'difficulty') {
      const m = section.id.match(/^level-(\d)$/);
      if (m) {
        const lvl = Number(m[1]) as DifficultyLevel;
        return `L${lvl} · ${LEVEL_LABELS[locale][lvl]}`;
      }
    }
    if (groupBy === 'assembly') {
      return ASM_LABELS[locale][section.name as AsmArch] ?? section.name;
    }
    return section.name;
  }

  function togglePrep(tutorial: Tutorial) {
    expandedUrl = expandedUrl === tutorial.url ? null : tutorial.url;
  }
</script>

<section
  id={section.id}
  class="topic"
  data-topic
  aria-labelledby="{section.id}-title"
  hidden={section.tutorials.length === 0}
>
  <header>
    <span class="number">{section.number}</span>
    <h2 id="{section.id}-title">{displaySectionName()}</h2>
    <span class="count">
      {formatCount(section.tutorials.length, locale)} · {t.orderTag}
    </span>
  </header>
  <ol role="list">
    {#each section.tutorials as tutorial (`${tutorial.topicId}:${tutorial.url}:${tutorial.title}`)}
      {@const isExpanded = expandedUrl === tutorial.url}
      {@const isDone = completedSet.has(tutorial.url)}
      <li class:expanded={isExpanded} class:is-done={isDone}>
        <div class="row">
          <button
            type="button"
            class="done-check"
            aria-pressed={isDone}
            aria-label="{isDone ? t.doneLabel : t.markDone}: {tutorial.title}"
            title={isDone ? t.doneLabel : t.markDone}
            onclick={() => onToggleDone(tutorial.url)}
          >
            {#if isDone}
              <CheckIcon aria-hidden="true" />
            {/if}
          </button>

          <button
            type="button"
            class="tutorial"
            aria-expanded={isExpanded}
            onclick={() => togglePrep(tutorial)}
          >
            <span class="title-line">
              <span class="badge level-{tutorial.difficulty}">
                L{tutorial.difficulty} · {LEVEL_LABELS[locale][
                  tutorial.difficulty
                ]}
              </span>
              <span class="title">{tutorial.title}</span>
            </span>
            <span class="meta">
              {#if tutorial.languages.length > 0}
                <span class="languages">{tutorial.languages.join(' / ')}</span>
              {/if}
              <span class="domain-tag"
                >[{DOMAIN_LABELS[locale][tutorial.domain]}]</span
              >
              <span class="topic-tag">{tutorial.topicName}</span>
              <span>{tutorial.host}</span>
              {#if tutorial.format}
                <span class="format">{tutorial.format}</span>
              {/if}
              <span class="prep-hint">
                {isExpanded ? t.hidePrep : t.prepSpecs}
                <CaretDown
                  class="caret {isExpanded ? 'rotated' : ''}"
                  aria-hidden="true"
                />
              </span>
            </span>
          </button>

          <a
            href={tutorial.url}
            target="_blank"
            rel="noopener noreferrer"
            class="ext-link"
            aria-label="Open guide: {tutorial.title}"
            title={tutorial.url}
          >
            <ArrowUpRight aria-hidden="true" />
          </a>
        </div>

        {#if isExpanded}
          <div class="prep-panel">
            <div class="prep-grid">
              <div class="prep-block">
                <span class="prep-key">{t.mathKey}</span>
                <ul class="prep-list">
                  {#each tutorial.prep.math as item}
                    <li>{item}</li>
                  {/each}
                </ul>
              </div>
              <div class="prep-block">
                <span class="prep-key">{t.dsaKey}</span>
                <ul class="prep-list">
                  {#each tutorial.prep.dsa as item}
                    <li>{item}</li>
                  {/each}
                </ul>
              </div>
              <div class="prep-block">
                <span class="prep-key">{t.coreKey}</span>
                <ul class="prep-list">
                  {#each tutorial.prep.core as item}
                    <li>{item}</li>
                  {/each}
                </ul>
              </div>
            </div>
            <div class="prep-footer">
              <p class="prep-tip">
                <span class="tip-prefix">{t.notePrefix}</span>
                {tutorial.prep.tip}
              </p>
              <div class="prep-actions">
                <button
                  type="button"
                  class="done-btn"
                  aria-pressed={isDone}
                  onclick={() => onToggleDone(tutorial.url)}
                >
                  {isDone ? `✓ ${t.doneLabel}` : `[ ] ${t.markDone}`}
                </button>
                <a
                  href={tutorial.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="open-btn"
                >
                  {t.openGuide}
                  <ArrowUpRight aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        {/if}
      </li>
    {/each}
  </ol>
</section>

<style>
  .topic {
    scroll-margin-top: calc(var(--toolbar-height) + 1rem);
  }

  header {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: baseline;
    gap: 0.875rem;
    padding-bottom: 0.875rem;
    border-bottom: 1px solid var(--color-border-strong);
  }

  .number {
    font-family: var(--font-mono);
    font-size: 0.875rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--color-accent);
  }

  h2 {
    font-family: var(--font-display);
    font-size: clamp(1.625rem, 1.2rem + 1.4vw, 2.25rem);
    font-weight: 450;
    line-height: 1.1;
    letter-spacing: -0.015em;
    text-wrap: balance;
  }

  .count {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
    color: var(--color-text-secondary);
    white-space: nowrap;
  }

  ol > li {
    border-bottom: 1px solid var(--color-border);
  }

  .row {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 0.35rem;
    margin-inline: -0.75rem;
    padding-inline: 0.5rem 0.375rem;
    border-radius: 0.375rem;
    transition: background-color 150ms;
  }

  .done-check {
    display: grid;
    place-items: center;
    width: 1.375rem;
    height: 1.375rem;
    padding: 0;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.25rem;
    background: transparent;
    color: var(--color-text-inverse);
    transition:
      background-color 150ms,
      border-color 150ms;
  }

  .done-check:hover {
    border-color: var(--color-accent);
  }

  .done-check[aria-pressed='true'] {
    border-color: var(--color-accent);
    background: var(--color-accent);
  }

  .done-check :global(svg) {
    width: 0.875rem;
    height: 0.875rem;
    stroke-width: 2.5;
  }

  .is-done .title {
    opacity: 0.72;
    text-decoration: line-through;
    text-decoration-color: var(--color-accent);
  }

  .tutorial {
    display: grid;
    gap: 0.25rem;
    width: 100%;
    padding: 0.875rem 0.5rem;
    border: none;
    background: transparent;
    text-align: left;
  }

  .title-line {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.5rem;
  }

  .badge {
    flex-shrink: 0;
    padding: 0.1rem 0.45rem;
    border: 1px solid currentColor;
    border-radius: 0.25rem;
    font-family: var(--font-mono);
    font-size: 0.6875rem;
    font-weight: 700;
    line-height: 1.4;
    letter-spacing: 0.02em;
  }

  .level-1 {
    color: var(--color-lvl-1);
  }
  .level-2 {
    color: var(--color-lvl-2);
  }
  .level-3 {
    color: var(--color-lvl-3);
  }
  .level-4 {
    color: var(--color-lvl-4);
  }

  .title {
    font-size: 1.03125rem;
    font-weight: 500;
    line-height: 1.35;
    text-wrap: pretty;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.125rem 0.65rem;
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: var(--color-text-secondary);
  }

  .languages {
    font-weight: 600;
    color: var(--color-accent);
  }

  .domain-tag {
    color: var(--color-prompt);
  }

  .topic-tag {
    opacity: 0.85;
  }

  .format {
    text-transform: uppercase;
    letter-spacing: 0.06em;
    font-size: 0.6875rem;
    font-weight: 600;
    color: var(--color-prompt);
  }

  .prep-hint {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    color: var(--color-accent);
    opacity: 0.85;
  }

  .prep-hint :global(.caret) {
    width: 0.875rem;
    height: 0.875rem;
    transition: transform 150ms var(--ease-out);
  }

  .prep-hint :global(.caret.rotated) {
    transform: rotate(180deg);
  }

  .ext-link {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border: 1px solid var(--color-border);
    border-radius: 0.375rem;
    color: var(--color-text-secondary);
    transition:
      color 150ms,
      border-color 150ms,
      background-color 150ms;
  }

  .ext-link :global(svg) {
    width: 1rem;
    height: 1rem;
  }

  @media (hover: hover) {
    .row:hover {
      background: var(--color-bg-sunken);
    }

    .row:hover .title {
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 0.2em;
    }

    .ext-link:hover {
      color: var(--color-accent);
      border-color: var(--color-accent);
      background: var(--color-bg);
    }
  }

  .expanded .row {
    background: var(--color-bg-sunken);
  }

  .prep-panel {
    display: grid;
    gap: 0.875rem;
    margin: 0.125rem 0 1rem;
    padding: 0.875rem 1rem;
    border: 1px solid var(--color-border-strong);
    border-left: 3px solid var(--color-accent);
    border-radius: 0.375rem;
    background: var(--color-bg-sunken);
  }

  .prep-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.875rem;
  }

  .prep-block {
    display: grid;
    align-content: start;
    gap: 0.35rem;
  }

  .prep-key {
    font-family: var(--font-mono);
    font-size: 0.6875rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--color-accent);
  }

  .prep-list {
    display: grid;
    gap: 0.25rem;
    font-size: 0.8125rem;
    line-height: 1.4;
    color: var(--color-text);
  }

  .prep-list li::before {
    content: '· ';
    font-family: var(--font-mono);
    color: var(--color-prompt);
  }

  .prep-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding-top: 0.75rem;
    border-top: 1px dashed var(--color-border-strong);
  }

  .prep-tip {
    flex: 1 1 18rem;
    font-size: 0.8125rem;
    color: var(--color-text-secondary);
  }

  .tip-prefix {
    font-family: var(--font-mono);
    font-weight: 600;
    color: var(--color-prompt);
  }

  .prep-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .done-btn {
    padding: 0.45rem 0.75rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.375rem;
    background: var(--color-bg);
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    color: var(--color-text);
  }

  .done-btn[aria-pressed='true'] {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }

  .open-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.45rem 0.875rem;
    border: 1px solid var(--color-accent);
    border-radius: 0.375rem;
    background: var(--color-bg);
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--color-accent);
    text-decoration: none;
    transition:
      background-color 150ms,
      color 150ms;
  }

  .open-btn:hover {
    background: var(--color-accent);
    color: var(--color-text-inverse);
  }

  .open-btn :global(svg) {
    width: 0.95rem;
    height: 0.95rem;
  }

  @media (max-width: 48rem) {
    .prep-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
