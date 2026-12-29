<script lang="ts">
  import { goto } from '$app/navigation';
  import {
    ASM_ARCHS,
    DOMAIN_ORDER,
    filterCatalog,
    mergeCatalog,
    type AsmArch,
    type DifficultyLevel,
    type DomainGroup,
    type GroupBy,
    type Tutorial,
  } from '#lib/catalog.ts';
  import GroupLevelFilter, {
    type StatusFilter,
  } from '#lib/components/GroupLevelFilter.svelte';
  import LanguageFilter from '#lib/components/LanguageFilter.svelte';
  import OwnerModals from '#lib/components/OwnerModals.svelte';
  import SubmitModerationModals from '#lib/components/SubmitModerationModals.svelte';
  import TopicIndex from '#lib/components/TopicIndex.svelte';
  import TopicSection from '#lib/components/TopicSection.svelte';
  import { TEXT, type Locale } from '#lib/i18n.ts';
  import { onMount } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import GithubLogo from '~icons/ph/github-logo';
  import ListIcon from '~icons/ph/list';
  import LockKey from '~icons/ph/lock-key';
  import MagnifyingGlass from '~icons/ph/magnifying-glass';
  import MoonIcon from '~icons/ph/moon';
  import SignOut from '~icons/ph/sign-out';
  import SunIcon from '~icons/ph/sun';
  import UserCircle from '~icons/ph/user-circle';
  import XIcon from '~icons/ph/x';
  import XLogo from '~icons/ph/x-logo';

  const DESCRIPTION =
    'Step-by-step guides to rebuilding technology from scratch, grouped by Embedded, Backend, App & CLI, Systems, Compilers, Graphics & AI — ordered Easy to Hard with Math & DSA prerequisites.';

  let { data } = $props();
  let extraProjects = $state<Tutorial[]>([]);
  const catalog = $derived(mergeCatalog(data.catalog, extraProjects));
  const topicsList = $derived(catalog.topics.map((t) => t.name));

  let locale = $state<Locale>('en');
  let theme = $state<'dark' | 'light'>('dark');
  const t = $derived(TEXT[locale]);

  let ownerEmail = $state<string | null>(null);
  let pendingCount = $state(0);
  const ownerCompleted = new SvelteSet<string>();
  const guestCompleted = new SvelteSet<string>();
  const activeCompleted = $derived(
    ownerEmail ? ownerCompleted : guestCompleted,
  );

  let query = $state('');
  let groupBy = $state<GroupBy>('domain');
  let statusFilter = $state<StatusFilter>('all');
  const selected = new SvelteSet<string>();
  const selectedDomains = new SvelteSet<DomainGroup>();
  const selectedLevels = new SvelteSet<DifficultyLevel>();
  const selectedAsm = new SvelteSet<AsmArch>();

  const asmCounts = $derived(
    ASM_ARCHS.map((name) => ({
      name,
      count: catalog.languages.find((l) => l.name === name)?.count ?? 0,
    })),
  );

  const rawSections = $derived(
    filterCatalog(
      catalog,
      {
        query,
        languages: selected,
        domains: selectedDomains,
        levels: selectedLevels,
        asmArchs: selectedAsm,
      },
      groupBy,
    ),
  );

  const sections = $derived(
    statusFilter === 'all'
      ? rawSections
      : rawSections.map((section) => ({
          ...section,
          tutorials: section.tutorials.filter((tut) =>
            statusFilter === 'done'
              ? activeCompleted.has(tut.url)
              : !activeCompleted.has(tut.url),
          ),
        })),
  );

  const visibleCount = $derived(
    sections.reduce((sum, section) => sum + section.tutorials.length, 0),
  );
  const isFiltered = $derived(
    query.trim() !== '' ||
      selected.size > 0 ||
      selectedDomains.size > 0 ||
      selectedLevels.size > 0 ||
      selectedAsm.size > 0 ||
      statusFilter !== 'all',
  );

  let activeId = $state<string>();
  let restoredFromUrl = $state(false);
  let guides: HTMLElement;
  let searchInput: HTMLInputElement;
  let topicsDialog: HTMLDialogElement;
  let loginDialog = $state<HTMLDialogElement>();
  let accountDialog = $state<HTMLDialogElement>();
  let submitDialog = $state<HTMLDialogElement>();
  let reviewDialog = $state<HTMLDialogElement>();
  let submitModals: SubmitModerationModals;

  const DOMAIN_SET = new Set<string>(DOMAIN_ORDER);
  const ASM_SET = new Set<string>(ASM_ARCHS);

  // Prerendered HTML has no query string, so filters from a shared link or a
  // history entry are applied after hydration to avoid a hydration mismatch.
  function restoreFiltersFromUrl() {
    const params = new URL(location.href).searchParams;
    query = params.get('q') ?? '';
    const viewParam = params.get('view');
    groupBy =
      viewParam === 'topic' ||
      viewParam === 'difficulty' ||
      viewParam === 'assembly'
        ? viewParam
        : 'domain';

    selected.clear();
    for (const language of params.getAll('lang')) selected.add(language);

    selectedDomains.clear();
    for (const group of params.getAll('group')) {
      if (DOMAIN_SET.has(group)) selectedDomains.add(group as DomainGroup);
    }

    selectedLevels.clear();
    for (const lvl of params.getAll('level')) {
      const n = Number(lvl);
      if (n >= 1 && n <= 4) selectedLevels.add(n as DifficultyLevel);
    }

    selectedAsm.clear();
    for (const arch of params.getAll('asm')) {
      if (ASM_SET.has(arch)) selectedAsm.add(arch as AsmArch);
    }

    restoredFromUrl = true;
  }

  onMount(() => {
    restoreFiltersFromUrl();

    // Restore theme & locale from browser storage
    try {
      const savedTheme = document.documentElement.dataset.theme;
      theme = savedTheme === 'light' ? 'light' : 'dark';
      const savedLocale = localStorage.getItem('byox_locale');
      if (savedLocale === 'vi' || savedLocale === 'en') {
        locale = savedLocale;
      }
      const savedGuest = localStorage.getItem('byox_guest_completed');
      if (savedGuest) {
        const parsed = JSON.parse(savedGuest);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (typeof item === 'string') guestCompleted.add(item);
          }
        }
      }
    } catch {}

    // Load approved community & owner-submitted projects from D1
    refreshApprovedProjects();

    // Check if owner is authenticated (server-side D1 progress)
    fetch(`/api/auth/me?_=${Date.now()}`, {
      cache: 'no-store',
      credentials: 'same-origin',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          res: {
            authenticated?: boolean;
            email?: string | null;
            completedKeys?: string[];
            pendingCount?: number;
          } | null,
        ) => {
          if (res?.authenticated && res.email) {
            ownerEmail = res.email;
            pendingCount = res.pendingCount ?? 0;
            ownerCompleted.clear();
            for (const key of res.completedKeys ?? []) ownerCompleted.add(key);
          }
        },
      )
      .catch(() => {});
  });

  function refreshApprovedProjects() {
    fetch(`/api/projects?_=${Date.now()}`, {
      cache: 'no-store',
      credentials: 'same-origin',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((res: { projects?: Tutorial[] } | null) => {
        if (Array.isArray(res?.projects)) {
          extraProjects = res.projects;
        }
      })
      .catch(() => {});
  }

  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('byox_theme', theme);
    } catch {}
  }

  function toggleLocale() {
    locale = locale === 'en' ? 'vi' : 'en';
    document.documentElement.lang = locale;
    try {
      localStorage.setItem('byox_locale', locale);
    } catch {}
  }

  async function toggleProjectDone(projectKey: string) {
    if (ownerEmail) {
      const nextCompleted = !ownerCompleted.has(projectKey);
      if (nextCompleted) ownerCompleted.add(projectKey);
      else ownerCompleted.delete(projectKey);

      try {
        const res = await fetch('/api/progress', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectKey, completed: nextCompleted }),
        });
        if (!res.ok) {
          if (nextCompleted) ownerCompleted.delete(projectKey);
          else ownerCompleted.add(projectKey);
        }
      } catch {
        if (nextCompleted) ownerCompleted.delete(projectKey);
        else ownerCompleted.add(projectKey);
      }
      return;
    }

    // Guest: browser-only localStorage persistence
    if (guestCompleted.has(projectKey)) guestCompleted.delete(projectKey);
    else guestCompleted.add(projectKey);
    try {
      localStorage.setItem(
        'byox_guest_completed',
        JSON.stringify([...guestCompleted]),
      );
    } catch {}
  }

  function handleLoginSuccess(
    email: string,
    completedKeys: string[],
    nextPendingCount = 0,
  ) {
    ownerEmail = email;
    pendingCount = nextPendingCount;
    ownerCompleted.clear();
    for (const key of completedKeys) ownerCompleted.add(key);
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    }).catch(() => {});
    ownerEmail = null;
    pendingCount = 0;
    ownerCompleted.clear();
  }

  function openModeration() {
    submitModals?.loadSubmissions();
    reviewDialog?.showModal();
  }

  $effect(() => {
    if (!restoredFromUrl) return;

    // `page.url` does not follow shallow navigations, so compare against the
    // address bar instead.
    const current = new URL(location.href);
    const url = new URL(current);
    url.searchParams.delete('q');
    url.searchParams.delete('lang');
    url.searchParams.delete('group');
    url.searchParams.delete('level');
    url.searchParams.delete('asm');
    url.searchParams.delete('view');

    if (query.trim()) url.searchParams.set('q', query.trim());
    if (groupBy !== 'domain') url.searchParams.set('view', groupBy);
    for (const language of selected) url.searchParams.append('lang', language);
    for (const group of selectedDomains)
      url.searchParams.append('group', group);
    for (const level of selectedLevels)
      url.searchParams.append('level', String(level));
    for (const arch of selectedAsm) url.searchParams.append('asm', arch);

    if (url.href !== current.href) {
      goto(url, { shallow: true, replace: true });
    }
  });

  $effect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) activeId = entry.target.id;
        }
      },
      { rootMargin: '-15% 0px -80% 0px' },
    );
    for (const section of guides.querySelectorAll('[data-topic]')) {
      observer.observe(section);
    }
    return () => observer.disconnect();
  });

  function clearFilters() {
    query = '';
    statusFilter = 'all';
    selected.clear();
    selectedDomains.clear();
    selectedLevels.clear();
    selectedAsm.clear();
    searchInput.focus();
  }

  function onSearchInput() {
    // Typing deep in the list would otherwise leave the reader below the results.
    if (guides.getBoundingClientRect().top < 0) {
      guides.scrollIntoView({ behavior: 'instant' });
    }
  }

  function onSearchKeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    if (query) query = '';
    else searchInput.blur();
  }

  function onWindowKeydown(event: KeyboardEvent) {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    if (
      (event.target as Element).closest('input, textarea, [contenteditable]')
    ) {
      return;
    }
    event.preventDefault();
    searchInput.focus();
  }
