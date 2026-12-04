<script setup>
import { ref, watch } from 'vue'
import { getDocumentFromApi } from '@/api/document'
import { router } from '@/router'

const props = defineProps({ contentRef: { type: String, required: true } })
const resource = 'testaments-poilus-edition'
const html = ref('')
const error = ref('')

watch(() => props.contentRef, async (id, _, onCleanup) => {
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  html.value = ''
  error.value = ''
  try {
    const raw = await getDocumentFromApi(`${resource}&ref=${encodeURIComponent(id)}`, false, 'html', undefined, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)])
    })
    if (controller.signal.aborted) return
    const doc = new DOMParser().parseFromString(raw, 'text/html')
    const section = doc.getElementById(id)
    if (!section) throw new Error('Fragment indisponible')
    section.querySelectorAll('script, .bookmark').forEach(node => node.remove())
    section.querySelectorAll('*').forEach(element => {
      for (const attr of Array.from(element.attributes)) {
        if (attr.name.startsWith('on')) element.removeAttribute(attr.name)
      }
    })
    section.querySelectorAll('a[href]').forEach(link => {
      const href = link.getAttribute('href')
      if (href.startsWith(`${resource}?`)) {
        const url = new URL(href, window.location.href)
        link.href = router.resolve({
          name: 'Document',
          params: { collId: 'testaments-poilus', id: resource },
          query: Object.fromEntries(url.searchParams),
          hash: url.hash
        }).href
      }
      if (link.matches('figure a.pb[href^="https:"]') && !link.textContent.trim() && !link.children.length) {
        const image = doc.createElement('img')
        image.src = link.href
        image.alt = link.closest('figure').querySelector('.figDesc')?.textContent.trim() || 'Fac-similé'
        image.loading = 'lazy'
        link.removeAttribute('aria-label')
        link.append(image)
      }
    })
    html.value = section.outerHTML
  } catch {
    if (!controller.signal.aborted) error.value = 'Cette section est momentanément indisponible.'
  }
}, { immediate: true })
</script>

<template>
  <div class="about-content poilus-paratexte">
    <div v-if="html" v-html="html"></div>
    <p v-else-if="error" role="alert">{{ error }}</p>
    <p v-else role="status">Chargement…</p>
  </div>
</template>

<style scoped>
.poilus-paratexte :deep(figure) { margin: 1rem 0; }
.poilus-paratexte :deep(figure img) { max-width: 100%; max-height: 28rem; object-fit: contain; }
</style>
