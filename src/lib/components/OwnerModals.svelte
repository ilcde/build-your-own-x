<script lang="ts">
  import { TEXT, type Locale } from '#lib/i18n.ts';
  import XIcon from '~icons/ph/x';

  let {
    locale,
    ownerEmail,
    loginDialog = $bindable(),
    accountDialog = $bindable(),
    onLoginSuccess,
    onAccountUpdated,
  }: {
    locale: Locale;
    ownerEmail: string | null;
    loginDialog?: HTMLDialogElement;
    accountDialog?: HTMLDialogElement;
    onLoginSuccess: (
      email: string,
      completedKeys: string[],
      pendingCount?: number,
    ) => void;
    onAccountUpdated: (email: string) => void;
  } = $props();

  const t = $derived(TEXT[locale]);

  let loginEmail = $state('');
  let loginPassword = $state('');
  let loginError = $state('');
  let loggingIn = $state(false);

  let currentPassword = $state('');
  let newEmail = $state('');
  let newPassword = $state('');
  let accountError = $state('');
  let accountSuccess = $state('');
  let savingAccount = $state(false);

  async function handleLogin(event: SubmitEvent) {
    event.preventDefault();
    loginError = '';
    loggingIn = true;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        email?: string;
        completedKeys?: string[];
        pendingCount?: number;
        error?: string;
      };
      if (!res.ok || !data.authenticated || !data.email) {
        loginError = data.error ?? 'Login failed';
        return;
      }
      loginPassword = '';
      onLoginSuccess(
        data.email,
        data.completedKeys ?? [],
        data.pendingCount ?? 0,
      );
      loginDialog?.close();
    } catch {
      loginError = 'Network error';
    } finally {
      loggingIn = false;
    }
  }

  async function handleAccountUpdate(event: SubmitEvent) {
    event.preventDefault();
    accountError = '';
    accountSuccess = '';
    savingAccount = true;
    try {
      const res = await fetch('/api/auth/account', {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newEmail: newEmail.trim() || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        email?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        accountError = data.error ?? 'Update failed';
        return;
      }
      currentPassword = '';
      newEmail = '';
      newPassword = '';
      accountSuccess = t.accountUpdated;
      if (data.email) onAccountUpdated(data.email);
    } catch {
      accountError = 'Network error';
    } finally {
      savingAccount = false;
    }
  }
</script>

<dialog
  bind:this={loginDialog}
  class="modal"
  aria-labelledby="login-modal-title"
  closedby="any"
>
  <div class="modal-header">
    <h2 id="login-modal-title">{t.loginTitle}</h2>
    <button
      type="button"
      class="close-btn"
      aria-label={t.closeLabel}
      onclick={() => loginDialog?.close()}
    >
      <XIcon aria-hidden="true" />
    </button>
  </div>
  <p class="modal-desc">{t.loginDesc}</p>
  <form class="modal-form" onsubmit={handleLogin}>
    <label class="field">
      <span>{t.emailLabel}</span>
      <input
        type="email"
        required
        autocomplete="email"
        bind:value={loginEmail}
        placeholder="owner@example.com"
      />
    </label>
    <label class="field">
      <span>{t.passwordLabel}</span>
      <input
        type="password"
        required
        autocomplete="current-password"
        bind:value={loginPassword}
      />
    </label>
    {#if loginError}
      <p class="msg error" role="alert">{loginError}</p>
    {/if}
    <button type="submit" class="submit-btn" disabled={loggingIn}>
      {loggingIn ? t.signingIn : t.signInBtn}
    </button>
  </form>
</dialog>

<dialog
  bind:this={accountDialog}
  class="modal"
  aria-labelledby="account-modal-title"
  closedby="any"
>
  <div class="modal-header">
    <h2 id="account-modal-title">{t.accountTitle}</h2>
    <button
      type="button"
      class="close-btn"
      aria-label={t.closeLabel}
      onclick={() => accountDialog?.close()}
    >
      <XIcon aria-hidden="true" />
    </button>
  </div>
  <p class="modal-desc">{t.accountDesc}</p>
  <p class="current-owner">
    <span>{t.emailLabel}:</span>
    <strong>{ownerEmail}</strong>
  </p>
  <form class="modal-form" onsubmit={handleAccountUpdate}>
    <label class="field">
      <span>{t.currentPasswordLabel}</span>
      <input
        type="password"
        required
        autocomplete="current-password"
        bind:value={currentPassword}
      />
    </label>
    <label class="field">
      <span>{t.newEmailLabel}</span>
      <input
        type="email"
        autocomplete="email"
        bind:value={newEmail}
        placeholder={ownerEmail ?? ''}
      />
    </label>
    <label class="field">
      <span>{t.newPasswordLabel}</span>
      <input
        type="password"
        minlength="8"
        autocomplete="new-password"
        bind:value={newPassword}
      />
    </label>
    {#if accountError}
      <p class="msg error" role="alert">{accountError}</p>
    {/if}
    {#if accountSuccess}
      <p class="msg ok" role="status">{accountSuccess}</p>
    {/if}
    <button type="submit" class="submit-btn" disabled={savingAccount}>
      {savingAccount ? t.saving : t.saveAccountBtn}
    </button>
  </form>
</dialog>

<style>
  .modal {
    width: min(28rem, calc(100vw - 2rem));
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
    margin-bottom: 0.5rem;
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

  .modal-desc {
    margin-bottom: 0.875rem;
    font-size: 0.875rem;
    color: var(--color-text-secondary);
  }

  .current-owner {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-bottom: 0.875rem;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--color-border);
    border-radius: 0.375rem;
    background: var(--color-bg-sunken);
    font-family: var(--font-mono);
    font-size: 0.8125rem;
  }

  .modal-form {
    display: grid;
    gap: 0.75rem;
  }

  .field {
    display: grid;
    gap: 0.3rem;
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: var(--color-text-secondary);
  }

  .field input {
    width: 100%;
    height: 2.5rem;
    padding: 0 0.75rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 0.375rem;
    background: var(--color-bg-sunken);
    font-family: var(--font-mono);
    font-size: 0.875rem;
  }

  .field input:focus-visible {
    outline: none;
    border-color: var(--color-accent);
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

  .submit-btn:disabled {
    opacity: 0.6;
    cursor: wait;
  }
</style>
