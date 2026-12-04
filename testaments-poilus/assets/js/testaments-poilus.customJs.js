// Testaments de poilus : masque Mirador sur les pages sans fac-similé ;
// les comportements communs viennent du JS de l'ÉLEC.

import '../../../elec/assets/js/elec.customJs.js'

// Pages sans fac-similé (classe sans-image posée par la XSL) : Mirador et le bouton image masqués, texte pleine
// largeur ; règles posées en JS car la CSS de corpus n'atteint pas l'interface de dots-vue.
if (!document.getElementById('poilus-sans-image')) {
  const style = document.createElement('style')
  style.id = 'poilus-sans-image'
  style.textContent = [
    '.document-views:has(.sans-image) > .mirador-view { display: none !important; }',
    '.document-views:has(.sans-image) > .text-view { flex: 1 1 100% !important; }',
    'body:has(.document-views .sans-image) .controls-list li:has(> .images-btn) { display: none !important; }'
  ].join('\n')
  document.head.append(style)
}
