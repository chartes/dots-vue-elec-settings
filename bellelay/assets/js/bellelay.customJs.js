// Bellelay : présélection d'une fête dans l'index et image du manuscrit ouverte ; les comportements communs
// viennent du JS de l'ÉLEC.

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
    setTimeout(() => { if (b.isConnected) b.click() }, 400)
  })
}
