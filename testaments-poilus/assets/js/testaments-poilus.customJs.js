// Testaments de poilus : comportements des pages de l'édition. Chargé par dots-vue via
// "collectionCustomJs": "testaments-poilus". Les comportements communs sont ceux du JS générique
// de l'ÉLEC, importé ci-dessous ; ce fichier n'ajoute que ce qui est propre aux Poilus.

import '../../../elec/assets/js/elec.customJs.js'

// Pages sans fac-similé (2026-11-30, Maxime : « j'préférais ne pas avoir d'image ») : la XSL pose la classe
// sans-image sur les pages année / mois / « Les testaments ». Sans cela, le bouton image y ouvrait Mirador sur le
// premier manifeste du document (couverture, enveloppe Nicolon). Mirador et le bouton image y sont masqués, le texte
// prend toute la largeur ; le sommaire du bas reste. Règles posées en JS car l'interface de dots-vue est hors de
// portée de la CSS du corpus (@scope … to (.dots-ui, .mirador-view)).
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

// Le texte d'un testament porte la classe sans-sommaire-bas. Le sommaire de
// DoTS Vue est en dehors de la portée de la feuille de style de la collection.
if (!document.getElementById('poilus-sans-sommaire-bas')) {
  const style = document.createElement('style')
  style.id = 'poilus-sans-sommaire-bas'
  style.textContent = '.document.wrapper:has(.sans-sommaire-bas) > .bottom-toc { display: none; }'
  document.head.append(style)
}
