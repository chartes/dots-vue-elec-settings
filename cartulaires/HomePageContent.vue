<template>
  <div class="carte-cartulaires-home">
    <div class="carte-cartulaires">
      <aside class="cc-col-gauche">
        <div v-if="descriptionTexte" class="cc-apropos">
          <p>{{ descriptionTexte }}</p>
        </div>
        <nav class="cc-menu" aria-label="Liste des cartulaires par diocèse">
          <h2>Carte des cartulaires</h2>
          <p class="cc-note">
            Fond : carte de Cassini (IGN / BnF).
          </p>
          <input
            v-model="filtre"
            type="search"
            class="cc-filtre"
            placeholder="Filtrer…"
            aria-label="Filtrer les cartulaires"
          >
          <div class="cc-liste">
            <template v-for="groupe in groupesFiltres" :key="groupe.diocese">
              <h3>{{ groupe.diocese }}</h3>
              <button
                v-for="lieu in groupe.lieux"
                :key="lieu.id"
                type="button"
                :data-id="lieu.id"
                :class="{ actif: actifId === lieu.id }"
                @click="allerA(lieu)"
              >
                {{ lieu.titre }}
              </button>
            </template>
          </div>
        </nav>
      </aside>
      <div ref="carteEl" class="cc-carte" />
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  applicationRootUrl: {
    type: String,
    default: '/'
  },
  dtsCollectionDescription: {
    type: String,
    default: ''
  },
  customCollectionDescription: {
    type: String,
    default: ''
  }
})

