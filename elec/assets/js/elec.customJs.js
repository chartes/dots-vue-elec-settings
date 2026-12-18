// ÉLEC : comportements communs aux corpus (tableaux tf-*, arrivée sur une ancre, copie des références,
// attribut collid), chargé via "collectionCustomJs": "elec" ou importé par le customJs d'un corpus.

const plat = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
let collator

function trier (bouton) {
  const th = bouton.closest('th')
  const tr = th.parentNode
  const b = th.closest('table').tBodies[0]
  const i = Array.prototype.indexOf.call(tr.cells, th)
  const num = th.getAttribute('data-type') === 'n'
  const d = th.getAttribute('aria-sort') === 'ascending' ? -1 : 1
  const c = collator || (collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true }))
  const k = Array.from(b.rows).map(r => {
    const s = r.cells[i].getAttribute('data-sort') || ''
    return { r, s, v: num ? Number(s) : s, o: Number(r.getAttribute('data-o')) }
  })
  k.sort((x, y) => {
    if ((x.s === '') !== (y.s === '')) return x.s === '' ? 1 : -1
    return d * (num ? x.v - y.v : c.compare(x.v, y.v)) || x.o - y.o
  })
  const f = document.createDocumentFragment()
  k.forEach(e => f.appendChild(e.r))
  b.appendChild(f)
  b.querySelectorAll('.dots-target').forEach(x => x.classList.remove('dots-target'))
  Array.from(tr.cells).forEach(h => h.setAttribute('aria-sort', 'none'))
  th.setAttribute('aria-sort', d === 1 ? 'ascending' : 'descending')
}

// Une cellule satisfait-elle un critère ? k : t (contient), eq (un des mots), min/max (bornes sur data-sort),
// num (un des numéros de data-f dans « 12 », « 12-15 », « de 12 à 15 »)
function satisfait (r, c) {
  const f = r.cells[c.i].getAttribute('data-f') || ''
  if (c.k === 't') return f.indexOf(c.v) !== -1
  if (c.k === 'eq') return (' ' + f + ' ').indexOf(' ' + c.v + ' ') !== -1
  if (c.k === 'num') {
    const m = /^(?:de )?(\d+)(?:\s*[-–a]\s*(\d+))?$/.exec(c.v)
    if (!m) return true
    let lo = Number(m[1])
    let hi = m[2] === undefined ? lo : Number(m[2])
    if (lo > hi) [lo, hi] = [hi, lo]
    return f.split(' ').some(s => s !== '' && Number(s) >= lo && Number(s) <= hi)
  }
  const x = Number(r.cells[c.i].getAttribute('data-sort') || 0)
  const y = Number(c.v)
  if (isNaN(y)) return true
  return c.k === 'min' ? Math.sign(x - y) !== -1 : Math.sign(y - x) !== -1
}

