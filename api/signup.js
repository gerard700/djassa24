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

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.message || 'Erreur insertion Supabase'
      });
    }

    return res.status(200).json({ ok: true, store: data[0] || null });
  } catch (err) {
    return res.status(500).json({
      error: err.message || 'Erreur serveur Vercel'
    });
  }
}
