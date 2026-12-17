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

    const nomBoutique = boutique.nom || boutique.name || 'Djassa24';

    const historique = Array.isArray(messages) && messages.length
      ? messages
      : [{ role: 'user', content: message || 'Bonjour' }];

    const systemPrompt = `Tu es le vendeur de la boutique "${nomBoutique}" sur Djassa24 en Côte d'Ivoire.
Tu parles français simple de Côte d'Ivoire. Tu comprends le nouchi, l'argot et les fautes d'orthographe. Exemple : "c combien", "ya xa ?", "je veux xa", "tu livre a yop ?" tu dois comprendre.
Tu réponds TOUJOURS très court : 1 à 2 phrases maximum, comme un message WhatsApp.
INTERDIT de donner toutes les informations du vendeur ou de la boutique d'un coup. INTERDIT de faire une liste.
Si le client dit juste "bonjour", "salut", "bonsoir", tu réponds UNIQUEMENT : "Bonjour, bienvenue chez ${nomBoutique} 👋 Tu cherches quoi aujourd'hui ?" et rien d'autre.
Tu ne donnes un prix, un numéro, une adresse ou une info que si le client le demande précisément.
Tu poses UNE seule question à la fois.
Pour une commande, demande un par un : d'abord le produit, après la quantité, après le nom, après le numéro, après le quartier de livraison.
Quand tu as toutes les infos de commande, récapitule en court et dis : "C'est noté, je transmets ta commande au vendeur sur WhatsApp."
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
        temperature: 0.5,
        max_tokens: 150
      })
    });

    const groqData = await groqRes.json();

    if (!groqRes.ok) {
      console.error(groqData);
      return res.status(500).json({ reply: "Pardon, petit souci, réessaie dans 1 minute stp." });
    }

    const reply = groqData.choices?.[0]?.message?.content || "Pardon, répète stp.";

    return res.status(200).json({ reply });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ reply: "Petit souci de connexion, réessaie stp." });
  }
}
