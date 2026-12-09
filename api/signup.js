export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const { name, whatsapp, products } = req.body || {};
  if (!name || !whatsapp || !products) {
    return res.status(400).json({ error: 'Champs obligatoires manquants' });
  }

  const supabaseUrl = "https://xbottljgclefneasygic.supabase.co";
  const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhib3R0bGpnY2llZm5lYXN5Z2ljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4OTM2MDYsImV4cCI6MjExMTQ2OTYwNn0.rtz3GI27V6kKcGwaFfGs5NgXu2aeNd6mNpwA3KOercg ";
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
    const detail = err?.cause?.code || err?.cause?.message || err?.message || 'Erreur inconnue';
    return res.status(500).json({ error: `Détail : ${detail}` });
  }
}
