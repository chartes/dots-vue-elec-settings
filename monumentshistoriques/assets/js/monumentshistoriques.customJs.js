// Monuments historiques : comportements propres au corpus.
// Le JS commun de l'ÉLEC d'abord.
import '../../../elec/assets/js/elec.customJs.js'
import './carte-departements.js'

// 2026-12-02 soir (Maxime : « je me suis un peu trop enflammé ») — VERSION SIMPLE.
// Plus de panneau latéral, de comparateur de cartes ni de filtre des départements (la version modernisée est
// gardée pour comparaison dans dubourg-propre/settings-mh-moderne, servie sur :5176). Les personnes sont des liens
// vers l'Index des noms (posés par la XSL), les notes de l'éditeur sont en pied de page.
// Reste un seul correctif d'affichage : une image remplacée par « content: url() » (feuille customFonts) est
// dessinée à sa taille en pixels physiques ; sur un écran à 125 % la carte paraît plus petite que son cadre.
// On lui donne pour src l'adresse réelle (lue dans la règle) : elle redevient une image ordinaire.

// 2026-12-07 (Maxime) : la page « departements » retrouve le fonctionnement de la version modernisée (:5176) :
// frise des années, comparateur de cartes, filtre de la liste des départements.
// 2026-12-02 (Maxime : cartes « passer d'une carte de la France à l'autre dans le temps ») — CARTES.
//   - comparateur : la XSL pose sur la figure de chaque carte l'image de la carte précédente (data-mh-precedente) ;
//     « Comparer avec 1860 » superpose les deux cartes (même cadrage, 542 × 514), une poignée fait glisser la limite ;
//   - liste des départements : un champ filtre les lignes du tableau (sans accents ni casse).
// Les images de /images/monumentshistoriques/ sont remplacées par la feuille customFonts (img[src$=…] { content }) :
// la carte précédente créée ici reçoit donc la même règle.
;(() => {
  if (window.mhCartes) return
  window.mhCartes = true
  const sansAccents = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  // Une image remplac\u00e9e par \u00ab content: url() \u00bb est dessin\u00e9e \u00e0 sa taille en pixels physiques : sur un \u00e9cran \u00e0 125 %,
  // la carte para\u00eet plus petite que son cadre, cal\u00e9e en bas \u00e0 gauche. On lui donne donc pour src l'adresse r\u00e9elle
  // (lue dans la r\u00e8gle) : elle redevient une image ordinaire, qui remplit son cadre.
  const vraieSource = img => {
    const m = /^url\("?(.*?)"?\)$/.exec(getComputedStyle(img).content || '')
    if (m && m[1] && img.getAttribute('src') !== m[1]) img.setAttribute('src', m[1])
  }

  function comparateur (fig) {
    if (fig.dataset.mhPret) return
    fig.dataset.mhPret = '1'
    const img = fig.querySelector('img.mh-carte')
    if (!img) return
    const avant = fig.dataset.mhPrecedenteAn
    const apres = fig.dataset.mhCouranteAn || ''
    const outils = document.createElement('div')
    outils.className = 'mh-compare-outils'
    const bouton = document.createElement('button')
    bouton.type = 'button'
    bouton.setAttribute('aria-pressed', 'false')
    bouton.textContent = `Comparer avec ${avant}`
    const curseur = document.createElement('input')
    curseur.type = 'range'; curseur.min = '0'; curseur.max = '100'; curseur.value = '50'; curseur.hidden = true
    curseur.setAttribute('aria-label', `Limite entre la carte de ${avant} et celle de ${apres}`)
    outils.append(bouton, curseur)
    fig.append(outils)   // dans la figure : la grille (carte | texte) garde ses deux colonnes

    let cadre = null
    const placer = v => { if (cadre) cadre.style.setProperty('--mh-pos', `${Math.max(0, Math.min(100, v))}%`) }
    bouton.addEventListener('click', () => {
      const actif = bouton.getAttribute('aria-pressed') !== 'true'
      bouton.setAttribute('aria-pressed', String(actif))
      curseur.hidden = !actif
      if (actif) {
        cadre = document.createElement('span')
        cadre.className = 'mh-compare'
        const base = img.cloneNode(); base.removeAttribute('class')
        const prec = document.createElement('img')
        prec.className = 'mh-compare-avant'
        prec.src = fig.dataset.mhPrecedente
        prec.alt = `La France en ${avant}`
        const trait = document.createElement('span'); trait.className = 'mh-compare-trait'
        const e1 = document.createElement('span'); e1.className = 'mh-compare-etiq avant'; e1.textContent = avant
        const e2 = document.createElement('span'); e2.className = 'mh-compare-etiq apres'; e2.textContent = apres
        cadre.append(base, prec, trait, e1, e2)
        img.hidden = true
        img.after(cadre)
        vraieSource(prec)
        placer(curseur.value)
        // glisser sur la carte ; le clic ne doit pas ouvrir la loupe de dots-vue pendant la comparaison
        const suivre = ev => { const r = cadre.getBoundingClientRect(); curseur.value = String(Math.round((ev.clientX - r.left) / r.width * 100)); placer(curseur.value) }
        cadre.addEventListener('pointerdown', ev => { ev.preventDefault(); cadre.setPointerCapture(ev.pointerId); suivre(ev); cadre.addEventListener('pointermove', suivre) })
        cadre.addEventListener('pointerup', ev => { cadre.removeEventListener('pointermove', suivre); try { cadre.releasePointerCapture(ev.pointerId) } catch (e) { /* déjà relâché */ } })
        cadre.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation() })
      } else if (cadre) {
        cadre.remove(); cadre = null; img.hidden = false
      }
    })
    curseur.addEventListener('input', () => placer(curseur.value))
  }

  function filtreDepartements (section) {
    if (section.dataset.mhPret) return
    // le tableau des départements = le plus long de la section (les plans cliquables en précèdent d'autres)
    const table = [...section.querySelectorAll('table')].sort((a, b) => b.rows.length - a.rows.length)[0]
    if (!table) return
    section.dataset.mhPret = '1'
    const lignes = [...table.querySelectorAll('tr')].filter(tr => tr.querySelector('td'))
    if (lignes.length < 10) return
    const bloc = document.createElement('div')
    bloc.className = 'mh-dep-filtre'
    const champ = document.createElement('input')
    champ.type = 'search'
    champ.placeholder = 'Filtrer : département, code, préfecture, région…'
    champ.setAttribute('aria-label', 'Filtrer la liste des départements')
    const compte = document.createElement('span')
    compte.textContent = `${lignes.length} départements`
    bloc.append(champ, compte)
    table.before(bloc)
    const textes = lignes.map(tr => sansAccents(tr.textContent))
    champ.addEventListener('input', () => {
      const mots = sansAccents(champ.value).split(/\s+/).filter(Boolean)
      let n = 0
      lignes.forEach((tr, i) => { const ok = mots.every(m => textes[i].includes(m)); tr.classList.toggle('mh-cache', !ok); if (ok) n++ })
      compte.textContent = mots.length ? `${n} sur ${lignes.length}` : `${lignes.length} départements`
    })
  }

  const passe = () => {
    if (!document.querySelector('.mh-edition')) return
    document.querySelectorAll('.mh-edition .mh-carte-notice img:not(.mh-compare img)').forEach(vraieSource)
    document.querySelectorAll('.mh-edition figure.mh-carte-figure[data-mh-precedente]:not([data-mh-pret])').forEach(comparateur)
    document.querySelectorAll('.mh-edition section.mh-carte-index:not([data-mh-pret])').forEach(filtreDepartements)
  }
  passe()
  new MutationObserver(passe).observe(document.documentElement, { childList: true, subtree: true })
})()

