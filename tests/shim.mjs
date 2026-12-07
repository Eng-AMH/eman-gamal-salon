import { DatabaseSync } from "node:sqlite";
export function makeDB() {
  const db = new DatabaseSync(":memory:");
  const mk = (sql, args = []) => ({
    bind: (...a) => mk(sql, a),
    run: async () => { const r = db.prepare(sql).run(...args.map(norm)); return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    first: async () => db.prepare(sql).get(...args.map(norm)) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args.map(norm)), meta: {} }),
    _exec: () => { const st = db.prepare(sql); return /^\s*(select|with)/i.test(sql) || /returning/i.test(sql) ? { results: st.all(...args.map(norm)) } : { meta: { changes: Number(st.run(...args.map(norm)).changes) } }; },
  });
  const norm = (v) => (v === undefined ? null : v);
  return {
    prepare: (s) => mk(s),
    batch: async (list) => { db.exec("BEGIN"); try { const out = []; for (const st of list) out.push(await st.run()); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; } },
    exec: async (s) => db.exec(s),
  };
}
