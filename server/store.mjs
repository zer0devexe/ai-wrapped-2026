import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

const accountFields = [
  'id', 'provider', 'mode', 'label', 'handle', 'subscriptionMonthlyUsd', 'maskedKey',
  'connectedAt', 'conversationCount', 'messageCount', 'totalTokens', 'verifiedOnline', 'note'
];

function safeAccount(account) {
  return Object.fromEntries(accountFields.filter(field => {
    const value = account[field];
    return ['string', 'number', 'boolean'].includes(typeof value)
      && (field !== 'maskedKey' || value === '' || typeof value === 'string' && value.includes('***'));
  }).map(field => [field, account[field]]));
}

export function createStore({ stateFilePath = '.data/state.json', inMemory = false } = {}) {
  const filename = resolve(stateFilePath);
  let state = { accounts: [], conversations: [] };
  let loaded;
  let queue = Promise.resolve();

  function load() {
    loaded ??= (async () => {
      if (inMemory) return;
      try {
        const saved = JSON.parse(await readFile(filename, 'utf8'));
        if (!Array.isArray(saved.accounts) || !Array.isArray(saved.conversations)) {
          throw new Error('Invalid saved state');
        }
        state = { accounts: saved.accounts.map(safeAccount), conversations: saved.conversations };
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    })();
    return loaded;
  }

  async function persist(next) {
    if (inMemory) return;
    await mkdir(dirname(filename), { recursive: true, mode: 0o700 });
    const temporary = `${filename}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, JSON.stringify(next), { mode: 0o600, flag: 'wx' });
      await rename(temporary, filename);
    } finally {
      await rm(temporary, { force: true });
    }
  }

  function mutate(update) {
    const operation = queue.then(async () => {
      await load();
      const next = update(state);
      if (next === state) return false;
      await persist(next);
      state = next;
      return true;
    });
    queue = operation.catch(() => {});
    return operation;
  }

  return {
    load,
    save: () => mutate(current => ({ ...current })),
    getAccounts: () => structuredClone(state.accounts),
    getConversations({ provider, accountId, search, limit } = {}) {
      const term = String(search ?? '').trim().toLowerCase();
      const matches = state.conversations.filter(conversation =>
        (!provider || provider === 'all' || conversation.provider === provider)
        && (!accountId || conversation.accountId === accountId)
        && (!term || String(conversation.title ?? '').toLowerCase().includes(term)
          || (conversation.messages || []).some(message => String(message?.content ?? '').toLowerCase().includes(term)))
      );
      return structuredClone(matches.slice(0, limit));
    },
    upsertAccount(account, conversations = []) {
      const sanitized = safeAccount(account);
      const incoming = structuredClone(conversations).map(conversation => ({ ...conversation, accountId: sanitized.id }));
      return mutate(current => ({
        accounts: [...current.accounts.filter(existing => existing.id !== sanitized.id), sanitized],
        conversations: [...current.conversations.filter(existing => existing.accountId !== sanitized.id), ...incoming]
      }));
    },
    removeAccount(accountId) {
      return mutate(current => current.accounts.some(account => account.id === accountId) ? {
        accounts: current.accounts.filter(account => account.id !== accountId),
        conversations: current.conversations.filter(conversation => conversation.accountId !== accountId)
      } : current);
    },
    reset: () => mutate(() => ({ accounts: [], conversations: [] }))
  };
}
