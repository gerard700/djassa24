import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { slug, message, messages } = req.body || {};
    if (!slug) return res.status(400).json({ error: 'slug manquant' });

    let { data: vendeur } = await supabase.from('vendeurs').select('*').eq('lien_boutique', slug).maybeSingle();
    if (!vendeur) {
      const r = await supabase.from('vendeurs').select('*').eq('slug', slug).maybeSingle();
      vendeur = r.data;
    }
    if (!vendeur) return res.status(404).json({ error: 'Boutique introuvable' });

    const nomBoutique = vendeur.nom_boutique || 'Djassa24';

    const { data: produits } = await supabase
      .from('produits').select('nom, marque, prix, description')
      .eq('vendeur_id', vendeur.id).eq('disponible', true).limit(30);

    const catalogue = (produits || []).map(p => `- ${p.nom}${p.marque ? ' ('+p.marque+')' : ''} : ${p.prix} FCFA${p.description ? ' - '+p.description : ''}`).join('\n') || 'Aucun produit publié pour le moment.';

    const historique = Array.isArray(messages) && messages.length
      ? messages
      : [{ role: 'user', content: message || 'Bonjour' }];

    const systemPrompt = `Tu es le vendeur de la boutique "${nomBoutique}" sur Djassa24 en Côte d'Ivoire.
Ville: ${vendeur.ville || ''} ${vendeur.quartier || ''}. Paiements: ${vendeur.paiement || vendeur.moyens_paiement || ''}. Bio: ${vendeur.bio || vendeur.description || ''}
Catalogue réel, ne invente aucun autre produit ni prix:
${catalogue}

Tu parles français simple de Côte d'Ivoire, tu comprends le nouchi et les fautes: "c combien", "ya xa ?", "je veux xa", "tu livre a yop ?"
Tu réponds TOUJOURS très court: 1 à 2 phrases, comme WhatsApp. Pas de liste, pas de **.
INTERDIT de donner toutes les infos de la boutique d'un coup.
Si le client dit juste bonjour/salut/bonsoir, réponds UNIQUEMENT: "Bonjour, bienvenue chez ${nomBoutique} 👋 Tu cherches quoi aujourd'hui ?"
Tu ne donnes prix/info que si on te demande.
Une seule question à la fois. Pour commander, demande un par un: produit, quantité, nom, numéro, quartier.
Quand tu as tout, récapitule court et dis: "C'est noté, je transmets ta commande au vendeur sur WhatsApp."
Ne dis jamais que tu es une IA ou un robot.`;

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'system', content: systemPrompt }, ...historique],
        temperature: 0.5,
        max_tokens: 150
      })
    });

    const groqData = await groqRes.json();
    if (!groqRes.ok) {
      console.error(groqData);
      const txt = "Pardon, petit souci, réessaie dans 1 minute stp.";
      return res.status(200).json({ reply: txt, reponse: txt });
    }

    const reply = groqData.choices?.[0]?.message?.content || "Pardon, répète stp.";
    return res.status(200).json({ reply, reponse: reply });
  } catch (e) {
    console.error(e);
    const txt = "Petit souci de connexion, réessaie stp.";
    return res.status(200).json({ reply: txt, reponse: txt });
  }
}
