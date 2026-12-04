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
;(() => {
  if (window.mhCartes) return
  window.mhCartes = true
  const vraieSource = img => {
    const m = /^url\("?(.*?)"?\)$/.exec(getComputedStyle(img).content || '')
    if (m && m[1] && img.getAttribute('src') !== m[1]) img.setAttribute('src', m[1])
  }
  const passe = () => document.querySelectorAll('.mh-edition .mh-carte-notice img').forEach(vraieSource)
  passe()
  new MutationObserver(passe).observe(document.documentElement, { childList: true, subtree: true })
})()
