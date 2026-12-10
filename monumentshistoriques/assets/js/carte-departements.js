import carteFrance from '../images/carte-france-departements.png'

const vignettes = import.meta.glob('../images/*.jpg', { query: '?url', import: 'default' })

function activerCarte (plan) {
  const image = plan.querySelector('.mh-plan-img')
  const zones = [...plan.querySelectorAll('area')]
  const coordonnees = zones.map(zone => zone.coords.split(',').map(Number))
  const largeur = Number(image.getAttribute('width'))
  const hauteur = Number(image.getAttribute('height'))

  image.src = carteFrance
  const dimensions = new ResizeObserver(([entree]) => {
    if (!plan.isConnected) return
    const { width, height } = entree.contentRect
    if (!width || !height) return
    zones.forEach((zone, i) => {
      zone.coords = coordonnees[i].map((valeur, j) =>
        Math.round(valeur * (j % 2 ? height / hauteur : width / largeur))
      ).join(',')
    })
  })
  dimensions.observe(image)
  const apercu = plan.parentElement.querySelector('.mh-apercu-departement')
  if (apercu) activerApercu(apercu, zones)
  return dimensions
}

function activerApercu (apercu, zones) {
  const titre = apercu.querySelector('.mh-apercu-nom')
  const vignette = apercu.querySelector('img')
  const lien = apercu.querySelector('a')
  let selection
  async function afficher (zone) {
    if (selection === zone) return
    selection = zone
    const fichier = zone.dataset.vignette.split('/').at(-1)
    titre.textContent = zone.title
    vignette.alt = `Carte du département ${zone.alt}`
    vignette.hidden = true
    lien.href = zone.href
    lien.hidden = false
    const charger = vignettes[`../images/${fichier}`]
    const source = charger ? await charger().catch(() => zone.dataset.vignette) : zone.dataset.vignette
    if (selection === zone) {
      vignette.src = source
      vignette.hidden = false
    }
  }

  zones.forEach(zone => {
    zone.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') afficher(zone)
    })
    zone.addEventListener('focus', () => afficher(zone))
    zone.addEventListener('click', event => {
      if (event.pointerType !== 'touch' && !(event.detail && matchMedia('(hover: none)').matches)) return
      event.preventDefault()
      afficher(zone)
      apercu.scrollIntoView({ block: 'nearest' })
    })
  })
}

const cartes = new Map()
function preparerCartes () {
  for (const [plan, dimensions] of cartes) {
    if (plan.isConnected) continue
    dimensions.disconnect()
    cartes.delete(plan)
  }
  if (!document.querySelector('.mh-edition')) return
  document.querySelectorAll('.mh-carte-index .mh-plan').forEach(plan => {
    if (!cartes.has(plan)) cartes.set(plan, activerCarte(plan))
  })
}

new MutationObserver(preparerCartes).observe(document.documentElement, { childList: true, subtree: true })
preparerCartes()