const LIEUX = [
  { id: 'SLES-PR', titre: 'Cartulaire du prieuré de Saint-Leu d’Esserent', diocese: 'Diocèse de Beauvais', lon: 2.4219, lat: 49.2181, source: 'TEI (lien Cassini)' },
  { id: 'SGGO-PR', titre: 'Cartulaire du prieuré bénédictin de Saint-Gondon sur Loire', diocese: 'Diocèse de Bourges', lon: 2.541389, lat: 47.698889, source: 'TEI (lien Cassini)' },
  { id: 'NDCH-EG', titre: 'Cartulaire de Notre-Dame de Chartres', diocese: 'Diocèse de Chartres', lon: 1.487778, lat: 48.447778, source: 'Wikidata Q180274', avalider: true },
  { id: 'NDMA-AB', titre: 'Cartulaire de Notre-Dame de Maintenon', diocese: 'Diocèse de Chartres', lon: 1.57627, lat: 48.5876, source: 'TEI (lien Cassini)' },
  { id: 'STEP-AB', titre: "Cartulaires de Saint-Thomas d'Epernon", diocese: 'Diocèse de Chartres', lon: 1.6725, lat: 48.609444, source: 'TEI (lien Cassini)' },
  { id: 'SCOR-EG', titre: "Cartulaire de Sainte-Croix d'Orléans", diocese: 'Diocèse d’Orléans', lon: 1.91041, lat: 47.90187, source: 'Wikidata Q1366553', avalider: true },
  { id: 'SMMI-AB', titre: 'Abbaye de Saint-Mesmin de Micy', diocese: 'Diocèse d’Orléans', lon: 1.868333, lat: 47.881944, source: 'Wikidata Q334190', avalider: true },
  { id: 'CGPA-RE', titre: 'Cartulaire général de Paris', diocese: 'Diocèse de Paris', lon: 2.352222, lat: 48.856614, source: 'Wikidata Q90 (Paris)', avalider: true },
  { id: 'HDPAR-HD', titre: 'Hôtel-Dieu de Paris', diocese: 'Diocèse de Paris', lon: 2.348806, lat: 48.854639, source: 'Wikidata Q1294736', avalider: true },
  { id: 'NDMT-AB', titre: "Recueil des chartes de l'abbaye royale de Montmartre", diocese: 'Diocèse de Paris', lon: 2.3419444, lat: 48.8866667, source: 'TEI (lien Cassini)' },
  { id: 'NDPA-EG', titre: 'Cartulaire de Notre-Dame de Paris', diocese: 'Diocèse de Paris', lon: 2.3498, lat: 48.853, source: 'Wikidata Q2981', avalider: true },
  { id: 'NDPR-AB', titre: "Cartulaire de l'abbaye de Porrois", diocese: 'Diocèse de Paris', lon: 2.015773, lat: 48.745076, source: 'TEI (lien Cassini)' },
  { id: 'NDRC-AB', titre: "Cartulaire de l'abbaye de Notre-Dame de la Roche", diocese: 'Diocèse de Paris', lon: 1.95529, lat: 48.73509, source: 'TEI (lien Cassini)' },
  { id: 'NDVC-AB', titre: 'Cartulaire des Vaux-de-Cernay', diocese: 'Diocèse de Paris', lon: 1.936111, lat: 48.683889, source: 'TEI (lien Cassini)' },
  { id: 'SAPC-AB', titre: 'Cartulaire de l’abbaye de Saint-Antoine-des-Champs', diocese: 'Diocèse de Paris', lon: 2.3825, lat: 48.848889, source: 'Wikidata Q1500914', avalider: true },
  { id: 'SGDP-AB', titre: 'Abbaye de Saint-Germain-des-Prés', diocese: 'Diocèse de Paris', lon: 2.334444, lat: 48.853889, source: 'Wikidata Q334186', avalider: true },
  { id: 'SGLY-PR', titre: 'Prieuré de Saint-Germain-en-Laye', diocese: 'Diocèse de Paris', lon: 2.09419, lat: 48.8978, source: 'TEI (lien Cassini)' },
  { id: 'SGPA-AB', titre: 'Recueil des chartes de l’abbaye Sainte-Geneviève de Paris', diocese: 'Diocèse de Paris', lon: 2.347833, lat: 48.845889, source: 'Wikidata Q1766069', avalider: true },
  { id: 'SMCP-PR', titre: 'Recueil de chartes et documents de Saint-Martin des Champs', diocese: 'Diocèse de Paris', lon: 2.355, lat: 48.865833, source: 'TEI (lien Cassini)' },
  { id: 'SMPA-AB', titre: 'Chartes et documents de l’abbaye de Saint-Magloire', diocese: 'Diocèse de Paris', lon: 2.350194, lat: 48.864461, source: 'Wikidata Q24342838', avalider: true },
  { id: 'SMPA-EG', titre: 'Cartulaire et censier de Saint-Merry de Paris', diocese: 'Diocèse de Paris', lon: 2.35083, lat: 48.85906, source: 'TEI (lien Cassini)' },
  { id: 'SSCO-AB', titre: 'Cartulaire de Saint-Spire de Corbeil au diocèse de Paris', diocese: 'Diocèse de Paris', lon: 2.482667, lat: 48.611861, source: 'TEI (lien Cassini)' },
  { id: 'HDPO-HD', titre: "Cartulaire de l'Hôtel-Dieu de Pontoise", diocese: 'Diocèse de Rouen', lon: 2.100833, lat: 49.050833, source: 'TEI (lien Cassini)' },
  { id: 'MAUB-AB', titre: 'Cartulaire de l’abbaye de Maubuisson', diocese: 'Diocèse de Rouen', lon: 2.1168, lat: 49.0462, source: 'Wikidata Q915291', avalider: true },
  { id: 'SMPO-AB', titre: "Cartulaire de l'abbaye de Saint-Martin de Pontoise", diocese: 'Diocèse de Rouen', lon: 2.093101, lat: 49.042203, source: 'TEI (lien Cassini)' },
  { id: 'VNDP-AB', titre: 'Cartulaire de l’hôpital de l’abbaye du Val-Notre-Dame', diocese: 'Diocèse de Rouen', lon: 2.226389, lat: 49.078611, source: 'Wikidata Q1775511', avalider: true },
  { id: 'SCCO-AB', titre: 'Cartulaire de l’abbaye de Saint-Corneille de Compiègne', diocese: 'Diocèse de Senlis', lon: 2.824603, lat: 49.417389, source: 'Wikidata Q334139', avalider: true },
  { id: 'SCHA-PR', titre: 'Cartulaire du prieuré de Saint-Christophe-en-Halatte', diocese: 'Diocèse de Senlis', lon: 2.5977, lat: 49.2603, source: 'TEI (lien Cassini)' },
  { id: 'NDMV-AB', titre: "Cartulaire de l'abbaye Notre-Dame de Morienval", diocese: 'Diocèse de Soissons', lon: 2.922194, lat: 49.298167, source: 'TEI (lien Cassini)' },
  { id: 'cartulaire-blanc', titre: 'Cartulaire blanc de l’abbaye de Saint-Denis', diocese: 'Abbaye de Saint-Denis', lon: 2.359722, lat: 48.935556, source: 'Wikidata Q184407', avalider: true }
]

const ZOOM_LIEU = 14
const carteEl = ref(null)
const filtre = ref('')
const actifId = ref(null)

let carte = null
const marques = {}
let groupeMarques = null
let resizeTimer = null
let pendingPopupHandler = null

const descriptionTexte = computed(() => {
  return (props.dtsCollectionDescription || props.customCollectionDescription || '').trim()
})