</script>

<svelte:window onkeydown={onWindowKeydown} onpopstate={restoreFiltersFromUrl} />

<svelte:head>
  <title>Build Your Own X</title>
  <meta name="description" content={DESCRIPTION} />
  <meta property="og:type" content="website" />
  <meta
    property="og:url"
    content="https://build-your-own-x.hubt-rdbms-on-tap.workers.dev"
  />
  <meta property="og:title" content="Build Your Own X" />
  <meta property="og:description" content={DESCRIPTION} />
  <meta
    property="og:image"
    content="https://build-your-own-x.hubt-rdbms-on-tap.workers.dev/feynman.png"
  />
  <meta
    property="og:image:alt"
    content="Richard Feynman: What I cannot create, I do not understand"
  />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:creator" content="@kalanyei" />
</svelte:head>

<a class="skip-link" href="#guides">{t.skipToGuides}</a>

<div class="page">
  <header class="masthead">
    <a href="/" class="wordmark">
      <span class="dots" aria-hidden="true">
        <span class="dot dot-red"></span>
        <span class="dot dot-amber"></span>
        <span class="dot dot-green"></span>
      </span>
      <span class="prompt" aria-hidden="true">~/</span>Build your own
      <em>X</em><span class="cursor" aria-hidden="true">_</span>
    </a>
    <nav aria-label="Controls and links" class="elsewhere">
      <button
        type="button"
        class="ctrl-btn"
        title={t.langToggleTitle}
        onclick={toggleLocale}
      >
        {locale === 'en' ? 'EN' : 'VI'}
      </button>
      <button
        type="button"
        class="ctrl-btn"
        aria-label={theme === 'dark' ? t.themeLight : t.themeDark}
        onclick={toggleTheme}
      >
        {#if theme === 'dark'}
          <SunIcon aria-hidden="true" />
          <span class="ctrl-text">{t.themeLight}</span>
        {:else}
          <MoonIcon aria-hidden="true" />
          <span class="ctrl-text">{t.themeDark}</span>
        {/if}
      </button>
      <button
        type="button"
        class="ctrl-btn submit-cta"
        onclick={() => submitDialog?.showModal()}
      >
        {t.submitBtn}
      </button>
      {#if ownerEmail}
        <button
          type="button"
          class="ctrl-btn review-cta"
          onclick={openModeration}
        >
          {t.reviewBtn}
          {#if pendingCount > 0}
            <span class="pending-pill">{pendingCount}</span>
          {/if}
        </button>
        <button
          type="button"
          class="ctrl-btn owner-active"
          onclick={() => accountDialog?.showModal()}
        >
          <UserCircle aria-hidden="true" />
          <span class="ctrl-text">{t.accountBtn}</span>
        </button>
        <button
          type="button"
          class="ctrl-btn"
          aria-label={t.logoutBtn}
          onclick={handleLogout}
        >
          <SignOut aria-hidden="true" />
        </button>
      {:else}
        <button
          type="button"
          class="ctrl-btn"
          onclick={() => loginDialog?.showModal()}
        >
          <LockKey aria-hidden="true" />
          <span class="ctrl-text">{t.loginBtn}</span>
        </button>
      {/if}
      <a
        href="https://github.com/ilcde/build-your-own-x"
        aria-label="Source on GitHub"
        class="icon-link"
      >
        <GithubLogo aria-hidden="true" />
      </a>
      <a
        href="https://x.com/kalanyei"
        aria-label="Kalan on X"
        class="icon-link"
      >
        <XLogo aria-hidden="true" />
      </a>
    </nav>
  </header>

  <div class="hero">
    <figure class="terminal-frame">
      <div class="terminal-bar" aria-hidden="true">
        <span class="terminal-title">cat ./feynman.txt</span>
        <span class="terminal-meta">1123x629 · CC0</span>
      </div>
      <img
        class="feynman"
        src="/feynman.png"
        alt="Richard Feynman at a blackboard: What I cannot create, I do not understand"
        width="1123"
        height="629"
        fetchpriority="high"
      />
    </figure>
    <p class="lede">
      <span class="prompt-arrow" aria-hidden="true">$</span>
      {catalog.tutorialCount}
      {t.ledeBefore}
      <strong>{t.ledeOrder}</strong>{t.ledeAfter}
    </p>
  </div>

  <nav class="sidebar" aria-labelledby="sidebar-title">
    <h2 id="sidebar-title" class="sidebar-title">
      {groupBy === 'domain'
        ? t.sidebarGroups
        : groupBy === 'difficulty'
          ? t.sidebarLevels
          : groupBy === 'assembly'
            ? t.sidebarAsm
            : t.sidebarTopics}
    </h2>
    <TopicIndex {sections} {activeId} {locale} {groupBy} />
  </nav>

  <main id="guides" bind:this={guides}>
    <div class="toolbar">
      <button
        type="button"
        class="topics-button"
        aria-haspopup="dialog"
        onclick={() => topicsDialog.showModal()}
      >
        <ListIcon aria-hidden="true" />
        {t.indexBtn}
      </button>
      <label class="search">
        <span class="search-prompt" aria-hidden="true">$</span>
        <MagnifyingGlass class="search-icon" aria-hidden="true" />
        <span class="visually-hidden">{t.searchLabel}</span>
        <input
          type="search"
          placeholder={t.searchPlaceholder}
          autocomplete="off"
          spellcheck="false"
          bind:value={query}
          bind:this={searchInput}
          oninput={onSearchInput}
          onkeydown={onSearchKeydown}
        />
        <kbd aria-hidden="true">/</kbd>
      </label>
      <p class="status" role="status">
        {#if isFiltered}
          [<strong>{visibleCount}</strong>/{catalog.tutorialCount}]
        {:else}
          [{catalog.tutorialCount} {t.guidesWord}]
        {/if}
      </p>
    </div>

    <div class="progress-banner">
      <div class="progress-info">
        <span class="progress-mode" class:is-owner={Boolean(ownerEmail)}>
          {ownerEmail ? t.progressServer : t.progressBrowser}
        </span>
        <span class="progress-nums">
          <strong>{activeCompleted.size}</strong> / {catalog.tutorialCount}
          {t.progressCount}
        </span>
      </div>
      <div class="progress-track" aria-hidden="true">
        <div
          class="progress-fill"
          style="width: {Math.min(
            100,
            (activeCompleted.size / Math.max(1, catalog.tutorialCount)) * 100,
          )}%"
        ></div>
      </div>
    </div>

    <div class="view-switch" role="group" aria-labelledby="view-by-label">
      <span id="view-by-label" class="view-label">{t.viewLabel}</span>
      <div class="view-tabs">
        <button
          type="button"
          class="view-tab"
          aria-pressed={groupBy === 'domain'}
          onclick={() => (groupBy = 'domain')}
        >
          {t.viewDomain}
        </button>
        <button
          type="button"
          class="view-tab"
          aria-pressed={groupBy === 'topic'}
          onclick={() => (groupBy = 'topic')}
        >
          {t.viewTopic}
        </button>
        <button
          type="button"
          class="view-tab"
          aria-pressed={groupBy === 'difficulty'}
          onclick={() => (groupBy = 'difficulty')}
        >
          {t.viewDifficulty}
        </button>
        <button
          type="button"
          class="view-tab"
          aria-pressed={groupBy === 'assembly'}
          onclick={() => (groupBy = 'assembly')}
        >
          {t.viewAssembly}
        </button>
      </div>
    </div>

    <GroupLevelFilter
      domains={catalog.domains}
      difficulties={catalog.difficulties}
      {asmCounts}
      {selectedDomains}
      {selectedLevels}
      {selectedAsm}
      {statusFilter}
      onStatusChange={(s) => (statusFilter = s)}
      doneCount={activeCompleted.size}
      totalCount={catalog.tutorialCount}
      {locale}
    />

    <LanguageFilter languages={catalog.languages} {selected} {locale} />

    {#if visibleCount === 0}
      <div class="empty">
        <p class="empty-code" aria-hidden="true">{t.emptyCode}</p>
        <p class="empty-title">
          {t.emptyTitle}
          {#if query.trim()}“{query.trim()}”{/if}
          {#if selected.size > 0}· {[...selected].join(', ')}{/if}
          {#if selectedDomains.size > 0}· {[...selectedDomains].join(', ')}{/if}
          {#if selectedAsm.size > 0}· {[...selectedAsm].join(', ')}{/if}
        </p>
        <p>{t.emptySub}</p>
        <button type="button" class="clear" onclick={clearFilters}>
          {t.resetFilters}
        </button>
      </div>
    {/if}

    <div class="topics">
      {#each sections as section (section.id)}
        <TopicSection
          {section}
          {locale}
          {groupBy}
          completedSet={activeCompleted}
          onToggleDone={toggleProjectDone}
        />
      {/each}
    </div>
  </main>

  <footer class="colophon">
    <p>
      {t.footerContribute}
      <a href="https://github.com/ilcde/build-your-own-x">{t.footerAddLink}</a>.
    </p>
    <p>
      The list is dedicated to the public domain under
      <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>. It
      was started by
      <a href="https://github.com/danistefanovic">Daniel Stefanovic</a>
      and is maintained by
      <a href="https://github.com/codecrafters-io/build-your-own-x"
        >CodeCrafters</a
      >. This site is by <a href="https://github.com/kjj6198">Kalan</a>.
    </p>
  </footer>
</div>

<dialog
  bind:this={topicsDialog}
  class="sheet"
  aria-labelledby="sheet-title"
  closedby="any"
>
  <div class="sheet-header">
    <h2 id="sheet-title" class="sidebar-title">{t.indexBtn}</h2>
    <button
      type="button"
      class="close"
      aria-label={t.closeLabel}
      onclick={() => topicsDialog.close()}
    >
      <XIcon aria-hidden="true" />
    </button>
  </div>
  <TopicIndex
    {sections}
    {activeId}
    {locale}
    {groupBy}
    onnavigate={() => topicsDialog.close()}
  />
</dialog>

<OwnerModals
  {locale}
  {ownerEmail}
  bind:loginDialog
  bind:accountDialog
  onLoginSuccess={handleLoginSuccess}
  onAccountUpdated={(email) => (ownerEmail = email)}
/>

<SubmitModerationModals
  bind:this={submitModals}
  {locale}
  {ownerEmail}
  {topicsList}
  bind:submitDialog
  bind:reviewDialog
  onProjectPublished={(tut) => (extraProjects = [tut, ...extraProjects])}
  onPendingCountChange={(cnt) => (pendingCount = cnt)}
  onCatalogRefresh={refreshApprovedProjects}
/>

<style>
  .skip-link {
    position: absolute;
    top: 0.75rem;
    left: 0.75rem;
    z-index: 10;
    padding: 0.5rem 0.875rem;
    border-radius: 0.375rem;
    background: var(--color-bg-inverse);
    color: var(--color-text-inverse);
    translate: 0 -200%;
  }

  .skip-link:focus-visible {
    translate: 0 0;
  }

  .page {
    display: grid;
    grid-template-columns: 14rem minmax(0, 46rem);
    grid-template-areas:
      'masthead masthead'
      'hero hero'
      'sidebar main'
      '. colophon';
    column-gap: clamp(2.5rem, 6vw, 5rem);
    justify-content: center;
    padding-inline: var(--gutter);
  }

  .masthead {
    grid-area: masthead;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-block: 1.25rem;
    border-bottom: 1px solid var(--color-border);
  }

  .wordmark {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-family: var(--font-mono);
    font-size: 1.0625rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    text-decoration: none;
  }

  .dots {
    display: inline-flex;
    gap: 0.35rem;
    margin-right: 0.5rem;
  }

  .dot {
    width: 0.55rem;
    height: 0.55rem;
    border-radius: 999px;
    opacity: 0.85;
  }

  .dot-red {
    background: oklch(0.65 0.2 25);
  }

  .dot-amber {
    background: oklch(0.76 0.15 80);
  }

  .dot-green {
    background: var(--color-accent);
  }

  .prompt {
    color: var(--color-text-secondary);
  }

  .wordmark em {
    font-style: normal;
    color: var(--color-accent);
  }

  .cursor {
    color: var(--color-accent);
    animation: blink 1.1s steps(1, end) infinite;
  }

  @keyframes blink {
    0%,
    49% {
      opacity: 1;
    }
    50%,
    100% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .cursor {
      animation: none;
    }
  }

  .elsewhere {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
  }

  .ctrl-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    height: 2rem;
    padding-inline: 0.625rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.375rem;
    background: transparent;
    font-family: var(--font-mono);
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--color-text);
    transition:
      background-color 150ms,
      border-color 150ms;
  }

  .ctrl-btn:hover {
    background: var(--color-bg-sunken);
    border-color: var(--color-accent);
  }

  .ctrl-btn.owner-active {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }

  .ctrl-btn.submit-cta {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }

  .ctrl-btn.review-cta {
    border-color: var(--color-prompt);
    color: var(--color-prompt);
  }

  .pending-pill {
    padding: 0 0.35rem;
    border-radius: 999px;
    background: var(--color-prompt);
    color: var(--color-text-inverse);
    font-size: 0.6875rem;
    font-weight: 700;
  }

  .ctrl-btn :global(svg) {
    width: 0.95rem;
    height: 0.95rem;
  }

  .elsewhere .icon-link {
    display: grid;
    place-items: center;
    width: 2.125rem;
    height: 2.125rem;
    border-radius: 999px;
    color: var(--color-text-secondary);
    transition:
      color 150ms,
      background-color 150ms;
  }

  .elsewhere .icon-link:hover {
    color: var(--color-text);
    background: var(--color-bg-sunken);
  }

  .elsewhere .icon-link :global(svg) {
    width: 1.125rem;
    height: 1.125rem;
  }

  .hero {
    grid-area: hero;
    display: grid;
    grid-template-columns: subgrid;
    row-gap: 1.75rem;
    padding-block: clamp(1.5rem, 4vw, 3rem) clamp(2.5rem, 6vw, 4.5rem);
  }

  .terminal-frame {
    grid-column: 1 / -1;
    overflow: hidden;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.5rem;
    background: var(--color-bg-sunken);
  }

  .terminal-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.875rem;
    border-bottom: 1px solid var(--color-border);
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: var(--color-text-secondary);
  }

  .terminal-title {
    color: var(--color-accent);
  }

  .feynman {
    display: block;
    width: 100%;
    height: auto;
  }

  .lede {
    grid-column: 2;
    max-width: 36rem;
    font-size: clamp(1.0625rem, 1rem + 0.3vw, 1.2rem);
    line-height: 1.55;
    text-wrap: pretty;
  }

  .prompt-arrow {
    margin-right: 0.35rem;
    font-family: var(--font-mono);
    font-weight: 700;
    color: var(--color-accent);
  }

  .sidebar {
    grid-area: sidebar;
    position: sticky;
    top: 0;
    align-self: start;
    max-height: 100dvh;
    overflow-y: auto;
    padding-block: 1.25rem 2rem;
    scrollbar-width: thin;
  }

  .sidebar-title {
    margin-bottom: 0.75rem;
    font-family: var(--font-mono);
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--color-accent);
  }

  main {
    grid-area: main;
    display: grid;
    align-content: start;
    gap: 1.5rem;
    min-height: 100dvh;
  }

  .toolbar {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    height: var(--toolbar-height);
    border-bottom: 1px solid var(--color-border);
    background: var(--color-bg);
  }

  .search {
    position: relative;
    flex: 1;
    display: flex;
    align-items: center;
  }

  .search-prompt {
    position: absolute;
    left: 0.875rem;
    font-family: var(--font-mono);
    font-size: 0.9375rem;
    font-weight: 700;
    color: var(--color-accent);
    pointer-events: none;
  }

  .search :global(.search-icon) {
    position: absolute;
    left: 1.875rem;
    width: 1rem;
    height: 1rem;
    color: var(--color-text-secondary);
    pointer-events: none;
  }

  input {
    width: 100%;
    height: 2.75rem;
    padding: 0 2.75rem 0 3.35rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.375rem;
    background: var(--color-bg-sunken);
    font-family: var(--font-mono);
    font-size: 0.9375rem;
    transition:
      border-color 150ms,
      background-color 150ms;
  }

  input::placeholder {
    color: var(--color-text-secondary);
  }

  input:focus-visible {
    outline: none;
    border-color: var(--color-accent);
    background: var(--color-bg);
  }

  input::-webkit-search-cancel-button {
    display: none;
  }

  kbd {
    position: absolute;
    right: 0.75rem;
    display: grid;
    place-items: center;
    min-width: 1.5rem;
    height: 1.5rem;
    border: 1px solid var(--color-border);
    border-radius: 0.25rem;
    font-family: inherit;
    font-size: 0.75rem;
    color: var(--color-text-secondary);
    pointer-events: none;
  }

  input:focus + kbd,
  input:not(:placeholder-shown) + kbd {
    display: none;
  }

  @media (hover: none) {
    kbd {
      display: none;
    }
  }

  .status {
    min-width: 7.5rem;
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    font-variant-numeric: tabular-nums;
    text-align: right;
    color: var(--color-text-secondary);
  }

  .status strong {
    color: var(--color-accent);
  }

  .progress-banner {
    display: grid;
    gap: 0.4rem;
    padding: 0.75rem 0.875rem;
    border: 1px solid var(--color-border);
    border-radius: 0.375rem;
    background: var(--color-bg-sunken);
  }

  .progress-info {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    font-family: var(--font-mono);
    font-size: 0.75rem;
  }

  .progress-mode {
    color: var(--color-text-secondary);
  }

  .progress-mode.is-owner {
    font-weight: 600;
    color: var(--color-accent);
  }

  .progress-nums strong {
    color: var(--color-accent);
  }

  .progress-track {
    height: 0.35rem;
    overflow: hidden;
    border-radius: 999px;
    background: var(--color-border);
  }

  .progress-fill {
    height: 100%;
    background: var(--color-accent);
    transition: width 250ms var(--ease-out);
  }

  .view-switch {
    display: grid;
    grid-template-columns: 6rem 1fr;
    align-items: baseline;
    gap: 0.75rem;
  }

  .view-label {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: var(--color-accent);
  }

  .view-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  .view-tab {
    min-height: 2rem;
    padding: 0.25rem 0.75rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.375rem;
    background: transparent;
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    transition:
      background-color 150ms,
      border-color 150ms,
      color 150ms;
  }

  .view-tab:hover {
    background: var(--color-bg-sunken);
  }

  .view-tab[aria-pressed='true'] {
    border-color: var(--color-accent);
    background: var(--color-bg-sunken);
    color: var(--color-accent);
    font-weight: 600;
  }

  @media (max-width: 40rem) {
    .view-switch {
      grid-template-columns: 1fr;
      gap: 0.5rem;
    }
  }

  .topics-button,
  .close,
  .clear {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    height: 2.75rem;
    padding-inline: 0.875rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.5rem;
    background: transparent;
    font-size: 0.9375rem;
    font-weight: 500;
    transition:
      background-color 150ms,
      scale 150ms var(--ease-out);
  }

  .topics-button:hover,
  .close:hover,
  .clear:hover {
    background: var(--color-bg-sunken);
  }

  .topics-button:active,
  .close:active,
  .clear:active {
    scale: 0.97;
  }

  .topics-button {
    display: none;
  }

  .topics-button :global(svg),
  .close :global(svg) {
    width: 1.125rem;
    height: 1.125rem;
  }

  .topics {
    display: grid;
    gap: clamp(3rem, 6vw, 4.5rem);
    padding-block: 1.5rem 2rem;
  }

  .empty {
    display: grid;
    justify-items: start;
    gap: 0.5rem;
    padding: 2rem 1.25rem;
    border: 1px dashed var(--color-border-strong);
    border-radius: 0.5rem;
    background: var(--color-bg-sunken);
    color: var(--color-text-secondary);
  }

  .empty-code {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: var(--color-prompt);
  }

  .empty-title {
    font-family: var(--font-display);
    font-size: 1.75rem;
    line-height: 1.2;
    color: var(--color-text);
  }

  .clear {
    margin-top: 1rem;
    font-family: var(--font-mono);
    font-size: 0.875rem;
  }

  .colophon {
    grid-area: colophon;
    display: grid;
    gap: 0.5rem;
    max-width: 38rem;
    margin-top: 3rem;
    padding-block: 2rem 4rem;
    border-top: 1px solid var(--color-border-strong);
    font-size: 0.875rem;
    color: var(--color-text-secondary);
  }

  .colophon a {
    color: var(--color-text);
    text-underline-offset: 0.2em;
  }

  .sheet {
    width: min(22rem, 100vw);
    max-width: none;
    height: 100dvh;
    max-height: none;
    margin: 0;
    padding: 1rem 1.25rem 2rem;
    border: none;
    border-right: 1px solid var(--color-border);
    background: var(--color-bg);
    color: var(--color-text);
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .sheet::backdrop {
    background: var(--color-overlay);
  }

  .sheet-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.5rem;
  }

  .sheet-header .sidebar-title {
    margin: 0;
  }

  .close {
    width: 2.75rem;
    justify-content: center;
    padding: 0;
    border-color: transparent;
  }

  @media (prefers-reduced-motion: no-preference) {
    .sheet,
    .sheet::backdrop {
      transition:
        translate 300ms var(--ease-out),
        opacity 300ms var(--ease-out),
        overlay 300ms allow-discrete,
        display 300ms allow-discrete;
    }

    .sheet:not([open]) {
      translate: -100% 0;
    }

    .sheet:not([open])::backdrop {
      opacity: 0;
    }

    @starting-style {
      .sheet[open] {
        translate: -100% 0;
      }

      .sheet[open]::backdrop {
        opacity: 0;
      }
    }
  }

  @media (max-width: 64rem) {
    .page {
      grid-template-columns: minmax(0, 46rem);
      grid-template-areas:
        'masthead'
        'hero'
        'main'
        'colophon';
    }

    .sidebar {
      display: none;
    }

    .topics-button {
      display: inline-flex;
    }

    .lede {
      grid-column: 1;
    }
  }

  @media (max-width: 40rem) {
    .ctrl-text {
      display: none;
    }

    .status {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    .topics-button {
      padding-inline: 0.75rem;
    }
  }
</style>
