// Bellelay : présélection d'une fête dans l'index et manuscrit (image ouverte, page et image synchronisées,
// annotations) ; les comportements communs viennent du JS de l'ÉLEC.

import { aLAffichage } from '../../../elec/assets/js/elec.customJs.js'

// Index du manuscrit : #fete=… dans l'adresse (décodé jusqu'à stabilité, le routeur le réencode) choisit
// la fête dans le menu « Fête » (colonne 4) et applique le filtre.
function preselectionFete (cadre) {
  const h = location.hash
  const k = h.indexOf('fete=')
  if (k === -1) return
  let v = h.slice(k + 5)
  for (let n = 0; n < 3 && v.indexOf('%') !== -1; n++) {
    try { v = decodeURIComponent(v) } catch (e) { break }
  }
  const s = cadre.querySelector('tr.bl-filtres select[data-col="4"]')
  if (!s) return
  const o = Array.prototype.filter.call(s.options, x => x.textContent.trim() === v.trim())[0]
  if (!o) return
  s.value = o.value
  s.dispatchEvent(new Event('input', { bubbles: true }))
}

// Une fois par cadre d'index, à son apparition (dots-vue insère la page après le chargement du script)
aLAffichage('.bl-tableau-cadre', cadre => {
  if (cadre.querySelector('table.bl-index')) preselectionFete(cadre)
})

// Manuscrit : sur une page de feuillet (.bl-ec), la vignette de dots-vue est cliquée une fois par page pour
// ouvrir la visionneuse ; refermée par le lecteur, elle ne se rouvre pas sur la même page.
if (!window.bellelayImageOuverte) {
  window.bellelayImageOuverte = true
  let derniere = ''
  // La vignette reste dans la page pour ouvrir la visionneuse mais est masquée ici,
  // la CSS de corpus n'atteignant pas les éléments .dots-ui.
  aLAffichage('.bl-ec .pb-component', el => { el.style.display = 'none' })
  aLAffichage('.bl-ec button.pb-thumbnail', b => {
    const page = location.pathname + location.search
    if (page === derniere) return
    derniere = page
    // arrivée depuis la visionneuse (synchro ci-dessous) : elle montre déjà ce feuillet, un clic la refermerait
    if (window.bellelayDepuisImage && new URLSearchParams(location.search).get('refId') === window.bellelayDepuisImage) return
    setTimeout(() => { if (b.isConnected) b.click() }, 400)
  })
}

// Manuscrit : la page suit l'image affichée dans Mirador (« 15 of 386 • 5 ») : N → legacy-feuillet(N+5),
// D-H → legacy-feuillet1-5, I-N → legacy-feuillet368-373 ; les autres vues ne changent pas la page.
if (!window.bellelaySynchro) {
  window.bellelaySynchro = true
  const pageDeLibelle = l => {
    if (/^\d+$/.test(l)) return +l >= 1 && +l <= 362 ? 'legacy-feuillet' + (+l + 5) : null
    const k = 'DEFGHIJKLMN'.indexOf(l)
    return l.length === 1 && k !== -1 ? 'legacy-feuillet' + (k < 5 ? k + 1 : 368 + k - 5) : null
  }
  let vu = null          // dernière vue lue
  let attente = null
  const suivre = () => {
    const info = document.querySelector('.mirador-osd-info')
    const cadre = document.querySelector('#article .bl-ec')
    if (!info || !cadre) { vu = null; return }
    const texte = info.textContent.trim()
    if (!texte || texte === vu) return
    const premier = vu === null                 // première lecture après l'ouverture : la vue du feuillet de la page
    vu = texte
    if (premier) return
    clearTimeout(attente)
    attente = setTimeout(() => {                // le lecteur feuillette vite : on attend qu'il s'arrête
      const page = pageDeLibelle((vu.split('•')[1] || '').trim())
      const ici = new URLSearchParams(location.search).get('refId')
      if (!page || page === ici || !cadre.isConnected) return
      // changement de page par le routeur de dots-vue (sans recharger : la visionneuse reste ouverte sur la vue)
      window.bellelayDepuisImage = page
      const routeur = document.querySelector('#app')?.__vue_app__?.config.globalProperties.$router
      if (routeur) routeur.push({ path: location.pathname, query: { refId: page } })
      else location.search = '?refId=' + page
    }, 700)
  }
  new MutationObserver(suivre).observe(document.documentElement, { childList: true, subtree: true, characterData: true })
}

