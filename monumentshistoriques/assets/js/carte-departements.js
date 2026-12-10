import carteFrance from '../images/carte-france-departements.png'

const vignettes = import.meta.glob('../images/*.jpg', { query: '?url', import: 'default' })

function activerCarte (plan) {
  const image = plan.querySelector('.mh-plan-img')
  const zones = [...plan.querySelectorAll('area')]
  const coordonnees = zones.map(zone => zone.coords.split(',').map(Number))
  const largeur = Number(image.getAttribute('width'))
  const hauteur = Number(image.getAttribute('height'))

  image.src = carteFrance
  const recaler = () => {
    if (!plan.isConnected || plan.hidden) return
    const { width, height } = image.getBoundingClientRect()
    if (!width || !height) return
    zones.forEach((zone, i) => {
      zone.coords = coordonnees[i].map((valeur, j) =>
        Math.round(valeur * (j % 2 ? height / hauteur : width / largeur))
      ).join(',')
    })
  }
  const dimensions = new ResizeObserver(recaler)
  dimensions.observe(image)
  const apercu = plan.parentElement && plan.parentElement.querySelector('.mh-apercu-departement')
  if (apercu) activerApercu(apercu, zones, plan.classList.contains('mh-plan--regions'))
  return { dimensions, recaler }
}

function activerApercu (apercu, zones, estRegion) {
  const titre = apercu.querySelector('.mh-apercu-nom')
  const details = apercu.querySelector('.mh-apercu-details')
  const vignette = apercu.querySelector('img')
  const lien = apercu.querySelector('a')
  let selection

  async function afficher (zone) {
    if (selection === zone) return
    selection = zone
    if (estRegion) {
      const parties = (zone.title || zone.alt || '').split(/\s+—\s+/)
      titre.textContent = parties[0] || zone.alt
      if (details) {
        details.textContent = parties[1] ? `Départements : ${parties[1]}` : ''
        details.hidden = !parties[1]
      }
      vignette.hidden = true
      lien.href = zone.href
      lien.textContent = `Ouvrir l’index Mérimée (${zone.alt})`
      lien.hidden = false
      return
    }
    const fichier = (zone.dataset.vignette || '').split('/').at(-1)
    titre.textContent = zone.title
    if (details) details.hidden = true
    vignette.alt = `Carte du département ${zone.alt}`
    vignette.hidden = true
    lien.href = zone.href
    lien.textContent = 'Ouvrir l’index Mérimée'
    lien.hidden = false
    const charger = vignettes[`../images/${fichier}`]
    const source = charger ? await charger().catch(() => zone.dataset.vignette) : zone.dataset.vignette
    if (selection === zone && source) {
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

function activerBascule (section) {
  if (section.dataset.mhBascule) return
  const boutons = [...section.querySelectorAll('.mh-plans-bascule button[data-mh-carte-mode]')]
  const planDep = section.querySelector('.mh-plan--departements')
  const planReg = section.querySelector('.mh-plan--regions')
  const apercu = section.querySelector('.mh-apercu-departement')
  if (!boutons.length || !planDep || !planReg) return
  section.dataset.mhBascule = '1'

  const choisir = mode => {
    const reg = mode === 'regions'
    planDep.hidden = reg
    planReg.hidden = !reg
    boutons.forEach(b => {
      const actif = b.dataset.mhCarteMode === mode
      b.setAttribute('aria-selected', String(actif))
      b.classList.toggle('mh-plans-onglet--actif', actif)
    })
    if (apercu) {
      const titre = apercu.querySelector('.mh-apercu-nom')
      const details = apercu.querySelector('.mh-apercu-details')
      const img = apercu.querySelector('img')
      const lien = apercu.querySelector('a')
      if (titre) titre.textContent = reg ? 'Survolez une région sur la carte.' : 'Survolez un département sur la carte.'
      if (details) details.hidden = true
      if (img) img.hidden = true
      if (lien) lien.hidden = true
    }
    const cible = reg ? planReg : planDep
    const etat = cartes.get(cible)
    if (etat) requestAnimationFrame(etat.recaler)
  }

  boutons.forEach(b => b.addEventListener('click', () => choisir(b.dataset.mhCarteMode)))
}

const cartes = new Map()
function preparerCartes () {
  for (const [plan, etat] of cartes) {
    if (plan.isConnected) continue
    etat.dimensions.disconnect()
    cartes.delete(plan)
  }
  if (!document.querySelector('.mh-edition')) return
  document.querySelectorAll('.mh-carte-index').forEach(activerBascule)
  document.querySelectorAll('.mh-carte-index .mh-plan').forEach(plan => {
    if (!cartes.has(plan)) cartes.set(plan, activerCarte(plan))
  })
}

new MutationObserver(preparerCartes).observe(document.documentElement, { childList: true, subtree: true })
preparerCartes()
