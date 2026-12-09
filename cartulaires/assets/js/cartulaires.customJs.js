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
  const estIcone = Boolean(b.querySelector('svg'))
  const libelle = estIcone ? '' : b.textContent
  b.disabled = true
  if (estIcone) b.style.opacity = '0.5'
  else b.textContent = 'Téléchargement EAD…'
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
    if (!estIcone) b.textContent = libelle
  } catch (e) {
    if (!estIcone) b.textContent = libelle
    b.title = 'Export EAD impossible : ' + e.message
    console.warn('[cartulaires] export EAD', id, e)
  } finally {
    b.disabled = false
    if (estIcone) b.style.opacity = ''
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
    'tr.isd-exports-ligne[hidden]{display:none}',
    'tr.isd-exports-ligne td{vertical-align:middle}',
    'tr.isd-exports-ligne .title{font-family:var(--font-primary),sans-serif;font-size:var(--font-toc-metadata-size);font-weight:normal;font-style:normal;color:#4a4a4a;text-indent:0;margin-bottom:0}',
    'tr.isd-exports-ligne .isd-exports-lien{font:inherit;color:#4a4a4a;background:none;border:0;padding:0;cursor:pointer;text-align:left;text-decoration:none;word-break:break-word}',
    'tr.isd-exports-ligne .isd-exports-lien:hover{color:#000;border-bottom:1px dotted #000}',
    'tr.isd-exports-ligne figure{margin:0;padding:0;border:0;background:transparent}',
    'tr.isd-exports-ligne .isd-exports-icone{display:inline-flex;align-items:center;justify-content:center;padding:0;margin:0;border:0;background:none;cursor:pointer;vertical-align:middle;text-decoration:none}',
    'tr.isd-exports-ligne .isd-exports-icone svg{display:block;height:32px;width:auto}',
    '@media screen and (max-width:640px){tr.isd-exports-ligne .isd-exports-icone svg{height:24px}}'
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

// 4. Ligne « Exports » du panneau « Notice » de dots-vue : EAD du tome entier, puis EAD et PDF de la notice affichée
//    (blocs 1 et 2), mis en forme comme les rangées TEI et HTML (lien/action à gauche, icône 32 px à droite).
const RE_ISD = /^ISD-vol\d$/
const SVG_EAD = '<svg viewBox="0 0 56 56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
  '<path fill="#E9E9E0" d="M36.985,0H7.963C7.155,0,6.5,0.655,6.5,1.926V55c0,0.345,0.655,1,1.463,1h40.074c0.808,0,1.463-0.655,1.463-1V12.978c0-0.696-0.093-0.92-0.257-1.085L37.607,0.257C37.442,0.093,37.218,0,36.985,0z"/>' +
  '<polygon fill="#D9D7CA" points="37.5,0.151 37.5,12 49.349,12"/>' +
  '<path fill="#5F004D" d="M48.037,56H7.963C7.155,56,6.5,55.345,6.5,54.537V39h43v15.537C49.5,55.345,48.845,56,48.037,56z"/>' +
  '<path fill="#5F004D" d="M23.207,16.293c-0.391-0.391-1.023-0.391-1.414,0l-6,6c-0.391,0.391-0.391,1.023,0,1.414l6,6c0.195,0.195,0.451,0.293,0.707,0.293s0.512-0.098,0.707-0.293c0.391-0.391,0.391-1.023,0-1.414L17.914,23l5.293-5.293C23.598,17.316,23.598,16.684,23.207,16.293z"/>' +
  '<path fill="#5F004D" d="M41.207,22.293l-6-6c-0.391-0.391-1.023-0.391-1.414,0s-0.391,1.023,0,1.414L39.086,23l-5.293,5.293c-0.391,0.391-0.391,1.023,0,1.414C33.988,29.902,34.244,30,34.5,30s0.512-0.098,0.707-0.293l6-6C41.598,23.316,41.598,22.684,41.207,22.293z"/>' +
  '<text x="28" y="52.5" text-anchor="middle" fill="#FFFFFF" font-family="Arial,Helvetica,sans-serif" font-size="13.5" font-weight="700" letter-spacing="0.5">EAD</text>' +
  '</svg>'
const SVG_PDF = '<svg viewBox="0 0 56 56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
  '<path fill="#E9E9E0" d="M36.985,0H7.963C7.155,0,6.5,0.655,6.5,1.926V55c0,0.345,0.655,1,1.463,1h40.074c0.808,0,1.463-0.655,1.463-1V12.978c0-0.696-0.093-0.92-0.257-1.085L37.607,0.257C37.442,0.093,37.218,0,36.985,0z"/>' +
  '<polygon fill="#D9D7CA" points="37.5,0.151 37.5,12 49.349,12"/>' +
  '<path fill="#CC4B4C" d="M19.514,33.324c-0.348,0-0.682-0.113-0.967-0.326c-1.041-0.781-1.181-1.65-1.115-2.242c0.182-1.628,2.195-3.332,5.985-5.068c1.504-3.296,2.935-7.357,3.788-10.75c-0.998-2.172-1.968-4.99-1.261-6.643c0.248-0.579,0.557-1.023,1.134-1.215c0.228-0.076,0.804-0.172,1.016-0.172c0.504,0,0.947,0.649,1.261,1.049c0.295,0.376,0.964,1.173-0.373,6.802c1.348,2.784,3.258,5.62,5.088,7.562c1.311-0.237,2.439-0.358,3.358-0.358c1.566,0,2.515,0.365,2.902,1.117c0.32,0.622,0.189,1.349-0.39,2.16c-0.557,0.779-1.325,1.191-2.22,1.191c-1.216,0-2.632-0.768-4.211-2.285c-2.837,0.593-6.15,1.651-8.828,2.822c-0.836,1.774-1.637,3.203-2.383,4.251C21.273,32.654,20.389,33.324,19.514,33.324z M22.176,28.198c-2.137,1.201-3.008,2.188-3.071,2.744c-0.01,0.092-0.037,0.334,0.431,0.692C19.685,31.587,20.555,31.19,22.176,28.198z M35.813,23.756c0.815,0.627,1.014,0.944,1.547,0.944c0.234,0,0.901-0.01,1.21-0.441c0.149-0.209,0.207-0.343,0.23-0.415c-0.123-0.065-0.286-0.197-1.175-0.197C37.12,23.648,36.485,23.67,35.813,23.756z M28.343,17.174c-0.715,2.474-1.659,5.145-2.674,7.564c2.09-0.811,4.362-1.519,6.496-2.02C30.815,21.15,29.466,19.192,28.343,17.174z M27.736,8.712c-0.098,0.033-1.33,1.757,0.096,3.216C28.781,9.813,27.779,8.698,27.736,8.712z"/>' +
  '<path fill="#CC4B4C" d="M48.037,56H7.963C7.155,56,6.5,55.345,6.5,54.537V39h43v15.537C49.5,55.345,48.845,56,48.037,56z"/>' +
  '<path fill="#FFFFFF" d="M17.385,53h-1.641V42.924h2.898c0.428,0,0.852,0.068,1.271,0.205c0.419,0.137,0.795,0.342,1.128,0.615c0.333,0.273,0.602,0.604,0.807,0.991s0.308,0.822,0.308,1.306c0,0.511-0.087,0.973-0.26,1.388c-0.173,0.415-0.415,0.764-0.725,1.046c-0.31,0.282-0.684,0.501-1.121,0.656s-0.921,0.232-1.449,0.232h-1.217V53z M17.385,44.168v3.992h1.504c0.2,0,0.398-0.034,0.595-0.103c0.196-0.068,0.376-0.18,0.54-0.335c0.164-0.155,0.296-0.371,0.396-0.649c0.1-0.278,0.15-0.622,0.15-1.032c0-0.164-0.023-0.354-0.068-0.567c-0.046-0.214-0.139-0.419-0.28-0.615c-0.142-0.196-0.34-0.36-0.595-0.492c-0.255-0.132-0.593-0.198-1.012-0.198H17.385z"/>' +
  '<path fill="#FFFFFF" d="M32.219,47.682c0,0.829-0.089,1.538-0.267,2.126s-0.403,1.08-0.677,1.477s-0.581,0.709-0.923,0.937s-0.672,0.398-0.991,0.513c-0.319,0.114-0.611,0.187-0.875,0.219C28.222,52.984,28.026,53,27.898,53h-3.814V42.924h3.035c0.848,0,1.593,0.135,2.235,0.403s1.176,0.627,1.6,1.073s0.74,0.955,0.95,1.524C32.114,46.494,32.219,47.08,32.219,47.682z M27.352,51.797c1.112,0,1.914-0.355,2.406-1.066s0.738-1.741,0.738-3.09c0-0.419-0.05-0.834-0.15-1.244c-0.101-0.41-0.294-0.781-0.581-1.114s-0.677-0.602-1.169-0.807s-1.13-0.308-1.914-0.308h-0.957v7.629H27.352z"/>' +
  '<path fill="#FFFFFF" d="M36.266,44.168v3.172h4.211v1.121h-4.211V53h-1.668V42.924H40.9v1.244H36.266z"/>' +
  '</svg>'
function poserExports (tr) {
  const cle = tr.querySelector('.metadata-key')
  const ressource = ressourceCourante()
  if (!cle || espaces(cle.textContent) !== 'Exports' || !RE_ISD.test(ressource || '')) return
  // ajoute nos rangées après les N rangées du <td rowspan="N"> du libellé et allonge le rowspan d'autant
  const cellule = cle.closest('td')
  const n = parseInt(cellule.getAttribute('rowspan') || '1', 10)
  let derniere = tr
  for (let i = 1; i < n && derniere.nextElementSibling; i++) derniere = derniere.nextElementSibling
  if (derniere.nextElementSibling?.classList.contains('isd-exports-ligne')) return
  stylesInventaire()
  const rangee = (contenu, icone, extraClasse) => {
    const r = document.createElement('tr')
    r.className = tr.className + ' isd-exports-ligne' + (extraClasse ? ' ' + extraClasse : '')
    const v = document.createElement('td')
    const s = document.createElement('span')
    s.className = 'title'
    s.append(contenu)
    v.append(s)
    const c = document.createElement('td')
    const box = document.createElement('div')
    box.className = 'is-flex is-align-items-center is-justify-content-flex-end'
    box.style.gap = '4px'
    const fig = document.createElement('figure')
    fig.className = 'image level-left'
    fig.append(icone)
    box.append(fig)
    c.append(box)
    r.append(v, c)
    return r
  }
  const src = 'https://raw.githubusercontent.com/chartes/saint-denis/migration/ead/' + ressource + '.xml'
  // 1. Tome entier (EAD) : URL directe + icône EAD à droite, comme TEI et HTML
  const titreTome = 'EAD du tome entier (reconstitution de l’EAD de l’ancien site)'
  const lienTome = document.createElement('a')
  lienTome.className = 'isd-exports-lien'
  lienTome.href = src
  lienTome.target = '_blank'
  lienTome.rel = 'noopener'
  lienTome.title = titreTome
  lienTome.textContent = src
  const iconeTome = document.createElement('a')
  iconeTome.className = 'isd-exports-icone'
  iconeTome.href = src
  iconeTome.target = '_blank'
  iconeTome.rel = 'noopener'
  iconeTome.title = titreTome
  iconeTome.setAttribute('aria-label', titreTome)
  iconeTome.innerHTML = SVG_EAD
  const rTome = rangee(lienTome, iconeTome, 'isd-exports-tome')
  // 2. Notice affichée (EAD et PDF) : boutons discrets + icônes à droite
  const sansNotice = !refIdCourant()
  const boutonAction = (cls, texte, titre, estIcone, svg) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = cls + ' ' + (estIcone ? 'isd-exports-icone' : 'isd-exports-lien')
    b.title = titre
    if (cls === 'elec-ead') b.dataset.eadSrc = src
    if (estIcone) {
      b.setAttribute('aria-label', titre)
      b.innerHTML = svg
    } else {
      b.textContent = texte
    }
    return b
  }
  const titreEad = 'Télécharger cette notice en EAD (reconstitution de l’EAD de l’ancien site)'
  const rEad = rangee(
    boutonAction('elec-ead', 'Notice affichée (EAD)', titreEad, false),
    boutonAction('elec-ead', '', titreEad, true, SVG_EAD),
    'isd-exports-unite'
  )
  const titrePdf = 'Obtenir cette notice en PDF'
  const rPdf = rangee(
    boutonAction('elec-pdf', 'Notice affichée (PDF)', titrePdf, false),
    boutonAction('elec-pdf', '', titrePdf, true, SVG_PDF),
    'isd-exports-unite'
  )
  rEad.hidden = sansNotice
  rPdf.hidden = sansNotice
  const lignes = [rTome, rEad, rPdf]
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

// 5. Pictogramme d'un témoin (aside.pb-component dans li.witness ou span.witness : image de la page de la copie ou de
//    l'édition) : au bout de la ligne du témoin, dans le flux, et non dans la marge où dots-vue range les sauts de page
//    (deux témoins d'une même ligne s'y superposaient). La règle de la CSS de collection ne l'atteint pas : elle est
//    confinée sous @scope … to (.dots-ui), et le pictogramme est un .dots-ui. Injecté une fois, sans @scope.
if (!document.getElementById('cartu-temoins-hors-scope')) {
  const t = '[collid="cartulaires"] #main #article :is(li, span).witness > aside.pb-component'
  const s = document.createElement('style')
  s.id = 'cartu-temoins-hors-scope'
  s.textContent = [
    `${t}{display:inline-block;float:none;position:static;left:auto;margin:0 0 0 .4em;vertical-align:middle;line-height:0;text-indent:0}`,
    `${t} .pb{position:static;display:inline-block;width:auto;padding:0;margin:0}`,
    `${t} .pb-label,${t} .pb-label-text{display:none}`,
    `${t} .pb-thumbnail-parent{position:relative;display:inline-block;width:16px;height:20px;margin:0;background-position:center;background-size:contain;filter:brightness(.45)}`,
    `${t} .pb-thumbnail-parent img,${t} .pb-thumbnail{position:absolute;inset:0;width:100%;height:100%;max-width:none;cursor:pointer}`,
    `${t} .pb-thumbnail-parent img{opacity:0}`,
    `${t}:hover .pb-thumbnail-parent{filter:none}`
  ].join('')
  document.head.append(s)
}
