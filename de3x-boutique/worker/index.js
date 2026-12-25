// Programme Cloudflare de DE3X WEAR.
// - Le site (pages, images, données) est servi tel quel par Cloudflare.
// - Une seule adresse en plus, POST /api/panier : crée ou met à jour le panier Spreadshirt
//   avec l'API officielle (ressource Baskets), et renvoie les prix et le lien de paiement.
// La clé Spreadshirt (secret SPREADSHIRT_API_KEY, réglé dans Cloudflare) ne sort jamais d'ici.

const SHOP_ID = '100809975';
const API = 'https://api.spreadshirt.net/api/v1/baskets';
const MAX_LIGNES = 20;
const MAX_QUANTITE = 10;

const json = (corps, status = 200) => new Response(JSON.stringify(corps), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
});
const arrondi = n => Math.round(Number(n || 0) * 100) / 100;

// Vérifie la demande du navigateur ; renvoie null si elle n'est pas conforme.
function lireDemande(corps) {
  if (!corps || typeof corps !== 'object' || !Array.isArray(corps.lignes)) return null;
  const { basketId = null, lignes } = corps;
  if (basketId !== null && !(typeof basketId === 'string' && /^[0-9a-f-]{36}$/i.test(basketId))) return null;
  if (lignes.length > MAX_LIGNES) return null;
  const propres = [];
  for (const l of lignes) {
    const ok = l && typeof l.sellableId === 'string' && /^[A-Za-z0-9]{1,40}-\d{1,6}-\d{1,4}$/.test(l.sellableId)
      && /^\d{1,6}$/.test(String(l.couleur)) && /^\d{1,6}$/.test(String(l.taille))
      && Number.isInteger(l.quantite) && l.quantite >= 1 && l.quantite <= MAX_QUANTITE;
    if (!ok) return null;
    propres.push({ sellableId: l.sellableId, couleur: String(l.couleur), taille: String(l.taille), quantite: l.quantite });
  }
  return { basketId, lignes: propres };
}

const articleSpreadshirt = l => ({
  quantity: l.quantite,
  element: { id: l.sellableId, type: 'sprd:sellable', shop: { id: SHOP_ID },
    properties: [{ key: 'size', value: l.taille }, { key: 'appearance', value: l.couleur }] },
});

class Indisponible extends Error {}

async function panierSpreadshirt(cle, { basketId, lignes }) {
  const headers = {
    authorization: `SprdAuth apiKey="${cle}"`,
    'user-agent': 'DE3X-Boutique/1.0 (https://de3xwear.fr; de3xofficiel@gmail.com)',
    accept: 'application/json',
  };
  const appel = (url, options = {}) => fetch(url, {
    ...options, headers: { ...headers, ...(options.body ? { 'content-type': 'application/json' } : {}) },
  });
  const corps = JSON.stringify({ basketItems: lignes.map(articleSpreadshirt) });
  let id = null;
  if (basketId) {
    const r = await appel(`${API}/${basketId}?mediaType=json`, { method: 'PUT', body: corps });
    // Panier expiré, déjà commandé ou refusé : on en crée simplement un nouveau ci-dessous.
    if (r.ok) id = basketId;
  }
  if (!id) {
    const r = await appel(`${API}?mediaType=json`, { method: 'POST', body: corps });
    if (!r.ok) throw new Indisponible(`POST ${r.status}`);
    id = (await r.json()).id;
    if (!id) throw new Indisponible('POST sans id');
  }
  // Toujours relire : prix, promotions, frais de port et lien de paiement viennent de Spreadshirt.
  const r = await appel(`${API}/${id}?mediaType=json&locale=fr_FR`);
  if (!r.ok) throw new Indisponible(`GET ${r.status}`);
  return r.json();
}

function reponse(p) {
  const lignes = (p.basketItems || []).map(it => {
    const pr = Object.fromEntries((it.element?.properties || []).map(x => [x.key, String(x.value)]));
    return {
      sellableId: it.element?.id, couleur: pr.appearance, taille: pr.size, quantite: it.quantity,
      description: it.description || '', couleurNom: pr.appearanceLabel || '', tailleNom: pr.sizeLabel || '',
      prix: arrondi(it.price?.display ?? it.priceItem?.display),
    };
  });
  return {
    basketId: p.id, lignes,
    sousTotal: arrondi(p.priceItems?.display), port: arrondi(p.shipping?.price?.display), total: arrondi(p.priceTotal?.display),
    paiement: (p.links || []).find(l => l.type === 'shopCheckout')?.href || null,
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (url.pathname !== '/api/panier') return json({ erreur: 'introuvable' }, 404);
    if (request.method !== 'POST') return json({ erreur: 'méthode' }, 405);
    const origine = request.headers.get('origin');
    if (origine && origine !== url.origin) return json({ erreur: 'origine' }, 403);
    let demande;
    try { demande = lireDemande(await request.json()); } catch { demande = null; }
    if (!demande) return json({ erreur: 'demande' }, 400);
    if (!demande.lignes.length) return json({ basketId: null, lignes: [], sousTotal: 0, port: 0, total: 0, paiement: null });
    if (!env.SPREADSHIRT_API_KEY) return json({ erreur: 'indisponible' }, 503);
    try {
      return json(reponse(await panierSpreadshirt(env.SPREADSHIRT_API_KEY, demande)));
    } catch (e) {
      console.log('panier Spreadshirt :', e.message);
      return json({ erreur: 'indisponible' }, 502);
    }
  },
};
