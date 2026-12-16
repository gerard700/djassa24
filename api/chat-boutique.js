// api/chat-boutique.js - Discuter avec le vendeur - Djassa24
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const { message, slug } = req.body || {};
  if (!message || !slug) {
    return res.status(400).json({ error: 'Message et boutique manquants' });
  }

  const supabaseUrl = "https://xbottljgciefneasygic.supabase.co";
  const supabaseKey = "sb_publishable_McLJyo5Rxs63cSJci6lGlg_bPbRWVuZ";

  try {
    // 1. On récupère la boutique comme dans boutique.html
    let vendeur = null;
    const resVendeur = await fetch(`${supabaseUrl}/rest/v1/vendeurs?lien_boutique=eq.${slug}&select=*`, {
      headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
    });
    const vendeurs = await resVendeur.json();
    if (Array.isArray(vendeurs) && vendeurs[0]) vendeur = vendeurs[0];

    if (!vendeur) {
      const resVendeur2 = await fetch(`${supabaseUrl}/rest/v1/vendeurs?slug=eq.${slug}&select=*`, {
        headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
      });
      const vendeurs2 = await resVendeur2.json();
      if (Array.isArray(vendeurs2) && vendeurs2[0]) vendeur = vendeurs2[0];
    }

    if (!vendeur) {
      return res.status(404).json({ reponse: "Boutique introuvable, contacte le vendeur sur WhatsApp." });
    }

    // 2. On récupère les produits de CETTE boutique
    const resProd = await fetch(`${supabaseUrl}/rest/v1/produits?vendeur_id=eq.${vendeur.id}&disponible=eq.true&select=*&order=created_at.desc`, {
      headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
    });
    const produits = await resProd.json();
    const listeProduits = Array.isArray(produits) ? produits : [];

    // 3. Le vendeur répond - comme une vendeuse de Bouaké
    const msgLower = message.toLowerCase();
    const formatFCFA = (n) => new Intl.NumberFormat("fr-FR").format(Number(n || 0)) + " FCFA";
    const nomBoutique = vendeur.nom_boutique || "la boutique";
    const ville = vendeur.ville || vendeur.city || "Bouaké";
    const paiement = vendeur.paiement || vendeur.moyens_paiement || "Wave, Orange Money, MTN";

    const produitTrouve = listeProduits.find(p =>
      msgLower.includes((p.nom || "").toLowerCase()) ||
      (p.marque && msgLower.includes(p.marque.toLowerCase()))
    );

    let reponse = "";

    if (produitTrouve) {
      reponse = `Oui on a ${produitTrouve.nom} à ${formatFCFA(produitTrouve.prix)}. ${produitTrouve.description || ''} Tu veux combien ? Dis-moi ton nom et ton quartier à ${ville} pour la livraison.`;
    } else if (msgLower.includes("bonjour") || msgLower.includes("salut") || msgLower.includes("bjr") || msgLower.includes("cc")) {
      const top3 = listeProduits.slice(0, 3).map(p => p.nom).join(', ') || "nos nouveautés";
      reponse = `Bonjour 👋 Bienvenue chez ${nomBoutique}. Tu cherches quoi aujourd'hui ? On a ${top3}. Dis-moi le produit que tu veux.`;
    } else if (msgLower.includes("livraison")) {
      reponse = `Pour la livraison à ${ville}, dis-moi ton quartier et je te confirme. Tu paies par ${paiement} ?`;
    } else if (msgLower.includes("prix") || msgLower.includes("combien") || msgLower.includes("liste") || msgLower.includes("catalogue")) {
      if (!listeProduits.length) reponse = `Pour le moment on n'a pas encore publié de produits, mais dis-moi ce que tu cherches, je vais voir.`;
      else reponse = `Voici nos prix chez ${nomBoutique} : ${listeProduits.slice(0, 5).map(p => `${p.nom} : ${formatFCFA(p.prix)}`).join(', ')}. Dis-moi lequel tu veux commander.`;
    } else if (msgLower.includes("commander") || msgLower.includes("je veux") || msgLower.includes("je prends")) {
      reponse = `D'accord, je te prépare ça. C'est quel produit tu veux ? Et c'est pour livraison où ? Donne-moi ton nom + quartier.`;
    } else if (msgLower.includes("merci")) {
      reponse = `De rien, c'est avec plaisir 😊 N'hésite pas si tu veux commander, je suis là.`;
    } else {
      reponse = `D'accord, dis-moi quel produit tu veux chez ${nomBoutique} et ton quartier pour la livraison, je te prépare la commande tout de suite.`;
    }

    return res.status(200).json({ reponse, boutique: nomBoutique, produits_count: listeProduits.length });

  } catch (err) {
    return res.status(500).json({ reponse: "Désolé, j'ai un petit souci de connexion. Réessaie ou envoie-moi un message sur WhatsApp." });
  }
}
