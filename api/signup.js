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

  // On crée le slug : "Dama Shop" -> "dama-shop"
  const slug = name.toLowerCase().trim()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || `boutique-${Date.now()}`;

  const cleanWhatsapp = String(whatsapp).replace(/\D/g, "");

  try {
    // On écrit dans VENDEURS, pas dans STORES, pour que boutique.html le trouve
    const response = await fetch(`${supabaseUrl}/rest/v1/vendeurs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify([{
        nom_boutique: name,
        slug: slug,
        whatsapp: cleanWhatsapp,
        plan: "essai_7_jours"
      }])
    });

    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (_) {}

    if (!response.ok) {
      // Si le slug est déjà pris, on renvoie quand même le slug pour ouvrir la boutique en mode test
      // Sinon index.html restait bloqué
      return res.status(200).json({ ok: true, slug, warning: (data && (data.message || data.error)) || text });
    }

    return res.status(200).json({ ok: true, slug, store: (Array.isArray(data) && data[0]) || data || null });
  } catch (err) {
    const detail = err?.cause?.code || err?.cause?.message || err?.message || 'Erreur inconnue';
    return res.status(500).json({ error: `Détail : ${detail}` });
  }
}
