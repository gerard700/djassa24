export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const { name, whatsapp, products } = req.body || {};
  if (!name || !whatsapp || !products) {
    return res.status(400).json({ error: 'Champs obligatoires manquants' });
  }

  const supabaseUrl = "https://xbottljgclefneasygic.supabase.co";
  const supabaseKey = "sb_publishable_McLJyo5Rxs63cSJci6lGlg_bPbRWVuZ";

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/stores`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify([{ name, whatsapp, products }])
    });

    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (_) {}

    if (!response.ok) {
      return res.status(response.status).json({
        error: (data && (data.message || data.error)) || text || `Erreur Supabase (${response.status})`
      });
    }

    return res.status(200).json({ ok: true, store: (Array.isArray(data) && data[0]) || data || null });
  } catch (err) {
    const detail = err?.cause?.code || err?.cause?.message || err?.message || 'Erreur inconnue';
    return res.status(500).json({ error: `Détail : ${detail}` });
  }
}
