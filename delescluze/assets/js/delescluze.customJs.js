import '../../../elec/assets/js/elec.customJs.js'

const liensEditionDelescluze = new WeakMap()
document.addEventListener('change', ({ target }) => {
  if (!target.matches?.('[collid="delescluze"] #article .dl-mode')) return

  const article = target.closest('#article')
  const transcription = article.querySelector('.dl-mode-tr:checked')
  article.querySelectorAll('a.linkToIndex, a.dl-renvoi, a.bibl').forEach(lien => {
    if (transcription && lien.hasAttribute('href')) {
      liensEditionDelescluze.set(lien, lien.getAttribute('href'))
      lien.removeAttribute('href')
    } else if (!transcription && liensEditionDelescluze.has(lien)) {
      lien.setAttribute('href', liensEditionDelescluze.get(lien))
      liensEditionDelescluze.delete(lien)
    }
  })
})
