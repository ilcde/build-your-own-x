<script lang="ts">
  import {
    DOMAIN_ORDER,
    type DifficultyLevel,
    type DomainGroup,
    type Tutorial,
  } from '#lib/catalog.ts';
  import { DOMAIN_LABELS, LEVEL_LABELS, TEXT, type Locale } from '#lib/i18n.ts';
  import type { ClientSubmission } from '#lib/server/submissions.ts';
  import ArrowUpRight from '~icons/ph/arrow-up-right';
  import CheckIcon from '~icons/ph/check';
  import TrashIcon from '~icons/ph/trash';
  import XIcon from '~icons/ph/x';

  let {
    locale,
    ownerEmail,
    topicsList,
    submitDialog = $bindable(),
    reviewDialog = $bindable(),
    onProjectPublished,
    onPendingCountChange,
    onCatalogRefresh,
  }: {
    locale: Locale;
    ownerEmail: string | null;
    topicsList: string[];
    submitDialog?: HTMLDialogElement;
    reviewDialog?: HTMLDialogElement;
    onProjectPublished: (tutorial: Tutorial) => void;
    onPendingCountChange: (count: number) => void;
    onCatalogRefresh: () => void;
  } = $props();

  const t = $derived(TEXT[locale]);

  // Submit form state
  let title = $state('');
  let url = $state('');
  let languages = $state('');
  let domain = $state<DomainGroup>('Embedded');
  let topicName = $state('Embedded System');
  let difficulty = $state<DifficultyLevel>(1);
  let format = $state('');
  let submittedBy = $state('');
  let mathInput = $state('');
  let dsaInput = $state('');
  let coreInput = $state('');
  let tipInput = $state('');
  let submitting = $state(false);
  let submitError = $state('');
  let submitSuccess = $state('');

  // Moderation state
  let submissions = $state<ClientSubmission[]>([]);
  let loadingSubs = $state(false);
  let reviewTab = $state<'pending' | 'approved' | 'rejected'>('pending');
  let reviewError = $state('');

  const filteredSubs = $derived(
    submissions.filter((s) => s.status === reviewTab),
  );

  export async function loadSubmissions() {
    if (!ownerEmail) return;
    loadingSubs = true;
    reviewError = '';
    try {
      const res = await fetch('/api/submissions', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const data = (await res.json()) as {
        submissions?: ClientSubmission[];
        error?: string;
      };
      if (!res.ok) {
        reviewError = data.error ?? 'Failed to load submissions';
        return;
      }
      submissions = data.submissions ?? [];
      onPendingCountChange(
        submissions.filter((s) => s.status === 'pending').length,
      );
    } catch {
      reviewError = 'Network error';
    } finally {
      loadingSubs = false;
    }
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    submitError = '';
    submitSuccess = '';
    submitting = true;
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          url,
          languages,
          domain,
          topicName,
          difficulty,
          format: format || undefined,
          submittedBy: submittedBy || undefined,
          prep: {
            math: mathInput,
            dsa: dsaInput,
            core: coreInput,
            tip: tipInput,
          },
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        status?: 'pending' | 'approved';
        bypassed?: boolean;
        tutorial?: Tutorial;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        submitError = data.error ?? 'Submission failed';
        return;
      }

      title = '';
      url = '';
      languages = '';
      submittedBy = '';
      mathInput = '';
      dsaInput = '';
      coreInput = '';
      tipInput = '';

      if (data.bypassed && data.tutorial) {
        submitSuccess = t.subApprovedOk;
        onProjectPublished(data.tutorial);
      } else {
        submitSuccess = t.subPendingOk;
      }
    } catch {
      submitError = 'Network error';
    } finally {
      submitting = false;
    }
  }

  async function moderate(id: number, action: 'approve' | 'reject' | 'delete') {
    reviewError = '';
    try {
      const res = await fetch('/api/submissions', {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        reviewError = data.error ?? 'Action failed';
        return;
      }
      await loadSubmissions();
      onCatalogRefresh();
    } catch {
      reviewError = 'Network error';
    }
  }
</script>

<dialog
  bind:this={submitDialog}
  class="modal wide"
  aria-labelledby="submit-modal-title"
  closedby="any"
>
  <div class="modal-header">
    <h2 id="submit-modal-title">{t.submitTitle}</h2>
    <button
      type="button"
      class="close-btn"
      aria-label={t.closeLabel}
      onclick={() => submitDialog?.close()}
    >
      <XIcon aria-hidden="true" />
    </button>
  </div>

  <p class="notice" class:owner-notice={Boolean(ownerEmail)}>
    {ownerEmail ? t.submitNoticeOwner : t.submitNoticeGuest}
  </p>

  <form class="modal-form" onsubmit={handleSubmit}>
    <div class="two-col">
      <label class="field">
        <span>{t.subTitleLabel} *</span>
        <input
          type="text"
          required
          minlength="3"
          maxlength="180"
          bind:value={title}
          placeholder="Build a Mini RTOS in C"
        />
      </label>
      <label class="field">
        <span>{t.subUrlLabel} *</span>
        <input
          type="url"
          required
          maxlength="500"
          bind:value={url}
          placeholder="https://github.com/..."
        />
      </label>
    </div>

    <div class="two-col">
      <label class="field">
        <span>{t.subLangLabel} *</span>
        <input
          type="text"
          required
          bind:value={languages}
          placeholder="C / Assembly"
        />
      </label>
      <label class="field">
        <span>{t.subDomainLabel} *</span>
        <select bind:value={domain}>
          {#each DOMAIN_ORDER as d}
            <option value={d}>{DOMAIN_LABELS[locale][d]}</option>
          {/each}
        </select>
      </label>
    </div>

    <div class="three-col">
      <label class="field">
        <span>{t.subTopicLabel} *</span>
        <input
          type="text"
          required
          list="known-topics"
          bind:value={topicName}
        />
        <datalist id="known-topics">
          {#each topicsList as tp}
            <option value={tp}></option>
          {/each}
        </datalist>
      </label>
      <label class="field">
        <span>{t.subLevelLabel} *</span>
        <select bind:value={difficulty}>
          {#each [1, 2, 3, 4] as DifficultyLevel[] as lvl}
            <option value={lvl}>L{lvl} · {LEVEL_LABELS[locale][lvl]}</option>
          {/each}
        </select>
      </label>
      <label class="field">
        <span>{t.subFormatLabel}</span>
        <select bind:value={format}>
          <option value="">{t.subFormatArticle}</option>
          <option value="video">Video</option>
          <option value="pdf">PDF</option>
        </select>
      </label>
    </div>

    <fieldset class="prep-fieldset">
      <legend>{t.subPrepHeading}</legend>
      <div class="two-col">
        <label class="field">
          <span>{t.subMathLabel}</span>
          <input
            type="text"
            bind:value={mathInput}
            placeholder="Bitwise Logic, Linear Algebra"
          />
        </label>
        <label class="field">
          <span>{t.subDsaLabel}</span>
          <input
            type="text"
            bind:value={dsaInput}
            placeholder="Ring Buffers, Task Queues"
          />
        </label>
      </div>
      <div class="two-col">
        <label class="field">
          <span>{t.subCoreLabel}</span>
          <input
            type="text"
            bind:value={coreInput}
            placeholder="MMIO Registers, Interrupts"
          />
        </label>
        <label class="field">
          <span>{t.subTipLabel}</span>
          <input
            type="text"
            maxlength="280"
            bind:value={tipInput}
            placeholder="Read datasheet register map first"
          />
        </label>
      </div>
    </fieldset>

    {#if !ownerEmail}
      <label class="field">
        <span>{t.subAuthorLabel}</span>
        <input
          type="text"
          maxlength="60"
          bind:value={submittedBy}
          placeholder="ilcde"
        />
      </label>
    {/if}

    {#if submitError}
      <p class="msg error" role="alert">{submitError}</p>
    {/if}
    {#if submitSuccess}
      <p class="msg ok" role="status">{submitSuccess}</p>
    {/if}

    <button type="submit" class="submit-btn" disabled={submitting}>
      {submitting ? t.submitting : t.subSubmitBtn}
    </button>
  </form>
</dialog>

<dialog
  bind:this={reviewDialog}
  class="modal wide"
  aria-labelledby="review-modal-title"
  closedby="any"
>
  <div class="modal-header">
    <h2 id="review-modal-title">{t.reviewTitle}</h2>
    <button
      type="button"
      class="close-btn"
      aria-label={t.closeLabel}
      onclick={() => reviewDialog?.close()}
    >
      <XIcon aria-hidden="true" />
    </button>
  </div>
  <p class="modal-desc">{t.reviewDesc}</p>

  <div class="tabs">
    <button
      type="button"
      class="tab"
      aria-pressed={reviewTab === 'pending'}
      onclick={() => (reviewTab = 'pending')}
    >
      {t.tabPending} ({submissions.filter((s) => s.status === 'pending')
        .length})
    </button>
    <button
      type="button"
      class="tab"
      aria-pressed={reviewTab === 'approved'}
      onclick={() => (reviewTab = 'approved')}
    >
      {t.tabApproved} ({submissions.filter((s) => s.status === 'approved')
        .length})
    </button>
    <button
      type="button"
      class="tab"
      aria-pressed={reviewTab === 'rejected'}
      onclick={() => (reviewTab = 'rejected')}
    >
      {t.tabRejected} ({submissions.filter((s) => s.status === 'rejected')
        .length})
    </button>
  </div>

  {#if reviewError}
    <p class="msg error" role="alert">{reviewError}</p>
  {/if}

  {#if loadingSubs}
    <p class="empty-review">Loading...</p>
  {:else if filteredSubs.length === 0}
    <p class="empty-review">{t.reviewEmpty}</p>
  {:else}
    <div class="sub-list">
      {#each filteredSubs as sub (sub.id)}
        <article class="sub-card">
          <div class="sub-top">
            <span class="sub-badge"
              >L{sub.difficulty} · {DOMAIN_LABELS[locale][sub.domain]}</span
            >
            <span class="sub-lang">{sub.languages.join(' / ')}</span>
            <span class="sub-topic">{sub.topicName}</span>
            {#if sub.isOwnerBypass}
              <span class="sub-bypass">[{t.bypassBadge}]</span>
            {:else if sub.submittedBy}
              <span class="sub-by">{t.submittedByLabel}: {sub.submittedBy}</span
              >
            {/if}
          </div>
          <a
            href={sub.url}
            target="_blank"
            rel="noopener noreferrer"
            class="sub-link"
          >
            {sub.title}
            <ArrowUpRight aria-hidden="true" />
          </a>
          <p class="sub-prep">
            <strong>Math:</strong>
            {sub.prep.math.join(', ')} ·
            <strong>DSA:</strong>
            {sub.prep.dsa.join(', ')} ·
            <strong>Core:</strong>
            {sub.prep.core.join(', ')}
          </p>
          <div class="sub-actions">
            {#if sub.status !== 'approved'}
              <button
                type="button"
                class="act-btn approve"
                onclick={() => moderate(sub.id, 'approve')}
              >
                <CheckIcon aria-hidden="true" />
                {t.approveBtn}
              </button>
            {/if}
            {#if sub.status === 'pending'}
              <button
                type="button"
                class="act-btn reject"
                onclick={() => moderate(sub.id, 'reject')}
              >
                <XIcon aria-hidden="true" />
                {t.rejectBtn}
              </button>
            {/if}
            <button
              type="button"
              class="act-btn delete"
              onclick={() => moderate(sub.id, 'delete')}
            >
              <TrashIcon aria-hidden="true" />
              {t.deleteBtn}
            </button>
          </div>
        </article>
      {/each}
    </div>
  {/if}
</dialog>

<style>
  .modal {
    width: min(44rem, calc(100vw - 2rem));
    max-height: 90dvh;
    overflow-y: auto;
    padding: 1.25rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.5rem;
    background: var(--color-bg);
    color: var(--color-text);
  }

  .modal::backdrop {
    background: var(--color-overlay);
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.65rem;
  }

  h2 {
    font-family: var(--font-mono);
    font-size: 1rem;
    font-weight: 700;
    color: var(--color-accent);
  }

  .close-btn {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border: 1px solid var(--color-border);
    border-radius: 0.375rem;
    background: transparent;
  }

  .notice {
    margin-bottom: 0.875rem;
    padding: 0.5rem 0.75rem;
    border: 1px dashed var(--color-border-strong);
    border-radius: 0.375rem;
    background: var(--color-bg-sunken);
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: var(--color-prompt);
  }

  .notice.owner-notice {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }

  .modal-desc {
    margin-bottom: 0.75rem;
    font-size: 0.875rem;
    color: var(--color-text-secondary);
  }

  .modal-form {
    display: grid;
    gap: 0.75rem;
  }

  .two-col {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }

  .three-col {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.75rem;
  }

  .field {
    display: grid;
    gap: 0.25rem;
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: var(--color-text-secondary);
  }

  .field input,
  .field select {
    width: 100%;
    height: 2.375rem;
    padding: 0 0.65rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.375rem;
    background: var(--color-bg-sunken);
    color: var(--color-text);
    font-family: var(--font-mono);
    font-size: 0.8125rem;
  }

  .field input:focus-visible,
  .field select:focus-visible {
    outline: none;
    border-color: var(--color-accent);
  }

  .prep-fieldset {
    display: grid;
    gap: 0.65rem;
    margin: 0;
    padding: 0.75rem;
    border: 1px solid var(--color-border);
    border-radius: 0.375rem;
  }

  .prep-fieldset legend {
    padding-inline: 0.35rem;
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: var(--color-accent);
  }

  .msg {
    font-family: var(--font-mono);
    font-size: 0.8125rem;
  }

  .msg.error {
    color: var(--color-lvl-4);
  }

  .msg.ok {
    color: var(--color-accent);
  }

  .submit-btn {
    height: 2.5rem;
    padding-inline: 1rem;
    border: 1px solid var(--color-accent);
    border-radius: 0.375rem;
    background: var(--color-accent);
    color: var(--color-text-inverse);
    font-family: var(--font-mono);
    font-size: 0.875rem;
    font-weight: 700;
  }

  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-bottom: 0.875rem;
  }

  .tab {
    padding: 0.35rem 0.75rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.375rem;
    background: transparent;
    font-family: var(--font-mono);
    font-size: 0.75rem;
  }

  .tab[aria-pressed='true'] {
    border-color: var(--color-accent);
    background: var(--color-bg-sunken);
    color: var(--color-accent);
    font-weight: 700;
  }

  .empty-review {
    padding: 1.5rem 0;
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    color: var(--color-text-secondary);
  }

  .sub-list {
    display: grid;
    gap: 0.75rem;
  }

  .sub-card {
    display: grid;
    gap: 0.4rem;
    padding: 0.875rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.375rem;
    background: var(--color-bg-sunken);
  }

  .sub-top {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    font-family: var(--font-mono);
    font-size: 0.75rem;
  }

  .sub-badge {
    color: var(--color-prompt);
    font-weight: 700;
  }

  .sub-lang {
    color: var(--color-accent);
    font-weight: 600;
  }

  .sub-bypass {
    color: var(--color-accent);
  }

  .sub-by,
  .sub-topic {
    color: var(--color-text-secondary);
  }

  .sub-link {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .sub-link :global(svg) {
    width: 0.95rem;
    height: 0.95rem;
  }

  .sub-prep {
    font-size: 0.75rem;
    color: var(--color-text-secondary);
  }

  .sub-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.25rem;
  }

  .act-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.3rem 0.65rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.375rem;
    background: var(--color-bg);
    font-family: var(--font-mono);
    font-size: 0.75rem;
    font-weight: 600;
  }

  .act-btn :global(svg) {
    width: 0.875rem;
    height: 0.875rem;
  }

  .act-btn.approve {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }

  .act-btn.reject {
    border-color: var(--color-prompt);
    color: var(--color-prompt);
  }

  .act-btn.delete {
    border-color: var(--color-lvl-4);
    color: var(--color-lvl-4);
  }

  @media (max-width: 40rem) {
    .two-col,
    .three-col {
      grid-template-columns: 1fr;
    }
  }
</style>
