// Cartulaires : exports PDF et EAD d'une notice et liste des notices d'un terme (Inventaire des chartes de Saint-Denis) ;
// les comportements communs viennent du JS de l'ÉLEC.

import { aLAffichage } from '../../../elec/assets/js/elec.customJs.js'

// 1. Export PDF : un button.elec-pdf ouvre une fenêtre d'impression de son unité, de l'unité data-pdf-ref
//    ou du parent de data-pdf-parent ; l'adresse de l'API DTS est lue dans les requêtes déjà faites par la page.
const RE_DTS = /\/api\/dts\/(document|navigation|collection)\b/
const baseDts = u => u.replace(/(\/api\/dts)\/.*$/, '$1')
function apiDts () {
  if (window.elecApiDts) return window.elecApiDts
  const r = performance.getEntriesByType('resource').map(e => e.name).reverse().find(u => RE_DTS.test(u))
  return r ? (window.elecApiDts = baseDts(r)) : null
}
if (window.PerformanceObserver && !window.elecObsDts) { // retient l'adresse dès la première requête vers l'API
  window.elecObsDts = new PerformanceObserver(l => l.getEntries().forEach(e => { if (RE_DTS.test(e.name)) window.elecApiDts = baseDts(e.name) }))
  try { window.elecObsDts.observe({ type: 'resource', buffered: true }) } catch (e) {}
}
function ressourceCourante () {
  const m = location.pathname.match(/\/document\/([^/?#]+)/)
  return m ? decodeURIComponent(m[1]) : null
}
async function uniteDepuisApi (api, ressource, ref) {
  if (!api || !ressource) throw new Error('adresse de l’API DoTS introuvable')
  const r = await fetch(api + '/document?resource=' + encodeURIComponent(ressource) + '&ref=' + encodeURIComponent(ref) + '&mediaType=html')
  if (!r.ok) throw new Error('API DoTS : ' + r.status)
  const d = new DOMParser().parseFromString(await r.text(), 'text/html')
  return d.getElementById('article') || d.body
}
const echapHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
// rend uniques les identifiants de plusieurs unités d'une même page et met à jour les liens internes
function prefixerIds (racine) {
  racine.querySelectorAll('article[id]').forEach(u => {
    const p = u.id + '--'
    u.querySelectorAll('[id]').forEach(x => { x.id = p + x.id })
    u.querySelectorAll('a[href^="#"]').forEach(a => a.setAttribute('href', '#' + p + a.getAttribute('href').slice(1)))
  })
}
function nettoyerPourImpression (racine) {
  racine.querySelectorAll('button.elec-pdf, button.elec-panier, button.elec-ead').forEach(b => b.remove())
  racine.querySelectorAll('details[open]').forEach(d => d.removeAttribute('open'))
}
function fenetreImpression (titre) {
  const w = window.open('', '_blank')
  if (!w) return null
  const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style')).map(n => n.outerHTML).join('\n')
  // police de l'article reportée sur body ; marge et décalage de .document-area annulés pour l'impression
  const police = getComputedStyle(document.querySelector('.document-area #article') || document.body).fontFamily
  w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><base href="' + echapHtml(document.baseURI) + '">' +
    '<title>' + echapHtml(titre) + '</title>' + styles +
    '<style>body{background:#fff;margin:1.5cm;font-family:' + police.replace(/[<>]/g, '') + '} .document-area{margin:0 !important;top:0 !important}' +
    ' .elec-pdf-titre{font-size:1.3rem;margin:0 0 1rem}' +
    ' .elec-pdf-pied{margin-top:2rem;font-size:.85em;color:#555;border-top:1px solid #ccc;padding-top:.5rem}' +
    ' .elec-pdf-attente{color:#555} details > summary{list-style:none} details > summary::-webkit-details-marker{display:none}' +
    ' .document-area article + article{margin-top:1.5rem} @page{margin:1.5cm} @media print{body{margin:0}}</style></head>' +
    '<body><div class="document-area"><div id="article"><p class="elec-pdf-attente">Préparation du document…</p></div></div></body></html>')
  w.document.close()
  return w
}
function remplirEtImprimer (w, titre, noeuds, adresse) {
  const zone = w.document.getElementById('article')
  zone.innerHTML = ''
  if (titre) {
    const h = w.document.createElement('h1')
    h.className = 'elec-pdf-titre'
    h.textContent = titre
    zone.append(h)
  }
  noeuds.forEach(n => zone.append(w.document.importNode(n, true)))
  const pied = w.document.createElement('p')
  pied.className = 'elec-pdf-pied'
  pied.textContent = adresse + ' — consulté le ' + new Date().toLocaleDateString('fr-FR')
  w.document.body.append(pied)
  setTimeout(() => { w.focus(); w.print() }, 400)
}
async function parentDe (api, ressource, ref) {
  const nav = r => fetch(api + '/navigation?resource=' + encodeURIComponent(ressource) + '&ref=' + encodeURIComponent(r)).then(x => x.json())
  const parent = ((await nav(ref)).ref || {}).parent
  if (!parent) throw new Error('unité parente introuvable')
  const titre = (((await nav(parent)).ref || {}).dublinCore || {}).title
  return { ref: parent, titre: titre || parent }
}
async function exporterPdf (bouton) {
  if (bouton.hasAttribute('data-pdf-parent')) {
    const w = fenetreImpression('Préparation…')
    if (!w) return
    try {
      const api = apiDts()
      if (!api) throw new Error('adresse de l’API DoTS introuvable')
      const p = await parentDe(api, ressourceCourante(), bouton.getAttribute('data-pdf-parent'))
      const art = await uniteDepuisApi(api, ressourceCourante(), p.ref)
      nettoyerPourImpression(art)
      prefixerIds(art)
      w.document.title = p.titre
      remplirEtImprimer(w, p.titre, Array.from(art.childNodes), location.origin + location.pathname + '?refId=' + encodeURIComponent(p.ref))
    } catch (e) {
      w.document.getElementById('article').textContent = 'Export impossible : ' + e.message
    }
    return
  }
  const ref = bouton.getAttribute('data-pdf-ref')
  if (!ref) {
    const unite = bouton.closest('[data-pdf]') || bouton.closest('article, section')
    if (!unite) return
    const copie = unite.cloneNode(true)
    nettoyerPourImpression(copie)
    const titre = (unite.getAttribute('data-pdf-titre') || (unite.querySelector('h1, h2, h3') || {}).textContent || document.title).trim()
    const w = fenetreImpression(titre)
    if (w) remplirEtImprimer(w, '', [copie], location.href)
    return
  }
  const titre = bouton.getAttribute('data-pdf-titre') || ref
  const w = fenetreImpression(titre)
  if (!w) return
  try {
    const art = await uniteDepuisApi(apiDts(), ressourceCourante(), ref)
    nettoyerPourImpression(art)
    prefixerIds(art)
    remplirEtImprimer(w, titre, Array.from(art.childNodes), location.origin + location.pathname + '?refId=' + encodeURIComponent(ref))
  } catch (e) {
    w.document.getElementById('article').textContent = 'Export impossible : ' + e.message
  }
}

if (!window.elecPdf) {
  window.elecPdf = true
  document.addEventListener('click', event => {
    const b = event.target.closest('button.elec-pdf')
    if (b) { event.preventDefault(); exporterPdf(b) }
  })
}

// 2. Export EAD : un button.elec-ead télécharge le composant <c id="data-ead-id"> de l'EAD data-ead-src,
//    placé dans un <ead> minimal ; chaque EAD est lu une fois par page.
const EAD_NS = 'urn:isbn:1-931666-22-9'
const eadCache = new Map()
function lireEad (src) {
  if (!eadCache.has(src)) {
    eadCache.set(src, fetch(src).then(r => {
      if (!r.ok) throw new Error('HTTP ' + r.status)
      return r.text()
    }).then(t => new DOMParser().parseFromString(t, 'application/xml')))
  }
  return eadCache.get(src)
}
async function exporterEad (b) {
  const id = b.getAttribute('data-ead-id')
  const libelle = b.textContent
  b.disabled = true
  b.textContent = 'EAD…'
  try {
    const doc = await lireEad(b.getAttribute('data-ead-src'))
    const c = Array.from(doc.getElementsByTagNameNS(EAD_NS, 'c')).find(x => x.getAttribute('id') === id)
    if (!c) throw new Error("notice absente de l'EAD")
    const sortie = document.implementation.createDocument(EAD_NS, 'ead', null)
    const ead = sortie.documentElement
    for (const a of Array.from(doc.documentElement.attributes)) ead.setAttribute(a.name, a.value)
    const entete = doc.getElementsByTagNameNS(EAD_NS, 'eadheader')[0]
    if (entete) ead.append(sortie.importNode(entete, true))
    const archdesc = doc.getElementsByTagNameNS(EAD_NS, 'archdesc')[0]
    const ad = sortie.createElementNS(EAD_NS, 'archdesc')
    if (archdesc) for (const a of Array.from(archdesc.attributes)) ad.setAttribute(a.name, a.value)
    const did = archdesc && Array.from(archdesc.children).find(x => x.localName === 'did')
    if (did) ad.append(sortie.importNode(did, true))
    const dsc = sortie.createElementNS(EAD_NS, 'dsc')
    dsc.append(sortie.importNode(c, true))
    ad.append(dsc)
    ead.append(ad)
    const xml = '<?xml version="1.0" encoding="UTF-8"?>' + String.fromCharCode(10) + new XMLSerializer().serializeToString(sortie)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([xml], { type: 'application/xml' }))
    a.download = id + '.xml'
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
    b.textContent = libelle
  } catch (e) {
    b.textContent = libelle
    b.title = 'Export EAD impossible : ' + e.message
    console.warn('[cartulaires] export EAD', id, e)
  } finally {
    b.disabled = false
  }
}

if (!window.elecEad) {
  window.elecEad = true
  document.addEventListener('click', event => {
    const b = event.target.closest('button.elec-ead')
    if (b) { event.preventDefault(); exporterEad(b) }
  })
}

// Styles des blocs 3 et 4, hors de portée de la CSS de collection : injectés une fois, sans @scope.
function stylesInventaire () {
  if (document.getElementById('isd-hors-scope')) return
  const s = document.createElement('style')
  s.id = 'isd-hors-scope'
  s.textContent = [
    '#isd-resultats{position:fixed;z-index:1000;top:9rem;right:1rem;width:min(28rem,calc(100vw - 2rem));max-height:calc(100vh - 11rem);',
    'display:flex;flex-direction:column;background:#fff;border:1px solid #c9bfc6;border-radius:4px;box-shadow:0 4px 18px rgba(0,0,0,.18);',
    'font:14px/1.45 Roboto,Arial,sans-serif;color:#222}',
    '#isd-resultats header{display:flex;align-items:flex-start;gap:.5rem;padding:.6rem .8rem;border-bottom:1px solid #e4dde2;background:#f8f4f7}',
    '#isd-resultats header p{margin:0;flex:1} #isd-resultats header b{color:#5f004d}',
    '#isd-resultats header small{display:block;color:#555}',
    '#isd-resultats header button{border:0;background:none;font-size:1.4rem;line-height:1;cursor:pointer;color:#5f004d}',
    '#isd-resultats .isd-res-corps{overflow:auto;padding:.3rem .8rem .8rem}',
    '#isd-resultats h4{margin:.7rem 0 .2rem;font-size:.82rem;font-weight:700;color:#555}',
    '#isd-resultats ol{list-style:none;margin:0;padding:0}',
    '#isd-resultats li a{display:block;padding:.25rem .3rem;border-radius:3px;color:#222;text-decoration:none}',
    '#isd-resultats li a:hover{background:#f3edf2} #isd-resultats li a.courante{background:#5f004d;color:#fff}',
    '#isd-resultats li a .isd-res-n{font-weight:700} #isd-resultats li a .isd-res-date{color:#777}',
    '#isd-resultats li a.courante .isd-res-date{color:#eee}',
    '@media(max-width:640px){#isd-resultats{top:auto;right:0;bottom:0;left:0;width:auto;max-height:65dvh;border-radius:12px 12px 0 0;border-left:0;border-right:0;border-bottom:0;box-shadow:0 -4px 18px rgba(0,0,0,.18)}#isd-resultats header{padding:.75rem 1rem}#isd-resultats header button{min-width:2.5rem;min-height:2.5rem}#isd-resultats .isd-res-corps{padding:.4rem .8rem max(.8rem,env(safe-area-inset-bottom))}}',
    '.isd-exports-notice{display:flex;flex-wrap:wrap;align-items:center;gap:.3rem}',
    '.isd-exports-notice[hidden]{display:none}',
    '.isd-exports-notice span{margin-right:.2rem}',
    '.isd-exports-notice :is(button,a){padding:.1rem .5rem;font-size:.8rem;line-height:1.4;color:#5f004d;background:#fff;',
    'border:1px solid #c9bfc6;border-radius:3px;cursor:pointer;text-decoration:none}',
    '.isd-exports-notice :is(button,a):hover{background:#f3edf2;border-color:#5f004d}'
  ].join('')
  document.head.append(s)
}

// Ouvre une notice par le routeur de dots-vue, sinon en rechargeant la page.
function allerA (refId) {
  const routeur = document.querySelector('#app')?.__vue_app__?.config?.globalProperties?.$router
  if (routeur) routeur.push({ path: location.pathname, query: { refId } })
  else location.search = '?refId=' + encodeURIComponent(refId)
}
const refIdCourant = () => new URLSearchParams(location.search).get('refId')

// 3. Liste des notices d'un terme : un button.isd-terme liste, par période, les notices du tome dont le champ
//    data-champ vaut exactement data-terme ; le TEI du tome est lu une fois par page.
const teiCache = new Map()
function lireTei (api, ressource) {
  if (!teiCache.has(ressource)) {
    const p = fetch(api + '/document?resource=' + encodeURIComponent(ressource)).then(r => {
      if (!r.ok) throw new Error('API DoTS : ' + r.status)
      return r.text()
    }).then(t => new DOMParser().parseFromString(t, 'application/xml'))
    p.catch(() => teiCache.delete(ressource))
    teiCache.set(ressource, p)
  }
  return teiCache.get(ressource)
}
const espaces = s => (s || '').replace(/\s+/g, ' ').trim()
function champDeNotice (notice, libelle) { // <label>libellé</label><item>…</item> de la liste gloss de la notice
  const l = Array.from(notice.getElementsByTagName('label')).find(x => espaces(x.textContent) === libelle)
  const i = l && l.nextElementSibling
  return i && i.localName === 'item' ? espaces(i.textContent) : ''
}
function noticesDuTerme (tei, champ, terme) {
  const groupes = []
  Array.from(tei.getElementsByTagName('div')).filter(d => d.getAttribute('type') === 'notice').forEach(n => {
    const porte = Array.from(n.getElementsByTagName('term')).some(t => t.getAttribute('type') === champ && espaces(t.textContent) === terme)
    if (!porte) return
    let p = n.parentElement
    while (p && !(p.localName === 'div' && p.getAttribute('type') !== 'notice' && Array.from(p.children).some(c => c.localName === 'head'))) p = p.parentElement
    const periode = p ? espaces(Array.from(p.children).find(c => c.localName === 'head').textContent) : ''
    if (!groupes.length || groupes[groupes.length - 1].periode !== periode) groupes.push({ periode, notices: [] })
    groupes[groupes.length - 1].notices.push({
      id: n.getAttribute('xml:id'),
      // numéro tel que l'écrit la notice (« n° 3 bis », « notice non numérotée »)
      n: champDeNotice(n, 'Notice numéro') || ('n° ' + (n.getAttribute('n') || '')),
      regeste: champDeNotice(n, 'Regeste bref') || espaces((n.getElementsByTagName('head')[0] || {}).textContent),
      date: champDeNotice(n, 'Date revue par l’éditeur')
    })
  })
  return groupes
}
function marquerCourante () {
  const id = refIdCourant()
  document.querySelectorAll('#isd-resultats li a').forEach(a => a.classList.toggle('courante', a.dataset.ref === id))
  const c = document.querySelector('#isd-resultats li a.courante')
  const corps = c && c.closest('.isd-res-corps')
  if (corps) { // fait défiler la liste, et non la page, jusqu'à la notice en cours
    const r = c.getBoundingClientRect()
    const z = corps.getBoundingClientRect()
    if (r.top < z.top || r.bottom > z.bottom) corps.scrollTop += r.top - z.top - z.height / 3
  }
}
// Tant que la liste est ouverte, le terme est surligné dans la notice affichée ; la page y descend
// après un délai qui laisse dots-vue se placer sur la notice.
let termeActif = null
function surlignerTerme (racine, defiler) {
  document.querySelectorAll('button.isd-terme.isd-surligne').forEach(b => b.classList.remove('isd-surligne'))
  if (!termeActif || !document.getElementById('isd-resultats')) return
  const cible = Array.from((racine || document).querySelectorAll('button.isd-terme'))
    .find(b => b.dataset.champ === termeActif.champ && b.dataset.terme === termeActif.terme)
  if (!cible) return
  cible.classList.add('isd-surligne')
  if (defiler) setTimeout(() => cible.scrollIntoView({ block: 'center', behavior: 'smooth' }), 700)
}
async function listerTerme (b) {
  stylesInventaire()
  const ressource = ressourceCourante()
  const champ = b.dataset.champ
  const terme = b.dataset.terme
  const libelle = b.dataset.champLibelle || (champ === 'auteur-acte' ? 'Type(s) d’auteur d’acte' : 'Types de documents')
  const tome = (ressource || '').replace(/^ISD-vol(\d)$/, (m, v) => 'tome ' + ['', 'I', 'II', 'III'][v])
  let panneau = document.getElementById('isd-resultats')
  if (!panneau) {
    panneau = document.createElement('aside')
    panneau.id = 'isd-resultats'
    panneau.setAttribute('aria-label', 'Notices portant ce terme')
    document.body.append(panneau)
  }
  panneau.innerHTML = '<header><p></p><button type="button" title="Fermer la liste" aria-label="Fermer">×</button></header>' +
    '<div class="isd-res-corps"><p>Recherche dans le ' + echapHtml(tome) + '…</p></div>'
  panneau.querySelector('header p').innerHTML = echapHtml(libelle) + ' : <b>' + echapHtml(terme) + '</b><small></small>'
  panneau.querySelector('header button').onclick = () => { panneau.remove(); termeActif = null; surlignerTerme() }
  termeActif = { champ, terme }
  surlignerTerme(b.closest('article') || document, false)
  const corps = panneau.querySelector('.isd-res-corps')
  try {
    const api = apiDts()
    if (!api || !ressource) throw new Error('adresse de l’API DoTS introuvable')
    const groupes = noticesDuTerme(await lireTei(api, ressource), champ, terme)
    const total = groupes.reduce((s, g) => s + g.notices.length, 0)
    panneau.querySelector('header small').textContent = total + (total > 1 ? ' notices' : ' notice') + ' dans le ' + tome
    corps.innerHTML = groupes.map(g => (g.periode ? '<h4>' + echapHtml(g.periode) + '</h4>' : '') + '<ol>' +
      g.notices.map(n => '<li><a href="?refId=' + encodeURIComponent(n.id) + '" data-ref="' + echapHtml(n.id) + '">' +
        '<span class="isd-res-n">' + echapHtml(n.n) + '</span> — ' + echapHtml(n.regeste) +
        (n.date ? ' <span class="isd-res-date">' + echapHtml(n.date) + '</span>' : '') + '</a></li>').join('') + '</ol>').join('')
    marquerCourante()
  } catch (e) {
    corps.textContent = 'Liste impossible : ' + e.message
  }
}

if (!window.isdTermes) {
  window.isdTermes = true
  document.addEventListener('click', event => {
    const b = event.target.closest('button.isd-terme')
    if (b) { event.preventDefault(); listerTerme(b); return }
    const a = event.target.closest('#isd-resultats li a[data-ref]')
    if (a && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      event.preventDefault()
      allerA(a.dataset.ref)
      setTimeout(marquerCourante, 50)
    }
  })
  window.addEventListener('popstate', () => setTimeout(marquerCourante, 50))
  // chaque notice affichée : terme surligné et page descendue jusqu'à lui
  aLAffichage('article.isd-notice', a => surlignerTerme(a, true))
}

// 4. Ligne « Exports » du panneau « Notice » de dots-vue : EAD et PDF de la notice affichée (blocs 1 et 2),
//    puis EAD du tome entier ; la notice visée est lue dans l'adresse au moment du clic.
const RE_ISD = /^ISD-vol\d$/
function poserExports (tr) {
  const cle = tr.querySelector('.metadata-key')
  const ressource = ressourceCourante()
  if (!cle || espaces(cle.textContent) !== 'Exports' || !RE_ISD.test(ressource || '')) return
  // ajoute deux rangées après les N rangées du <td rowspan="N"> du libellé et allonge le rowspan d'autant
  const cellule = cle.closest('td')
  const n = parseInt(cellule.getAttribute('rowspan') || '1', 10)
  let derniere = tr
  for (let i = 1; i < n && derniere.nextElementSibling; i++) derniere = derniere.nextElementSibling
  if (derniere.nextElementSibling?.classList.contains('isd-exports-ligne')) return
  stylesInventaire()
  const rangee = contenu => {
    const r = document.createElement('tr')
    r.className = tr.className + ' isd-exports-ligne'
    const v = document.createElement('td')
    v.append(contenu)
    r.append(v, document.createElement('td'))
    return r
  }
  const src = 'https://raw.githubusercontent.com/chartes/saint-denis/migration/ead/' + ressource + '.xml'
  const notice = document.createElement('div')
  notice.className = 'isd-exports-notice isd-exports-unite'
  notice.innerHTML = '<span>Notice affichée :</span>' +
    '<button type="button" class="elec-ead" title="Télécharger cette notice en EAD (reconstitution de l’EAD de l’ancien site)">EAD</button>' +
    '<button type="button" class="elec-pdf" title="Obtenir cette notice en PDF">PDF</button>'
  notice.querySelector('.elec-ead').dataset.eadSrc = src
  notice.hidden = !refIdCourant()
  const tome = document.createElement('div')
  tome.className = 'isd-exports-notice isd-exports-tome'
  tome.innerHTML = '<span>Tome entier :</span><a target="_blank" rel="noopener" title="EAD du tome (reconstitution de l’EAD de l’ancien site)">EAD</a>'
  tome.querySelector('a').href = src
  const lignes = [rangee(notice), rangee(tome)]
  if (notice.hidden) lignes[0].hidden = true
  derniere.after(...lignes)
  cellule.setAttribute('rowspan', String(n + lignes.filter(l => !l.hidden).length))
}
if (!window.isdExports) {
  window.isdExports = true
  aLAffichage('.metadata-area tr', poserExports)
  // phase de capture, avant les blocs 1 et 2 : vise la notice de l'adresse au moment du clic
  document.addEventListener('click', event => {
    const b = event.target.closest('.isd-exports-unite button')
    if (!b) return
    const ref = refIdCourant()
    if (!ref) { event.preventDefault(); event.stopImmediatePropagation(); return }
    if (b.classList.contains('elec-ead')) b.dataset.eadId = ref
    else {
      b.dataset.pdfRef = ref
      const h = document.getElementById(ref)?.querySelector('h1, h2, h3')
      b.dataset.pdfTitre = espaces(h ? h.textContent : ref)
    }
  }, true)
}

// Ouvrir directement le contenu des ressources éditoriales de Saint-Denis.
const entreesSaintDenis = new Map([
  ['saint-denis-site', 'sd-les-textes--accueil'],
  ['actes-haut-moyen-age', 'sd-actes-haut-moyen-age'],
  ['cartulaire-blanc-actes', 'sd-les-textes--cartulaire-blanc--parcourir--table-des-actes'],
  ['cartulaire-blanc-images', 'sd-les-images--images-cb'],
  ['inventaire-introduction', 'sd-les-textes--inventaire--introduction'],
])
const routeurSaintDenis = document.querySelector('#app')?.__vue_app__?.config?.globalProperties?.$router
if (routeurSaintDenis) {
  function entreeSaintDenis (route) {
    if (route.name !== 'Document' || route.params.collId !== 'cartulaires') return
    const id = route.params.id
    if (id === 'saint-denis-site' && route.query.refId === 'sd-actes-haut-moyen-age') {
      return { name: route.name, params: { ...route.params, id: 'actes-haut-moyen-age' }, query: route.query, hash: route.hash, replace: true }
    }
    const refId = entreesSaintDenis.get(id)
    if (refId && !route.query.refId) {
      return { name: route.name, params: route.params, query: { ...route.query, refId }, hash: route.hash, replace: true }
    }
  }
  routeurSaintDenis.beforeEach(entreeSaintDenis)
  const entree = entreeSaintDenis(routeurSaintDenis.currentRoute.value)
  if (entree) routeurSaintDenis.replace(entree)
}
