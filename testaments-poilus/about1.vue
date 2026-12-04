<script setup>
import enveloppeImg from './assets/images/enveloppe-testamentNicolon-v2.jpg'

const testament124 = {
  path: '/testaments-poilus/document/testaments-poilus-edition',
  query: { refId: 'will-124' }
}
</script>
<template>
  <div class="about-content">
    <div>
      <figure>
        <img
          :src="enveloppeImg"
          alt="Image de l'enveloppe du testament olographe de Georges François Marie Auguste Nicolon, mort pour la France à Paissy (Aisne), le 10 février 1917 (Archives nationales, MC/ET/LIX/1094, minute du 24 mars 1917)"
        >
        <figcaption>
          Enveloppe du testament olographe de Georges François Marie Auguste Nicolon, mort pour la France à Paissy (Aisne), le 10 février 1917 (Archives nationales, MC/ET/LIX/1094, minute du 24 mars 1917&#160;;&#160;<router-link :to="testament124">testament n° 124</router-link> dans la présente édition)
        </figcaption>
      </figure>
      <p class="p">
        Le raccourcissement des délais de communication des archives, suite à la loi de 2008, a permis l’accès aux minutes notariales de la Grande Guerre, matériau inaccessible jusqu’à ce jour aux historiens. Dans la continuité des travaux du Centre Jean-Mabillon sur l’écrit parisien, la présente édition électronique entend innover en fournissant aux chercheurs <strong>un échantillon significatif de testaments de Poilus parisiens, morts pour la France entre 1914 et 1922</strong>. Les 134 textes ici retenus, issus de trois études notariales parisiennes et conservés aux Archives nationales (Minutier central), permettront aux lecteurs de saisir le potentiel de ces écrits personnels pour approcher l’<strong>état d’esprit des combattants</strong>, alors que la perspective de la mort à la guerre est bien présente dans le secret de leur cœur.
      </p>
      <p class="p">
        Cette édition numérique a été réalisée pour la partie historique par Christine Nougaret, professeur à l’École nationale des chartes, et pour la partie technologique par Florence Clavaud, conservateur en chef du patrimoine aux Archives nationales, toutes deux membres du Centre Jean-Mabillon, avec la collaboration de Natalia Pashkeeva, diplômée du Master 2 Technologies numériques appliquées à l’histoire de l’École des chartes, doctorante à l’EHESS. Ce projet n’aurait pu se faire sans le soutien de Marie-Françoise Limon-Bonnet, conservateur général du patrimoine, responsable du Minutier central des notaires de Paris, et le concours de Mélisa Locatelli, secrétaire de documentation, responsable de la collecte des archives notariales au Minutier.
      </p>
      <p class="p">
        Ce travail constitue par ailleurs <strong>la première étape d’un projet plus vaste</strong> soutenu par le Laboratoire d’Excellence (LabEx) PATRIMA, pour lequel les Archives nationales, l’École nationale des chartes, l’université de Cergy-Pontoise, l’université Paris 8 et les Archives départementales des Yvelines se sont associées. L’objectif de ce projet est d’identifier, de numériser et d’éditer numériquement un nombre beaucoup plus important de ces testaments de Poilus, en faisant appel aux volontaires, à qui d’ici un an devrait être proposé un travail de transcription en ligne sur une plate-forme collaborative. Nous donnerons plus d’informations sur ce projet dès que possible.
      </p>
      <p class="p authorAndDate">
        Dernière modification en date du site web&#160;: le 16 mars 2017
      </p>
    </div>
  </div>
</template>
<style scoped>
figure {
  margin: 1rem 0;
}
figure img {
  max-width: 100%;
  max-height: 28rem;
  object-fit: contain;
}
</style>
