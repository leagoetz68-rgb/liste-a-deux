// Recettes de la semaine : une page par jour (0 = lundi … 6 = dimanche).
// PUT { day, text } enregistre un jour ; DELETE efface toute la semaine.
const { db, guard, fail, body } = require('./_lib');

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  try {
    const p = await db();
    if (req.method === 'PUT') {
      const b = body(req);
      const day = Number(b.day);
      if (!Number.isInteger(day) || day < 0 || day > 6) return res.status(400).json({ error: 'Jour invalide' });
      const text = String(b.text || '').slice(0, 5000);
      await p.query(
        `INSERT INTO recettes (day, text, updated_at) VALUES ($1, $2, NOW())
         ON CONFLICT (day) DO UPDATE SET text = EXCLUDED.text, updated_at = NOW()`,
        [day, text]
      );
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'DELETE') {
      await p.query('DELETE FROM recettes');
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Méthode non autorisée' });
  } catch (e) { fail(res, e); }
};