const docBaseUrl = computed(() => {
  const root = (props.applicationRootUrl || '/').replace(/\/?$/, '/')
  return `${root}cartulaires/document/`
})

const groupesFiltres = computed(() => {
  const q = filtre.value.trim().toLowerCase()
  const parDiocese = {}
  for (const l of LIEUX) {
    if (q && !l.titre.toLowerCase().includes(q) && !l.diocese.toLowerCase().includes(q)) continue
    ;(parDiocese[l.diocese] ||= []).push(l)
  }
  return Object.entries(parDiocese).map(([diocese, lieux]) => ({
    diocese,
    lieux: [...lieux].sort((a, b) => a.titre.localeCompare(b.titre, 'fr'))
  }))
})

function chargerLeaflet () {
  if (typeof window === 'undefined') return Promise.resolve(null)
  if (!document.getElementById('leaflet-css-194')) {
    const link = document.createElement('link')
    link.id = 'leaflet-css-194'
    link.rel = 'stylesheet'
    link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'
    document.head.appendChild(link)
  }
  if (window.L) return Promise.resolve(window.L)
  return new Promise((resolve, reject) => {
    const existant = document.getElementById('leaflet-js-194')
    if (existant) {
      existant.addEventListener('load', () => resolve(window.L))
      existant.addEventListener('error', reject)
      return
    }
    const script = document.createElement('script')
    script.id = 'leaflet-js-194'
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'
    script.onload = () => resolve(window.L)
    script.onerror = reject
    document.head.appendChild(script)
  })
}

function allerA (lieu) {
  actifId.value = lieu.id
  const btn = document.querySelector(`.cc-menu button[data-id="${lieu.id}"]`)
  if (btn) btn.scrollIntoView({ block: 'nearest' })
  if (!carte || !marques[lieu.id]) return
  if (pendingPopupHandler) {
    carte.off('moveend', pendingPopupHandler)
    pendingPopupHandler = null
  }
  carte.closePopup()
  const target = window.L.latLng(lieu.lat, lieu.lon)
  const dejaSurPlace = carte.getZoom() >= ZOOM_LIEU && carte.getCenter().distanceTo(target) < 50
  if (dejaSurPlace) {
    marques[lieu.id].openPopup()
    return
  }
  pendingPopupHandler = () => {
    pendingPopupHandler = null
    if (marques[lieu.id]) marques[lieu.id].openPopup()
  }
  carte.once('moveend', pendingPopupHandler)
  carte.flyTo([lieu.lat, lieu.lon], ZOOM_LIEU, { duration: 1.2 })
}

