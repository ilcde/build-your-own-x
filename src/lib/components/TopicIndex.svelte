<script lang="ts">
  import {
    type AsmArch,
    type DifficultyLevel,
    type DomainGroup,
    type GroupBy,
    type Section,
  } from '#lib/catalog.ts';
  import {
    ASM_LABELS,
    DOMAIN_LABELS,
    formatCount,
    LEVEL_LABELS,
    type Locale,
  } from '#lib/i18n.ts';

  let {
    sections,
    activeId,
    onnavigate,
    locale,
    groupBy,
  }: {
    sections: Section[];
    activeId?: string;
    onnavigate?: () => void;
    locale: Locale;
    groupBy: GroupBy;
  } = $props();

  function displaySectionName(section: Section): string {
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
</script>

<ol class="index" role="list">
  {#each sections.filter((section) => section.tutorials.length > 0) as section (section.id)}
    {@const label = displaySectionName(section)}
    <li>
      <a
        href="#{section.id}"
        class="entry"
        aria-label="{label}, {formatCount(section.tutorials.length, locale)}"
        aria-current={section.id === activeId ? 'location' : undefined}
        onclick={onnavigate}
      >
        <span class="number">{section.number}</span>
        <span class="name">{label}</span>
        <span class="count">{section.tutorials.length}</span>
      </a>
    </li>
  {/each}
</ol>

<style>
  .entry {
    display: grid;
    grid-template-columns: 1.75rem 1fr auto;
    align-items: baseline;
    gap: 0.5rem;
    padding: 0.3rem 0.5rem;
    margin-inline: -0.5rem;
    border-radius: 0.375rem;
    font-size: 0.875rem;
    line-height: 1.35;
    color: var(--color-text);
    text-decoration: none;
    transition: background-color 150ms;
  }

  .number,
  .count {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
    color: var(--color-text-secondary);
  }

  .entry:hover {
    background: var(--color-bg-sunken);
  }

  .entry[aria-current] {
    font-weight: 600;
  }

  .entry[aria-current] .number {
    color: var(--color-accent);
  }
</style>