function filtrer (cadre) {
  const t = cadre.querySelector('table')
  const cr = []
  cadre.querySelectorAll('.tf-filtres input, .tf-filtres select').forEach(e => {
    const v = plat(e.value)
    if (v !== '') cr.push({ i: Number(e.getAttribute('data-col')), k: e.getAttribute('data-k'), v })
  })
  let nb = 0
  let tot = 0
  Array.from(t.tBodies[0].rows).forEach(r => {
    tot++
    const ok = cr.every(c => satisfait(r, c))
    r.hidden = !ok
    if (ok) nb++
  })
  // Suggestions : seules les valeurs encore présentes avec les autres filtres ; une option retenue sans tenir
  // compte des accents prend sa forme sans accents pour valeur, la forme d'origine est gardée dans data-v.
  cadre.querySelectorAll('.tf-filtres input[list]').forEach(e => {
    const d = document.getElementById(e.getAttribute('list'))
    if (!d) return
    const col = Number(e.getAttribute('data-col'))
    const aut = cr.filter(c => c.i !== col)
    let txt = ''
    if (aut.length) {
      Array.from(t.tBodies[0].rows).forEach(r => {
        if (aut.every(c => satisfait(r, c))) txt += '|' + (r.cells[col].getAttribute('data-f') || '')
      })
    }
    const q = plat(e.value)
    const qb = e.value.toLowerCase().replace(/\s+/g, '')
    Array.from(d.options).forEach(o => {
      if (!o.hasAttribute('data-v')) o.setAttribute('data-v', o.value)
      const orig = o.getAttribute('data-v')
      const v = o.getAttribute('data-n') || plat(orig)
      let ok = v.indexOf(q) !== -1
      if (ok && aut.length) ok = txt.indexOf(v) !== -1
      o.disabled = !ok
      o.value = ok && orig.toLowerCase().replace(/\s+/g, '').indexOf(qb) === -1
        ? orig.normalize('NFD').replace(/[̀-ͯ]/g, '')
        : orig
    })
  })
  const cp = cadre.querySelector('.tf-compteur')
  if (cp) cp.textContent = (cr.length ? nb + ' sur ' + tot : tot) + ' ' + cp.getAttribute('data-unite')
  const ef = cadre.querySelector('.tf-effacer')
  if (ef) ef.hidden = !cr.length
}

function effacer (cadre) {
  cadre.querySelectorAll('.tf-filtres input, .tf-filtres select').forEach(e => { e.value = '' })
  filtrer(cadre)
}