onMounted(async () => {
  const L = await chargerLeaflet().catch(() => null)
  if (!L || !carteEl.value) return

  const wmts = (layer, fmt, tms) =>
    'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=' + layer +
    '&STYLE=normal&TILEMATRIXSET=' + tms + '&TILEMATRIX={z}&TILECOL={x}&TILEROW={y}&FORMAT=' + fmt

  const cassini = L.tileLayer(
    wmts('BNF-IGNF_GEOGRAPHICALGRIDSYSTEMS.CASSINI', 'image/png', 'PM_6_14'),
    { minZoom: 6, maxNativeZoom: 14, maxZoom: 18, attribution: 'Carte de Cassini © BnF / IGN' }
  )
  const plan = L.tileLayer(
    wmts('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 'image/png', 'PM'),
    { minZoom: 6, maxZoom: 18, attribution: 'Plan IGN © IGN' }
  )

  carte = L.map(carteEl.value, { layers: [cassini], minZoom: 6, maxZoom: 18 })
  L.control.layers({ 'Carte de Cassini (XVIIIe s.)': cassini, 'Plan IGN actuel': plan }).addTo(carte)

  groupeMarques = L.featureGroup().addTo(carte)
  for (const l of LIEUX) {
    const m = L.circleMarker([l.lat, l.lon], {
      radius: 7,
      weight: 2,
      color: '#fff',
      fillColor: '#5f004d',
      fillOpacity: 0.92
    })
    m.bindPopup(
      `<strong>${l.titre}</strong><br>${l.diocese}<br>` +
      `<a href="${docBaseUrl.value}${encodeURIComponent(l.id)}">Ouvrir l’édition</a>` +
      `<br><span class="cc-source">Coordonnées : ${l.source}</span>`
    )
    m.bindTooltip(l.titre, {
      direction: 'top',
      offset: [0, -8],
      opacity: 0.98,
      className: 'cc-tooltip'
    })
    m.on('mouseover', () => {
      m.setStyle({ radius: 9, fillOpacity: 1 })
      m.openTooltip()
    })
    m.on('mouseout', () => {
      m.setStyle({ radius: 7, fillOpacity: 0.92 })
    })
    m.on('click', () => allerA(l))
    m.addTo(groupeMarques)
    marques[l.id] = m
  }

  carte.fitBounds(groupeMarques.getBounds(), { padding: [30, 30] })

  const Ensemble = L.Control.extend({
    options: { position: 'topleft' },
    onAdd () {
      const b = L.DomUtil.create('button', 'cc-ensemble')
      b.type = 'button'
      b.textContent = 'Vue d’ensemble'
      L.DomEvent.disableClickPropagation(b)
      b.addEventListener('click', () => {
        actifId.value = null
        carte.closePopup()
        carte.flyToBounds(groupeMarques.getBounds(), { padding: [30, 30], duration: 1 })
      })
      return b
    }
  })
  new Ensemble().addTo(carte)

  // Assure le bon calcul de taille après l'animation d'ouverture du panneau CollectionHeader
  resizeTimer = window.setTimeout(() => {
    if (carte) {
      carte.invalidateSize()
      carte.fitBounds(groupeMarques.getBounds(), { padding: [30, 30] })
    }
  }, 350)
})

onBeforeUnmount(() => {
  if (resizeTimer) window.clearTimeout(resizeTimer)
  if (carte) {
    carte.remove()
    carte = null
  }
})
</script>

<style scoped>
.carte-cartulaires-home {
  --fond: #fbf8f2;
  --texte: #2b2620;
  --accent: #5f004d;
  --bord: #d9cfbf;
  margin: 0 0 0.75rem;
}
.carte-cartulaires {
  display: grid;
  grid-template-columns: minmax(300px, 360px) 1fr;
  gap: 24px;
  align-items: stretch;
  color: var(--texte);
}
.cc-col-gauche {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
  max-height: 520px;
}
.cc-apropos {
  flex: 0 0 auto;
  font-family: var(--font-primary, inherit);
  font-size: 16px;
  line-height: 1.6;
  color: #222;
}
.cc-apropos p {
  margin: 0;
}
.cc-menu {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 14px;
  border: 1px solid var(--bord);
  border-radius: 6px;
  background: var(--fond);
  font: 14px/1.4 Georgia, serif;
}
.cc-menu h2 {
  font-size: 17px;
  margin: 0 0 6px;
  color: var(--texte);
}
.cc-note {
  font-size: 12px;
  margin: 0 0 10px;
  color: #6b6257;
}
.cc-dot-avalider {
  color: var(--avalider);
}
.cc-filtre {
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--bord);
  border-radius: 4px;
  font: inherit;
  margin-bottom: 8px;
  background: #fff;
}
.cc-menu h3 {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin: 12px 0 4px;
  color: var(--accent);
}
.cc-menu button {
  display: block;
  width: 100%;
  text-align: left;
  background: none;
  border: 0;
  padding: 4px 6px;
  font: inherit;
  font-size: 13.5px;
  cursor: pointer;
  border-radius: 3px;
  color: inherit;
}
.cc-menu button:hover,
.cc-menu button.actif {
  background: #efe6d6;
}
.cc-carte {
  height: 520px;
  min-height: 360px;
  border: 1px solid var(--bord);
  border-radius: 6px;
  overflow: hidden;
  z-index: 1;
}
:deep(.leaflet-tooltip.cc-tooltip) {
  background: #fff;
  color: #2b2620;
  border: 1px solid #5f004d;
  border-radius: 4px;
  padding: 4px 8px;
  font: 13px/1.3 Georgia, serif;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
  z-index: 700;
}
:deep(.leaflet-popup-content a) {
  color: #5f004d;
  font-weight: bold;
}
:deep(.cc-source) {
  font-size: 11px;
  color: #6b6257;
}
:deep(.cc-ensemble) {
  background: #fff;
  border: 2px solid rgba(0, 0, 0, 0.2);
  border-radius: 4px;
  padding: 5px 8px;
  font: 13px Georgia, serif;
  cursor: pointer;
}
@media (max-width: 900px) {
  .carte-cartulaires {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .cc-col-gauche {
    max-height: none;
  }
  .cc-menu {
    max-height: 220px;
  }
  .cc-carte {
    height: 380px;
  }
}
</style>

<style>
/* Pleine largeur sur l'accueil Cartulaires pour afficher À propos à gauche et la carte à droite */
.collection-about:has(.carte-cartulaires-home) .home-article-wrapper {
  width: 100% !important;
  padding: 28px 36px !important;
}
</style>
