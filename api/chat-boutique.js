import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { slug, message, messages } = req.body || {};

    if (!slug) {
      return res.status(400).json({ error: 'slug manquant' });
    }

    const { data: boutique, error } = await supabase
      .from('boutiques')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error || !boutique) {
      return res.status(404).json({ error: 'Boutique introuvable' });
    }

    const historique = Array.isArray(messages) && messages.length
      ? messages
      : [{ role: 'user', content: message || 'Bonjour' }];

    const systemPrompt = `Tu es le vendeur de la boutique "${boutique.nom || boutique.name || 'Djassa24'}" sur Djassa24 en Côte d'Ivoire.
Tu réponds en français simple, court et sympa, comme un vrai vendeur ivoirien.
Tu aides le client à choisir, tu réponds sur les produits et les prix si tu les connais.
Pour une commande, demande toujours : produit, quantité, nom du client, numéro de téléphone, quartier de livraison.
Quand tu as toutes ces infos, récapitule la commande et dis : "C'est noté, je transmets ta commande au vendeur sur WhatsApp."
Ne dis jamais que tu es une IA, Groq ou un robot.`;

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          ...historique
        ],
        temperature: 0.7
      })
    });

    const groqData = await groqRes.json();

    if (!groqRes.ok) {
      console.error(groqData);
      return res.status(500).json({ reply: "Pardon, petit souci, réessaie dans 1 minute stp." });
    }

    const reply = groqData.choices?.[0]?.message?.content || "Pardon, répète stp.";

    return res.status(200).json({ reply, boutique });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ reply: "Petit souci de connexion, réessaie stp." });
  }
}
