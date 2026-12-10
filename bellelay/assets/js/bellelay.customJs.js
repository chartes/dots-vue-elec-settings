// Bellelay : présélection d'une fête dans l'index et manuscrit (image ouverte, page et image synchronisées) ;
// les comportements communs viennent du JS de l'ÉLEC.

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
