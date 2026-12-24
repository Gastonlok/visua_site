import {SectionHero} from '@/components/section-hero';
import {VisualCredit} from '@/components/page-visual';
import {visualSlots} from '@/lib/page-visuals';
import {pageMetadata} from '@/lib/seo';
import {translateNode} from '@/lib/i18n/tree';
import {getLocale} from '@/lib/i18n/server';
import credits from '@/lib/credits.json';

export async function generateMetadata(){return pageMetadata('/credits', 'Crédits des médias', 'Consultez les auteurs, sources et licences des photographies et panoramas présentés par VISUAA.', await getLocale())}
export default async function Page(){
 const locale=await getLocale();
 return translateNode(<main id="main" className="page-main prose">
  <SectionHero slot="page.credits" locale={locale} title="Les regards derrière les images." description="" eyebrow="PROVENANCE & DROITS" image="/images/kinshasa.webp" alt="Kinshasa et ses espaces verts" credit="Kinshasa · Irene2005"/>
  <p>Les photographies documentaires sont légendées avec leur contexte et leur auteur. Elles illustrent les métiers, les rencontres et les territoires ; elles ne sont pas présentées comme des séances ou des captations réalisées par VISUAA.</p>
  <p>La photographie de carrière a été prise près de Goma, au Nord-Kivu. Les photographies étudiantes montrent une rencontre EITI à l’Université protestante au Congo, à Kinshasa, en 2015. Aucun témoignage ni participation à VISUAA n’est attribué aux personnes représentées.</p>
  <h2>Document touristique ANAPI</h2><p>Les destinations sont documentées à partir du PDF Tourisme — ANAPI fourni par l’utilisateur. Les pages exactes sont indiquées dans chaque fiche. Les éventuelles illustrations extraites conservent leur attribution au document ; aucune licence libre n’est supposée.</p>
  <h2>Photographies et panorama</h2><p>Ces photographies ne renseignent pas sur les conditions actuelles d’accès aux lieux. Le panorama de démonstration représente la Forest Tower au Danemark.</p>
  {credits.map(c=><section key={c.file}><h2>{c.title}</h2><p>{c.location}<br/>Photographie : {c.author} · Captation : {c.date}</p><p><a href={c.sourcePage} target="_blank" rel="noreferrer">Page source sur Wikimedia Commons</a> · <a href={c.licenseUrl} target="_blank" rel="noreferrer">{c.license}</a></p><p>Modifications : redimensionnement, compression et recadrage d’affichage pour les affiches. Le panorama 360° conserve son ratio 2:1 et la sphère entière. Les adaptations restent soumises à la licence indiquée ; les images BY-SA conservent les mêmes conditions de partage. La version de Kinshasa est issue du recadrage de Chronus.</p></section>)}
  <h2>{locale==='en'?'Homepage images and videos':'Images et vidéos de l’accueil'}</h2>
  <ul>{visualSlots.filter(slot=>slot.id.startsWith('home.')).map(({id,label,fallback})=>
   <li key={id}>{label} · <VisualCredit slot={id} fallback={fallback.credit}/></li>
  )}</ul>
  <p>{locale==='en'?'The original CongoVR animation was created with Kling 2.5 via Magnific. The children wearing VR headsets are also a generated illustration.':'L’animation originale de CongoVR a été créée avec Kling 2.5 via Magnific. La scène des enfants portant des casques de réalité virtuelle est également une illustration générée.'}</p>
  <h2>Typographie</h2><p>La typographie Noto Sans est hébergée localement, sous licence SIL Open Font License. <a href="/fonts/OFL.txt">Licence Noto Sans</a> · <a href="/fonts/barlow-OFL.txt">Licence Barlow</a>.</p>
  <h2>Marque existante</h2><p>Le logo VISUA officiel a été fourni par son titulaire et intégré dans ses couleurs d’origine. Les droits de marque restent à leur titulaire.</p>
  <h2>Fiches pilotes</h2><p>Les textes métiers et destinations sont des propositions éditoriales à relire avant publication commerciale. Ils ne fournissent ni salaire, ni cursus local garanti, ni recommandation actuelle de déplacement.</p>
 </main>,locale);
}
