<template>
  <div class="about-content">
    <p>
      Édition électronique du <em>Glossarium mediae et infimae latinitatis</em> de Charles du Fresne,
      sieur du Cange, dans l'édition Favre. Elle réunit :
    </p>
    <ul>
      <li>le <em>Glossarium</em>, glossaire du latin médiéval, en une ressource par lettre, de A à Z ;</li>
      <li>
        le <router-link :to="glossaireFrancaisRoute">Glossaire français</router-link>, qui fait suite au
        <em>Glossarium</em> pour les mots de l'ancien français ;
      </li>
      <li>
        les index du tome X : l'index des auteurs (<em>Index seu Nomenclator scriptorum</em>) et les
        index thématiques (<em>Indices ad Glossarium</em>), avec l'index des matières de Carpentier.
      </li>
    </ul>
  </div>
</template>

<script setup>
defineProps({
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

const glossaireFrancaisRoute = '/ducange/document/ducange_gloss_fr'
</script>