// 2026-12-10 — PANNEAU D'APERÇU LATÉRAL DANS LES INDEX (successeur moderne du #prev historique).
// Un clic sur un renvoi de séance (a.mh-index-lien vers mh-pv?refId=...) ouvre la séance dans un panneau
// latéral à droite sans quitter l'index, défile jusqu'à l'affaire citée et la surligne. Un bouton permet
// d'ouvrir la séance en pleine page ; Ctrl/Cmd/clic milieu conservent la navigation native.
;(() => {
  if (window.mhApercuSeance) return
  window.mhApercuSeance = true

  const dtsBase = () => (import.meta.env.VITE_APP_DTS_ENDPOINT_URL || '/api/dts').replace(/\/+$/, '')
  const cache = new Map()
  let panneau = null
  let lienActif = null
  let reqId = 0

  function fermer () {
    if (panneau) {
      panneau.hidden = true
      document.documentElement.classList.remove('mh-apercu-ouvert')
    }
    if (lienActif) {
      lienActif.classList.remove('mh-index-lien--actif')
      lienActif = null
    }
  }

  function creerPanneau () {
    if (panneau && panneau.isConnected) return panneau
    panneau = document.createElement('aside')
    panneau.className = 'mh-apercu-seance'
    panneau.setAttribute('aria-label', 'Aperçu de la séance')
    panneau.hidden = true
    panneau.innerHTML =
      '<div class="mh-apercu-tete">' +
        '<div class="mh-apercu-tete-info">' +
          '<span class="mh-apercu-etiquette">Aperçu de la séance</span>' +
          '<strong class="mh-apercu-titre"></strong>' +
        '</div>' +
        '<div class="mh-apercu-actions">' +
          '<a class="mh-apercu-ouvrir" href="#">Ouvrir la séance ↗</a>' +
          '<button type="button" class="mh-apercu-fermer" aria-label="Fermer l’aperçu">×</button>' +
        '</div>' +
      '</div>' +
      '<div class="mh-apercu-corps mh-edition"></div>'
    panneau.querySelector('.mh-apercu-fermer').addEventListener('click', fermer)
    document.body.append(panneau)
    return panneau
  }

  function cibleDans (corps, ancre) {
    if (!ancre) return null
    const id = decodeURIComponent(ancre)
    let el = corps.querySelector(`[id="${CSS.escape(id)}"]`)
    if (!el) return null
    // Ancre vide (<span class="mh-anchor">) en tête de paragraphe ou d'affaire : remonter au bloc porteur
    const vide = !el.textContent.replace(/[\s\u200b-\u200d\u00a0]/g, '')
    if (vide && el.parentElement) el = el.parentElement
    return el
  }

  async function chargerSeance (ref) {
    if (cache.has(ref)) return cache.get(ref)
    const url = `${dtsBase()}/document?resource=mh-pv&ref=${encodeURIComponent(ref)}&mediaType=html`
    const resp = await fetch(url)
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    const html = await resp.text()
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const contenu = doc.querySelector('.mh-edition') || doc.body
    const fragment = contenu.innerHTML
    cache.set(ref, fragment)
    return fragment
  }

  async function ouvrirPourLien (lien) {
    const href = lien.getAttribute('href') || ''
    const m = /(?:^|\/)mh-pv\?refId=([^#]+)(?:#(.+))?$/.exec(href)
    if (!m) return false
    const [, refId, ancre] = m
    const ui = creerPanneau()
    const titreEl = ui.querySelector('.mh-apercu-titre')
    const ouvrirEl = ui.querySelector('.mh-apercu-ouvrir')
    const corpsEl = ui.querySelector('.mh-apercu-corps')

    if (lienActif) lienActif.classList.remove('mh-index-lien--actif')
    lienActif = lien
    lienActif.classList.add('mh-index-lien--actif')

    const affaire = lien.parentElement && lien.parentElement.querySelector('.mh-index-affaire')
    titreEl.textContent = lien.textContent.trim() + (affaire ? ` — ${affaire.textContent.trim()}` : '')
    ouvrirEl.setAttribute('href', href)
    ui.hidden = false
    document.documentElement.classList.add('mh-apercu-ouvert')

    const courant = ++reqId
    corpsEl.innerHTML = '<p class="mh-apercu-etat">Chargement de la séance…</p>'
    try {
      const html = await chargerSeance(refId)
      if (courant !== reqId) return true
      corpsEl.innerHTML = html
      const cible = cibleDans(corpsEl, ancre)
      if (cible) {
        cible.classList.add('mh-apercu-cible')
        requestAnimationFrame(() => cible.scrollIntoView({ block: 'center', behavior: 'smooth' }))
      } else {
        corpsEl.scrollTop = 0
      }
    } catch (err) {
      if (courant !== reqId) return true
      corpsEl.innerHTML = `<p class="mh-apercu-etat">Impossible de charger l’aperçu (${err.message}). <a href="${href}">Ouvrir la séance</a>.</p>`
    }
    return true
  }

  document.addEventListener('click', ev => {
    if (ev.defaultPrevented || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return
    const lien = ev.target && ev.target.closest && ev.target.closest('.mh-edition .mh-index a.mh-index-lien[href*="mh-pv?refId="]')
    if (!lien) return
    ev.preventDefault()
    ev.stopPropagation()
    ouvrirPourLien(lien)
  }, true)

  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && panneau && !panneau.hidden) fermer()
  })

  // Ferme le panneau automatiquement quand on quitte la page d'index
  new MutationObserver(() => {
    if (panneau && !panneau.hidden && !document.querySelector('.mh-edition .mh-index')) fermer()
  }).observe(document.documentElement, { childList: true, subtree: true })
})()

