<script lang="ts">
  import { type LanguageCount } from '#lib/catalog.ts';
  import { formatCount, TEXT, type Locale } from '#lib/i18n.ts';
  import type { SvelteSet } from 'svelte/reactivity';

  const COLLAPSED_COUNT = 10;

  let {
    languages,
    selected,
    locale,
  }: {
    languages: LanguageCount[];
    selected: SvelteSet<string>;
    locale: Locale;
  } = $props();

  let expanded = $state(false);
  const t = $derived(TEXT[locale]);

  const shown = $derived(
    expanded
      ? languages
      : languages.filter(
          ({ name }, index) => index < COLLAPSED_COUNT || selected.has(name),
        ),
  );
  const hiddenCount = $derived(languages.length - shown.length);

  function toggle(name: string) {
    if (selected.has(name)) selected.delete(name);
    else selected.add(name);
  }
</script>

<div class="filter" role="group" aria-labelledby="language-filter-label">
  <span id="language-filter-label" class="label">{t.langLabel}</span>
  <div class="chips">
    {#each shown as { name, count } (name)}
      <button
        type="button"
        class="chip"
        aria-pressed={selected.has(name)}
        aria-label="{name}, {formatCount(count, locale)}"
        onclick={() => toggle(name)}
      >
        {name}<span class="count">{count}</span>
      </button>
    {/each}
    {#if hiddenCount > 0 || expanded}
      <button
        type="button"
        class="more"
        aria-expanded={expanded}
        onclick={() => (expanded = !expanded)}
      >
        {expanded ? t.showFewer : `${hiddenCount} ${t.moreSuffix}`}
      </button>
    {/if}
  </div>
</div>

<style>
  .filter {
    display: grid;
    grid-template-columns: 6rem 1fr;
    align-items: baseline;
    gap: 0.75rem;
  }

  .label {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: var(--color-accent);
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  .chip,
  .more {
    display: inline-flex;
    align-items: baseline;
    gap: 0.375rem;
    min-height: 2rem;
    padding: 0.25rem 0.6875rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.375rem;
    background: transparent;
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    line-height: 1.4;
    transition:
      background-color 150ms,
      border-color 150ms,
      color 150ms,
      scale 150ms var(--ease-out);
  }

  .chip:hover,
  .more:hover {
    background: var(--color-bg-sunken);
  }

  .chip:active,
  .more:active {
    scale: 0.96;
  }

  .count {
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
    color: var(--color-text-secondary);
  }

  .chip[aria-pressed='true'] {
    border-color: var(--color-bg-inverse);
    background: var(--color-bg-inverse);
    color: var(--color-text-inverse);
  }

  .chip[aria-pressed='true'] .count {
    color: var(--color-text-inverse);
  }

  .more {
    border-style: dashed;
    color: var(--color-text-secondary);
  }

  @media (max-width: 40rem) {
    .filter {
      grid-template-columns: 1fr;
      gap: 0.5rem;
    }
  }
</style>
