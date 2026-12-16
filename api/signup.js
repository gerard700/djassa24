export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const { nom_boutique, lien_boutique, whatsapp, password } = req.body || {};
  if (!nom_boutique || !whatsapp || !password) {
    return res.status(400).json({ error: 'Champs obligatoires manquants' });
  }

  const supabaseUrl = "https://xbottljgclefneasygic.supabase.co";
  const supabaseKey = "sb_publishable_McLJyo5Rxs63cSJci6lGlg_bPbRWVuZ";

  // Même règle que dashboard.html : "Dama Shop" -> "dama-shop"
  const slug = (lien_boutique || nom_boutique).toLowerCase().trim()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || `boutique-${Date.now()}`;

  const cleanWhatsapp = String(whatsapp).replace(/\D/g, "");
  // Même email secret que dashboard.html
  const fakeEmail = `${cleanWhatsapp}@djassa24.com`;

  try {
    // 1. On crée le compte Auth (email + password)
    const authRes = await fetch(`${supabaseUrl}/auth/v1/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`
      },
      body: JSON.stringify({
        email: fakeEmail,
        password: password
      })
    });

    const authText = await authRes.text();
    let authData = null;
    try { authData = authText ? JSON.parse(authText) : null; } catch (_) {}
    if (!authRes.ok) {
      return res.status(400).json({ error: authData?.msg || authData?.message || authText || 'Erreur création compte' });
    }

    const userId = authData?.user?.id || null;
    const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

    // 2. On écrit dans VENDEURS avec les mêmes noms que dashboard.html et boutique.html
    const response = await fetch(`${supabaseUrl}/rest/v1/vendeurs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify([{
        id: userId,
        nom_boutique: nom_boutique,
        lien_boutique: slug,
        slug: slug,
        whatsapp: cleanWhatsapp,
        email: fakeEmail,
        subscription_status: 'trial',
        trial_ends_at: trialEndsAt,
        plan: 'essai_14_jours'
      }])
    });

    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (_) {}

    if (!response.ok) {
      return res.status(200).json({ ok: true, slug, warning: (data && (data.message || data.error)) || text });
    }

    return res.status(200).json({ ok: true, slug, store: (Array.isArray(data) && data[0]) || data || null });
  } catch (err) {
    const detail = err?.cause?.code || err?.cause?.message || err?.message || 'Erreur inconnue';
    return res.status(500).json({ error: `Détail : ${detail}` });
  }
}
