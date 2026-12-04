<script setup>
// URL du site qui sert la page (dev, sandbox…)
const origin = window.location.origin
const edition = { path: '/testaments-poilus' }
const testament = { path: '/testaments-poilus/document/testaments-poilus-edition', query: { refId: 'will-005' } }
</script>
<template>
  <div class="about-content">
    <div>
<section class="div level2" id="cite"><h2 class="head">Citer la présente édition</h2><p class="p noindent">Pour citer la présente édition dans son ensemble, utiliser la mention
                     suivante : <span class="bibl"><span class="respStmt"><span class="persName"><span class="surname">Nougaret</span> (<span class="forename">Christine</span>)</span>, <span class="persName"><span class="surname">Clavaud</span> (<span class="forename">Florence</span>)</span> (dirs.)</span>, <cite class="title">Testaments
                           de guerre de Poilus parisiens (1914-1918) : une édition
                           critique</cite>. Paris : <span class="publisher">École nationale des
                           chartes</span>, <span class="date">2017-....</span> <span class="note">Édition numérique en ligne : <router-link :to="edition">{{ origin }}{{ $router.resolve(edition).href }}</router-link> (consulté le
                           [date de consultation]).</span></span></p><p class="p">Pour citer une page de la présente édition, utiliser la mention suivante : <span class="bibl"><span class="respStmt"><span class="persName"><span class="surname">Nougaret</span> (<span class="forename">Christine</span>)</span>, <span class="persName"><span class="surname">Clavaud</span> (<span class="forename">Florence</span>)</span> (dirs.)</span>, <cite class="title">[Titre de la page citée]</cite>, dans <cite class="title">Testaments de guerre de Poilus parisiens (1914-1918) : une édition
                           critique</cite>. Paris : <span class="publisher">École nationale des
                           chartes</span>, <span class="date">2017-....</span> <span class="note">En
                           ligne : [adresse web de la page citée] (consulté le [date de
                           consultation]).</span></span></p><p class="p">Exemple : pour citer le testament n° 5 : <span class="bibl"><span class="respStmt"><span class="persName"><span class="surname">Nougaret</span> (<span class="forename">Christine</span>)</span>, <span class="persName"><span class="surname">Clavaud</span> (<span class="forename">Florence</span>)</span> (dirs.)</span>, <cite class="title">Testament n° 5 (Étienne Joseph Driancourt, 1<sup>er</sup> août 1914)</cite>, dans <cite class="title">Testaments de
                           guerre de Poilus parisiens (1914-1918) : une édition
                           critique</cite>. Paris : <span class="publisher">École nationale des
                           chartes</span>, <span class="date">2017-....</span> <span class="note">En
                           ligne : <router-link class="tp-renvoi-testament internalLink" :to="testament">{{ origin }}{{ $router.resolve(testament).href }}</router-link>
                           (consulté le [date de consultation]).</span></span></p></section><section class="div level2" id="mentionsLegales-licence"><h2 class="head">Licence</h2><section class="div level3" id="div1-2-1"><p class="p">L’interface, les fonctionnalités, la forme et le contenu du présent site
                        constituent, ensemble, <em class="bold">une œuvre protégée par les lois en
                           vigueur sur la propriété intellectuelle</em>.</p></section><section class="div level3" id="div1-2-2"><h3 class="head">Réutilisation des images numériques</h3><p class="p noindent">Les reproductions des documents des Archives nationales sont destinées à un usage privé.
                        Toute utilisation pour une publication, une exposition, une diffusion plus large doit faire l'objet d’une demande de réutilisation des données publiques (<a class="externalLink" href="http://www.archives-nationales.culture.gouv.fr/fr/web/guest/reutilisation-des-donnees-publiques">En savoir plus</a>).</p></section><section class="div level3" id="div1-2-3"><h3 class="head">Réutilisation de l’édition des testaments</h3><p class="p noindent">L’École nationale des chartes met à disposition cette ressource électronique
                        structurée (introduction, édition proprement dite des testaments, index), protégée par le code de la propriété intellectuelle sur les
                        bases de données (L341-1), selon les termes de la licence Creative Commons :
                        « Paternité - Pas d’Utilisation Commerciale - Pas de Modification  2.0
                        France ». Cette licence est disponible en ligne : <a class="externalLink" href="http://creativecommons.org/licenses/by-nc-nd/2.0/fr/">http://creativecommons.org/licenses/by-nc-nd/2.0/fr/</a> ou par
                        courrier postal à Creative Commons, 171 Second Street, Suite 300, San
                        Francisco, California 94105, USA.</p><p class="p"><span class="paragraphLabel">Paternité</span> : l’École nationale des chartes
                        demande à ce que toute publication dérivée de ses ressources électroniques
                        comporte : </p><ul class="none">
                           <li>1) le nom de l’École nationale des chartes et son logo ainsi que la
                              mention des auteurs de l’édition ;</li>
                           <li>2) l’URI permettant d’accéder à la page citée, ou à défaut à la
                              page d’accueil de ce site web ;</li>
                           <li>3) la date du fichier source utilisé.</li>
                        </ul><p class="p"><span class="paragraphLabel">Pas d’Utilisation Commerciale</span> : L’École
                        nationale des chartes souhaite encourager l’utilisation et l’amélioration de
                        ses ressources électroniques, pour les intérêts de l’enseignement et de la
                        recherche. Toute autorisation au-delà du champ de cette licence doit être
                        obtenue auprès de l’École nationale des chartes.</p><p class="p"><span class="paragraphLabel">Pas de modification</span> : Afin de mieux servir
                        la communauté scientifique, l’École nationale des chartes s’engage à
                        conserver et à toujours offrir publiquement la version la plus à jour de ses
                        ressources électroniques par une URI pérenne. Elle s’engage à les corriger
                        et à les améliorer, à intégrer les contributions qui lui sont soumises
                        (après validation par un comité scientifique), et à référencer l’origine de
                        ces contributions. Toute modification de la ressource qui ne serait pas
                        reversée à la version de référence sous l’autorité éditoriale de l’École
                        nationale des chartes doit faire l’objet de l’accord de celle-ci, afin de ne
                        pas disperser les contributions et de permettre les meilleures conditions
                        possibles de collaboration scientifique.</p><p class="p"> Tout litige soulevé par le non respect des termes de cette licence sera
                        soumis à la juridiction des tribunaux de Paris.</p></section><section class="div level3" id="div1-2-4"><p class="p">Certains des fichiers XML/TEI correspondant aux contenus textuels de ce site
                        (édition critique des documents, index) seront rendus téléchargeables
                        ultérieurement.</p></section></section>
    </div>
  </div>
</template>
