<script lang="ts">
  import {
    type AsmArch,
    type DifficultyLevel,
    type DomainGroup,
    type NamedCount,
  } from '#lib/catalog.ts';
  import {
    DOMAIN_LABELS,
    formatCount,
    LEVEL_LABELS,
    TEXT,
    type Locale,
  } from '#lib/i18n.ts';
  import type { SvelteSet } from 'svelte/reactivity';

  export type StatusFilter = 'all' | 'done' | 'todo';

  let {
    domains,
    difficulties,
    asmCounts,
    selectedDomains,
    selectedLevels,
    selectedAsm,
    statusFilter,
    onStatusChange,
    doneCount,
    totalCount,
    locale,
  }: {
    domains: NamedCount<DomainGroup>[];
    difficulties: { level: DifficultyLevel; label: string; count: number }[];
    asmCounts: NamedCount<AsmArch>[];
    selectedDomains: SvelteSet<DomainGroup>;
    selectedLevels: SvelteSet<DifficultyLevel>;
    selectedAsm: SvelteSet<AsmArch>;
    statusFilter: StatusFilter;
    onStatusChange: (status: StatusFilter) => void;
    doneCount: number;
    totalCount: number;
    locale: Locale;
  } = $props();

  const t = $derived(TEXT[locale]);

  function toggleDomain(name: DomainGroup) {
    if (selectedDomains.has(name)) selectedDomains.delete(name);
    else selectedDomains.add(name);
  }

  function toggleLevel(level: DifficultyLevel) {
    if (selectedLevels.has(level)) selectedLevels.delete(level);
    else selectedLevels.add(level);
  }

  function toggleAsm(arch: AsmArch) {
    if (selectedAsm.has(arch)) selectedAsm.delete(arch);
    else selectedAsm.add(arch);
  }
</script>

<div class="filters">
  <div class="filter" role="group" aria-labelledby="domain-filter-label">
    <span id="domain-filter-label" class="label">{t.groupLabel}</span>
    <div class="chips">
      {#each domains as { name, count } (name)}
        <button
          type="button"
          class="chip"
          aria-pressed={selectedDomains.has(name)}
          aria-label="{DOMAIN_LABELS[locale][name]}, {formatCount(
            count,
            locale,
          )}"
          onclick={() => toggleDomain(name)}
        >
          {DOMAIN_LABELS[locale][name]}<span class="count">{count}</span>
        </button>
      {/each}
    </div>
  </div>

  <div class="filter" role="group" aria-labelledby="level-filter-label">
    <span id="level-filter-label" class="label">{t.levelLabel}</span>
    <div class="chips">
      {#each difficulties as { level, count } (level)}
        <button
          type="button"
          class="chip level-chip level-{level}"
          aria-pressed={selectedLevels.has(level)}
          aria-label="L{level} {LEVEL_LABELS[locale][level]}, {formatCount(
            count,
            locale,
          )}"
          onclick={() => toggleLevel(level)}
        >
          <span class="lvl">L{level}</span>
          {LEVEL_LABELS[locale][level]}<span class="count">{count}</span>
        </button>
      {/each}
    </div>
  </div>

  <div class="filter" role="group" aria-labelledby="asm-filter-label">
    <span id="asm-filter-label" class="label">{t.asmLabel}</span>
    <div class="chips">
      {#each asmCounts as { name, count } (name)}
        <button
          type="button"
          class="chip"
          aria-pressed={selectedAsm.has(name)}
          aria-label="{name}, {formatCount(count, locale)}"
          onclick={() => toggleAsm(name)}
        >
          {name}<span class="count">{count}</span>
        </button>
      {/each}
    </div>
  </div>

  <div class="filter" role="group" aria-labelledby="status-filter-label">
    <span id="status-filter-label" class="label">{t.statusLabel}</span>
    <div class="chips">
      <button
        type="button"
        class="chip"
        aria-pressed={statusFilter === 'all'}
        onclick={() => onStatusChange('all')}
      >
        {t.statusAll}<span class="count">{totalCount}</span>
      </button>
      <button
        type="button"
        class="chip"
        aria-pressed={statusFilter === 'done'}
        onclick={() => onStatusChange('done')}
      >
        {t.statusDone}<span class="count">{doneCount}</span>
      </button>
      <button
        type="button"
        class="chip"
        aria-pressed={statusFilter === 'todo'}
        onclick={() => onStatusChange('todo')}
      >
        {t.statusTodo}<span class="count"
          >{Math.max(0, totalCount - doneCount)}</span
        >
      </button>
    </div>
  </div>
</div>

<style>
  .filters {
    display: grid;
    gap: 0.75rem;
  }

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

  .chip {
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

  .chip:hover {
    background: var(--color-bg-sunken);
  }

  .chip:active {
    scale: 0.96;
  }

  .count {
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
    color: var(--color-text-secondary);
  }

  .lvl {
    font-weight: 700;
  }

  .level-1 .lvl {
    color: var(--color-lvl-1);
  }
  .level-2 .lvl {
    color: var(--color-lvl-2);
  }
  .level-3 .lvl {
    color: var(--color-lvl-3);
  }
  .level-4 .lvl {
    color: var(--color-lvl-4);
  }

  .chip[aria-pressed='true'] {
    border-color: var(--color-bg-inverse);
    background: var(--color-bg-inverse);
    color: var(--color-text-inverse);
  }

  .chip[aria-pressed='true'] .count,
  .chip[aria-pressed='true'] .lvl {
    color: var(--color-text-inverse);
  }

  @media (max-width: 40rem) {
    .filter {
      grid-template-columns: 1fr;
      gap: 0.5rem;
    }
  }
</style>
