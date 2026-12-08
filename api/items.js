// Liste de courses : ajouter (POST), cocher / quantité (PATCH), supprimer (DELETE ?id= ou ?done=1).
const { db, guard, fail, body, notifier } = require('./_lib');

const CATS = ['fruits', 'frais', 'epicerie', 'surgeles', 'boissons', 'maison', 'autre'];

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  try {
    const p = await db();
    if (req.method === 'POST') {
      const b = body(req);
      const name = String(b.name || '').trim().slice(0, 120);
      const cat = CATS.includes(b.cat) ? b.cat : 'autre';
      if (!name) return res.status(400).json({ error: 'Nom manquant' });
      const qty = Math.min(99, Math.max(1, Math.round(Number(b.qty) || 1)));
      const r = await p.query('INSERT INTO items (name, cat, qty) VALUES ($1, $2, $3) RETURNING id, name, cat, done, urgent, qty', [name, cat, qty]);
      return res.status(200).json(r.rows[0]);
    }
    if (req.method === 'PATCH') {
      const b = body(req);
      if (typeof b.urgent === 'boolean') {
        const r = await p.query('UPDATE items SET urgent = $1 WHERE id = $2 AND urgent <> $1 RETURNING name', [b.urgent, Number(b.id)]);
        if (b.urgent && r.rows[0]) {
          const n = await p.query('SELECT count(*)::int AS n FROM items WHERE urgent AND NOT done');
          try { await notifier(p, '🔴 Urgent : ' + r.rows[0].name, 'À acheter vite !', req.headers['x-push-endpoint'], n.rows[0].n); } catch (e) {}
        }
      }
      if (b.qty != null) {
        const q = Math.min(99, Math.max(1, Math.round(Number(b.qty) || 1)));
        await p.query('UPDATE items SET qty = $1 WHERE id = $2', [q, Number(b.id)]);
      }
      if (typeof b.done === 'boolean') await p.query('UPDATE items SET done = $1 WHERE id = $2', [b.done, Number(b.id)]);
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'DELETE') {
      if (req.query.done === '1') await p.query('DELETE FROM items WHERE done = TRUE');
      else await p.query('DELETE FROM items WHERE id = $1', [Number(req.query.id)]);
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Méthode non autorisée' });
  } catch (e) { fail(res, e); }
};