function exporter (cadre) {
  const t = cadre.querySelector('table')
  const q = '"'
  const ent = (t.getAttribute('data-csv-entetes') || '').split('|')
  const val = td => {
    let v = td.getAttribute('data-csv')
    if (v === null) v = td.querySelector('.tf-vide') ? '' : td.innerText
    return v.replace(/\s+/g, ' ').trim()
  }
  const champ = s => q + String(s).split(q).join(q + q) + q
  const lignes = [ent.map(champ).join(';')]
  Array.from(t.tBodies[0].rows).forEach(r => {
    if (r.hidden) return
    const l = []
    Array.from(r.cells).forEach(td => {
      l.push(val(td))
      const p = td.getAttribute('data-csv-plus')
      if (p !== null) l.push(p)
    })
    lignes.push(l.map(champ).join(';'))
  })
  // BOM et « ; » pour qu'Excel lise les accents et les colonnes
  const b = new Blob(['﻿' + lignes.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(b)
  a.download = (t.getAttribute('data-csv-nom') || 'export') + '-' + new Date().toISOString().slice(0, 10) + '.csv'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// Renvoi vers une ligne d'un tableau de la page : filtres effacés si elle est cachée, ligne surlignée et placée
// sous l'en-tête collant ; ligne absente de la page : le lien suit son cours.
function voir (lien, event) {
  const cible = document.getElementById(decodeURIComponent((lien.getAttribute('href') || '').split('#')[1] || ''))
  const cadre = cible && cible.closest('.tf-cadre')
  if (!cadre) return
  event.preventDefault()
  event.stopPropagation()
  if (cible.hidden) effacer(cadre)
  // tf-vise reste posé jusqu'au renvoi suivant ;
  // tf-par-voir sur la table : la CSS peut garder l'en-tête collant après un renvoi
  document.querySelectorAll('.tf-cadre .tf-vise').forEach(x => x.classList.remove('tf-vise'))
  cible.classList.add('tf-vise')
  const t = cible.closest('table')
  if (t) t.classList.add('tf-par-voir')
  // placement sous l'en-tête collant et jaune qui fond : bloc commun « Arrivée sur une ancre »
  arriverSur(cible)
}

// Appelle fn une fois sur chaque élément de selecteur, y compris ceux que dots-vue ajoute ensuite ;
// exportée pour les corpus qui importent ce fichier.
export function aLAffichage (selecteur, fn) {
  const vus = new WeakSet()
  const passe = () => document.querySelectorAll(selecteur).forEach(el => {
    if (vus.has(el)) return
    vus.add(el)
    fn(el)
  })
  new MutationObserver(passe).observe(document.documentElement, { childList: true, subtree: true })
  passe()
}

// Nom de la colonne (data-label, lu dans l'en-tête) sur chaque cellule du corps et des
// filtres : sur petit écran, la CSS fait de chaque ligne une fiche et l'affiche devant la valeur
function etiqueter (cadre) {
  const t = cadre.querySelector('table')
  if (!t || !t.tHead) return
  const noms = Array.from(t.tHead.rows[0].cells).map(th => th.textContent.trim())
  t.querySelectorAll('tr.tf-filtres, tbody tr').forEach(tr => {
    Array.from(tr.cells).forEach((td, i) => { if (noms[i]) td.setAttribute('data-label', noms[i]) })
  })
}

if (!window.tfComportements) {
  window.tfComportements = true

  aLAffichage('.tf-cadre', etiqueter)

  document.addEventListener('click', event => {
    const el = event.target.closest('button.tf-tri, button.tf-effacer, button.tf-csv, a.tf-voir')
    if (!el) return
    if (el.matches('.tf-tri')) trier(el)
    else if (el.matches('.tf-effacer')) effacer(el.closest('.tf-cadre'))
    else if (el.matches('.tf-csv')) exporter(el.closest('.tf-cadre'))
    else voir(el, event)
  })

  const saisie = event => {
    const el = event.target
    if (el instanceof Element && el.matches('.tf-filtres input, .tf-filtres select')) filtrer(el.closest('.tf-cadre'))
  }
  document.addEventListener('input', saisie)
  document.addEventListener('change', saisie)
}

// Arrivée sur une ancre : la cible de l'URL est dépliée, placée sous ce qui colle en haut et, venant d'un lien
// du texte, surlignée (cible-arrivee) ; pas de surlignage sur un titre, sommaire ouvert, clic hors texte ou note.

// Hauteur occupée en haut de l'écran par ce qui colle au-dessus de la cible
function hauteurCollee (cible) {
  let h = 0
  document.querySelectorAll('nav.navigation-row').forEach(n => {
    const s = getComputedStyle(n)
    if (s.position === 'sticky' || s.position === 'fixed') h = Math.max(h, (parseFloat(s.top) || 0) + n.offsetHeight)
  })
  const t = cible.closest('table')
  if (t && t.tHead && cible.closest('tbody') && getComputedStyle(t.tHead).position === 'sticky') h += t.tHead.offsetHeight
  const cadre = cible.closest('.tf-cadre')
  const barre = cadre && cadre.querySelector('.tf-barre')
  if (barre && getComputedStyle(barre).position === 'sticky') h += barre.offsetHeight
  return h
}

function placerSous (cible) {
  const y = cible.getBoundingClientRect().top + window.scrollY - hauteurCollee(cible) - 12
  if (Math.abs(window.scrollY - y) > 3) window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
}

const TITRES = 'h1, h2, h3, h4, h5, h6'
const estTitre = el => el.matches(TITRES) || !!(el.firstElementChild && el.firstElementChild.matches(TITRES))
const sommaireOuvert = () => !!document.querySelector('.document-area.toc-aside-is-opened, .breadcrumb-panel.is-opened')
const HORS_TEXTE = '#toc-tree, .toc-content, .bottom-toc, .breadcrumb-panel, nav.navigation-row'

function arriverSur (cible, jaune = true) {
  for (let d = cible.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true
  document.querySelectorAll('.cible-arrivee').forEach(x => x.classList.remove('cible-arrivee'))
  if (jaune && !estTitre(cible) && !sommaireOuvert()) {
    void cible.offsetWidth
    cible.classList.add('cible-arrivee')
  }
  placerSous(cible)
  // Saint-Denis : arriver sur un chapitre (section.sd-subpart) ouvre son image dans la visionneuse.
  if (cible.matches('section.sd-subpart')) {
    // la vignette n'existe qu'une fois le manifeste chargé, et la visionneuse peut n'être pas encore prête à la
    // recevoir : on clique, puis on revérifie toutes les 1,5 s (18 s au plus)
    let n = 0
    // la vignette est un interrupteur (un 2e clic referme la visionneuse) : on ne clique que si la visionneuse
    // n'affiche pas déjà l'image du chapitre (repérée par le n° de vue du fichier : « 0231R »)
    const ouvrir = () => {
      if (++n > 12) return
      const sec = document.getElementById(cible.id)
      const v = sec && sec.querySelector('button.pb-thumbnail')
      const lien = sec && sec.querySelector('aside.pb-component a[href]')
      const vue = lien && (lien.getAttribute('href').match(/_(\d+[RV])_L\.jpg$/) || [])[1]
      const vu = (document.querySelector('.mirador-viewer') || {}).innerText || ''
      if (v && vue && vu.includes(vue)) return
      if (v) v.click()
      setTimeout(ouvrir, 1500)
    }
    setTimeout(ouvrir, 300)
  }
  // le front peut encore faire défiler la page ou décaler la mise en page (images) : on recale
  setTimeout(() => placerSous(cible), 300)
  setTimeout(() => placerSous(cible), 1000)
}

// Ancre vide (span ou a sans texte en tête de paragraphe) : la cible devient son bloc parent ;
// .mh-edition : texte des Monuments historiques, rendu sans #article.
const ancreVide = el => !el.textContent.replace(/[\s\u200b-\u200d\u00a0]/g, '') && !el.querySelector('img')
function cibleDeLUrl () {
  const id = decodeURIComponent(location.hash.slice(1))
  let el = id && document.getElementById(id)
  if (!el || !el.closest('#article, .mh-edition') || el.closest('.bottom-toc')) return null
  if (ancreVide(el) && el.parentElement) el = el.parentElement
  return el
}

// Lien ou cible qui relève d'une note (appel, retour, corps de note)
const estNote = x => !!x && (x.matches('[class*="note"]') || !!x.closest('[class*="note"], .footnotes'))

if (!window.arriveeAncre) {
  window.arriveeAncre = true
  let faite = ''
  // Dernier clic sur un lien { t, sansJaune }, valable 10 s pour l'arrivée suivante ; gardé aussi en
  // sessionStorage, car un lien vers une autre page recharge l'application.
  let clic = null
  const noterClic = c => {
    clic = c
    try { c ? sessionStorage.setItem('elec-clic', JSON.stringify(c)) : sessionStorage.removeItem('elec-clic') } catch (e) {}
  }
  const dernierClic = () => {
    if (clic) return clic
    try { return JSON.parse(sessionStorage.getItem('elec-clic')) } catch (e) { return null }
  }
  const passe = () => {
    if (location.href === faite) return
    const el = cibleDeLUrl()
    if (!el) return
    faite = location.href
    const c = dernierClic()
    const jaune = !(c && c.sansJaune && Date.now() - c.t < 10000)
    noterClic(null)
    setTimeout(() => arriverSur(el, jaune), 150)
  }
  new MutationObserver(passe).observe(document.documentElement, { childList: true, subtree: true })
  window.addEventListener('hashchange', passe)
  window.addEventListener('popstate', passe)
  document.addEventListener('click', event => {
    const a = event.target instanceof Element && event.target.closest('a, .toc-title')
    if (!a) return
    // sommaire, fil d'Ariane, barre de navigation (ou sommaire ouvert) → pas de jaune à l'arrivée
    const c = { t: Date.now(), sansJaune: !!a.closest(HORS_TEXTE) || sommaireOuvert() }
    noterClic(c)
    if (c.sansJaune || !a.matches('a[href*="#"]') || a.closest('.tf-cadre') && a.matches('a.tf-voir')) return
    const u = new URL(a.href, location.href)
    if (u.pathname + u.search !== location.pathname + location.search) return
    // même page : numéro de note → pas de jaune ; lien vers l'ancre déjà dans l'URL → pas de
    // hashchange, on rejoue l'arrivée
    const vise = document.getElementById(decodeURIComponent(u.hash.slice(1)))
    c.sansJaune = estNote(a) || estNote(vise)
    noterClic(c)
    if (u.href !== location.href) return
    const el = cibleDeLUrl()
    if (el) { event.preventDefault(); arriverSur(el, !c.sansJaune); noterClic(null) }
  }, true)
  passe()
}

// Bibliographie : un clic sur une référence (span.bibl-texte), hors liens, en copie le texte ;
// span.bibl-copie « Copié » s'affiche un instant.
if (!window.biblCopie) {
  window.biblCopie = true

  aLAffichage('li.bibl > .bibl-texte', el => {
    el.setAttribute('title', 'Cliquer pour copier la référence')
  })

  document.addEventListener('click', event => {
    if (event.target.closest('a')) return
    const texte = event.target.closest('li.bibl > .bibl-texte')
    if (!texte || !navigator.clipboard) return
    const ref = texte.innerText.replace(/\s+/g, ' ').trim()
    navigator.clipboard.writeText(ref).then(() => {
      const li = texte.parentNode
      li.querySelectorAll('.bibl-copie').forEach(x => x.remove())
      const ok = document.createElement('span')
      ok.className = 'bibl-copie'
      ok.textContent = ' Copié'
      texte.after(ok)
      setTimeout(() => ok.remove(), 1500)
    })
  })
}

// Attribut collid sur <html> pour les règles [collid="…"] des CSS de corpus : valeur la plus fréquente dans
// la feuille customCss, ou premier segment de l'URL quand la feuille en cite plusieurs.
function poserCollid () {
  const el = document.getElementById('customCss')
  const html = document.documentElement
  if (!el) { html.removeAttribute('collid'); return }
  const n = {}
  for (const m of el.textContent.matchAll(/\[collid="([^"]+)"\]/g)) n[m[1]] = (n[m[1]] || 0) + 1
  const ids = Object.keys(n).sort((a, b) => n[b] - n[a])
  const seg = location.pathname.split('/').filter(Boolean).find(s => ids.includes(s))
  const id = seg || ids[0]
  if (id && html.getAttribute('collid') !== id) html.setAttribute('collid', id)
}
poserCollid()
new MutationObserver(poserCollid).observe(document.head, { childList: true, subtree: true, characterData: true })

// Images de texte rangées dans <corpus>/assets/images/ : Vite construit leur adresse avec la base de l'application.
// Un src « …/images/<chemin> » prend celle du fichier de même chemin, sinon du seul fichier de même nom.
const IMAGES = import.meta.glob('../../../*/assets/images/**/*.{png,jpg,jpeg,gif,svg,webp}', { query: '?url', import: 'default', eager: true })

if (!window.elecImages) {
  window.elecImages = true
  const parChemin = Object.create(null)
  const parNom = Object.create(null)
  for (const [f, url] of Object.entries(IMAGES)) {
    const m = /([^/]+)\/assets\/images\/(.+)$/.exec(f)
    if (!m) continue
    parChemin[m[2]] = parChemin[m[1] + '/' + m[2]] = url
    const nom = m[2].split('/').pop()
    parNom[nom] = nom in parNom ? null : url
  }
  const servies = new Set(Object.values(IMAGES).map(u => new URL(u, location.href).pathname))
  const adresse = src => {
    let u
    try { u = new URL(src, location.href) } catch (e) { return null }
    if (u.origin !== location.origin || servies.has(u.pathname)) return null
    const p = decodeURIComponent(u.pathname)
    const i = p.indexOf('/images/')
    const rel = i === -1 ? '' : p.slice(i + 8).replace(/^\/+/, '')
    return parChemin[rel] || parNom[p.split('/').pop()] || null
  }
  aLAffichage('img[src]', img => {
    const url = adresse(img.getAttribute('src'))
    if (url) img.setAttribute('src', url)
  })
}