// Manuscrit : le bouton « Annotations » (details.bl-annotations-feuillet) affiche ou masque en rouge les zones
// du manifeste annoté dans la visionneuse de dots-vue ; au survol, la note d'une zone s'affiche dans une bulle.
if (!window.bellelayAnnotations) {
  window.bellelayAnnotations = true
  const FENETRE = 'document'
  const ROUGE = { strokeStyle: '#7b3453', globalAlpha: 0.9 }
  // instance Mirador fournie par DocumentPage.vue (provide('mirador')), cherchée dans l'arbre des composants
  const miradorDeLaPage = () => {
    const app = document.querySelector('#app')?.__vue_app__
    if (!app) return null
    const vus = new Set()
    const chercher = inst => {
      if (!inst || vus.has(inst)) return null
      vus.add(inst)
      if (inst.provides && Object.prototype.hasOwnProperty.call(inst.provides, 'mirador')) return inst.provides.mirador
      return dans(inst.subTree)
    }
    const dans = v => {
      if (!v || typeof v !== 'object') return null
      if (v.component) return chercher(v.component)
      if (v.suspense?.activeBranch) { const r = dans(v.suspense.activeBranch); if (r) return r }
      if (Array.isArray(v.children)) for (const c of v.children) { const r = dans(c); if (r) return r }
      return null
    }
    return chercher(app._instance)
  }
  // Store Redux de Mirador : par l'arbre Vue avec le serveur de développement, sinon en remontant l'arbre React
  // depuis le DOM de Mirador jusqu'au fournisseur Redux (seul moyen dans l'application construite).
  const storeDeLaPage = () => {
    const parVue = miradorDeLaPage()?.miradorStore
    if (parVue) return parVue
    for (const el of document.querySelectorAll('.mirador-viewer, .mirador-viewer *')) {
      const cle = Object.keys(el).find(k => k.startsWith('__reactFiber$'))
      if (!cle) continue
      for (let f = el[cle]; f; f = f.return) {
        const s = f.memoizedProps?.store
        if (s && typeof s.getState === 'function' && typeof s.dispatch === 'function' && s.getState().windows) return s
      }
    }
    return null
  }
  const bouton = () => document.querySelector('#article details.bl-annotations-feuillet')
  const stores = new WeakSet()
  let bulle = null
  let souris = { x: 0, y: 0 }
  // note (texte) d'une annotation de la vue, d'après son identifiant
  const note = (st, id) => {
    for (const listes of Object.values(st.annotations || {})) {
      for (const l of Object.values(listes || {})) {
        const r = (l?.json?.resources || []).find(a => a['@id'] === id)
        if (r) {
          const d = document.createElement('div')
          d.innerHTML = r.resource?.chars || ''
          return d.textContent.trim()
        }
      }
    }
    return ''
  }
  // Le SVG du manifeste fixe lui-même sa couleur et sa largeur ; la palette de Mirador ne suffit pas à les remplacer.
  // Réinjecter une version adoucie dans le store afin que l'overlay et le survol utilisent le même style.
  const adoucirCadres = store => {
    const annotations = store.getState().annotations || {}
    Object.entries(annotations).forEach(([canevas, listes]) => {
      Object.entries(listes || {}).forEach(([id, entree]) => {
        const json = entree?.json
        if (!json?.resources?.length) return
        let modifie = false
        const resources = json.resources.map(ressource => {
          const item = ressource.on?.selector?.item
          if (item?.['@type'] !== 'oa:SvgSelector' || !item.value) return ressource
          const valeur = item.value
            .replace(/stroke\s*=\s*(['"])#e00000\1/gi, 'stroke="#7b3453"')
            .replace(/stroke-width\s*=\s*(['"])(?:8(?:\.0+)?)\1/gi, 'stroke-width="3"')
          if (valeur === item.value) return ressource
          modifie = true
          return { ...ressource, on: { ...ressource.on, selector: { ...ressource.on.selector, item: { ...item, value: valeur } } } }
        })
        if (modifie) store.dispatch({ type: 'mirador/RECEIVE_ANNOTATION', targetId: canevas, annotationId: id, annotationJson: { ...json, resources } })
      })
    })
  }
  const montrerBulle = texte => {
    if (!texte) { if (bulle) bulle.hidden = true; return }
    if (!bulle) { bulle = document.createElement('div'); bulle.className = 'bl-bulle'; document.body.append(bulle) }
    bulle.textContent = texte
    bulle.hidden = false
    bulle.style.left = Math.min(souris.x + 14, window.innerWidth - bulle.offsetWidth - 8) + 'px'
    bulle.style.top = (souris.y + 16) + 'px'
  }
  // met la visionneuse dans l'état du bouton (ouvert = zones affichées) ; rien tant que la fenêtre n'est pas prête
  const accorder = () => {
    const store = storeDeLaPage()
    if (store) accorderStore(store)
  }
  const accorderStore = store => {
    const st = store.getState()
    const w = st.windows?.[FENETRE]
    if (!w) return
    adoucirCadres(store)
    if (!stores.has(store)) {
      stores.add(store)
      // zones en rouge (palette du thème de dots-vue complétée ; UPDATE_CONFIG fusionne avec la configuration)
      store.dispatch({ type: 'mirador/UPDATE_CONFIG', config: { themes: { light: { palette: { annotations: { default: ROUGE, hovered: { ...ROUGE }, selected: { ...ROUGE } } } } } } })
      store.subscribe(() => {
        const s = store.getState()
        adoucirCadres(store)
        const f = s.windows?.[FENETRE]
        const ids = f?.hoveredAnnotationIds || []
        montrerBulle(f?.highlightAllAnnotations && ids.length ? note(s, ids[0]) : '')
        if (f && !!f.highlightAllAnnotations !== !!bouton()?.open) accorderStore(store)
      })
    }
    const voulu = !!bouton()?.open
    // Mirador ne dessine les zones que si son panneau Annotations est ouvert, ou avec window.forceDrawAnnotations
    if (!!st.config?.window?.forceDrawAnnotations !== voulu) store.dispatch({ type: 'mirador/UPDATE_CONFIG', config: { window: { forceDrawAnnotations: voulu } } })
    // UPDATE_CONFIG notifie les abonnés synchroniquement : relire l'état après ce dispatch,
    // sinon le listener et cet appel pourraient basculer les annotations deux fois.
    const annotationsVisibles = !!store.getState().windows?.[FENETRE]?.highlightAllAnnotations
    if (annotationsVisibles !== voulu) store.dispatch({ type: 'mirador/TOGGLE_ANNOTATION_DISPLAY', windowId: FENETRE })
  }
  document.addEventListener('mousemove', e => { souris = { x: e.clientX, y: e.clientY } }, { passive: true })
  // details ne propage pas « toggle » : écouté en phase de capture
  document.addEventListener('toggle', e => { if (e.target.matches?.('details.bl-annotations-feuillet')) accorder() }, true)
  // nouvelle page (bouton fermé, ou pas de bouton) : la visionneuse suit ; elle peut s'ouvrir après la page
  aLAffichage('#article .imagefeuillet.bl-ec', () => {
    // Chaque arrivée sur un feuillet annoté commence avec les annotations affichées ; le détail ouvert révèle aussi la note.
    const controle = bouton()
    if (controle) controle.open = true
    accorder()
    setTimeout(accorder, 1000)
    setTimeout(accorder, 3000)
  })
}
