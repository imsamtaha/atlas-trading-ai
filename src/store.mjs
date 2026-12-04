import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { initialState } from './domain.mjs';

export function sqliteStore(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path, { timeout: 5000 });
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS state (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, payload TEXT NOT NULL)`);
  const select = db.prepare('SELECT revision, payload FROM state WHERE id = ?');
  const create = db.prepare('INSERT OR IGNORE INTO state VALUES (?, 0, ?)');
  const update = db.prepare('UPDATE state SET revision = ?, payload = ? WHERE id = ? AND revision = ?');
  return {
    async read(id) {
      create.run(id, JSON.stringify(initialState()));
      const row = select.get(id);
      return { revision: row.revision, payload: JSON.parse(row.payload) };
    },
    async write(id, revision, payload) {
      return update.run(revision + 1, JSON.stringify(payload), id, revision).changes === 1;
    },
    close() { db.close(); },
  };
}

export function supabaseStore({ url, secret }) {
  const headers = { apikey: secret, 'content-type': 'application/json' };
  if (!secret.startsWith('sb_secret_')) headers.authorization = `Bearer ${secret}`;
  const endpoint = `${url}/rest/v1/atlas_cc_state`;
  async function request(query, options = {}) {
    const response = await fetch(endpoint + query, {
      ...options, headers: { ...headers, ...options.headers }, signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Data store HTTP ${response.status}`);
    return response.json();
  }
  return {
    async read(id) {
      const [row] = await request(`?id=eq.${encodeURIComponent(id)}&select=revision,payload`);
      if (!row) throw new Error('Workspace state was not provisioned');
      return row;
    },
    async write(id, revision, payload) {
      const rows = await request(`?id=eq.${encodeURIComponent(id)}&revision=eq.${revision}`, {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ revision: revision + 1, payload }),
      });
      return rows.length === 1;
    },
  };
}

export async function mutate(store, id, revise) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const { revision, payload } = await store.read(id);
    const change = revise(payload);
    if (!change.next || await store.write(id, revision, change.next)) return change.value;
  }
  const error = new Error('Workspace changed concurrently');
  error.status = 409;
  throw error;
}
