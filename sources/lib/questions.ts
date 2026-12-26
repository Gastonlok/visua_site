import type {Locale} from './i18n/locale';

export type QuestionSection={heading:string;text:string};
export type QuestionCopy={title:string;answer:string;sections:QuestionSection[];alt:string;next:{label:string;href:string}};
/** English is optional: without it, the question is listed on the French site only. */
export type Question={slug:string;image:string;credit:string;checked:string;fr:QuestionCopy;en:QuestionCopy|null;sources:{title:string;url:string}[]};
export type EditorialQuestion=Question&{version:number;publishedAt:string|null};
export const homeQuestionCount=3;

/** Built-in answers. A row with the same slug in the `questions` table replaces one of them (see db/questions.ts). */
export const questions:Question[]=[
 {
  slug:'corridor-de-lobito',image:'/images/questions/lobito.webp',credit:'Port de Lobito, Angola · David Stanley · 2015 · CC BY 2.0',checked:'2026-12-25',
  fr:{
   title:'C’est quoi, le corridor de Lobito ?',alt:'Navires et grues dans le port de Lobito, en Angola',
   answer:'C’est une voie ferrée qui relie les régions minières du sud de la RDC au port de Lobito, en Angola, sur l’océan Atlantique.',
   sections:[
    {heading:'Par où passe-t-il ?',text:'La ligne part de Kolwezi, dans le Lualaba, rejoint la frontière à Dilolo, puis traverse l’Angola jusqu’à la mer. Son exploitant annonce 1 739 km : environ 450 km en RDC et 1 289 km en Angola.'},
    {heading:'À quoi sert-il ?',text:'Il permet d’exporter le cuivre et le cobalt par l’Atlantique, et de faire venir des marchandises dans l’autre sens. L’exploitant annonce sept jours de trajet entre Lobito et Kolwezi.'},
    {heading:'Où en est le projet ?',text:'La ligne angolaise est exploitée par le consortium Lobito Atlantic Railway depuis 2024. En décembre 2025, il a obtenu 753 millions de dollars de prêts pour la moderniser. Le 26 août 2026, la RDC a confié à l’entreprise Mota-Engil la modernisation de 1 037 km de voies entre Dilolo et Sakania, avec un investissement attendu d’environ 1,8 milliard de dollars.'},
   ],
   next:{label:'Découvrir les métiers des mines',href:'/metiers?domaine=mines'},
  },
  en:{
   title:'What is the Lobito Corridor?',alt:'Ships and cranes in the port of Lobito, Angola',
   answer:'It is a railway linking the mining regions of the southern DRC to the port of Lobito in Angola, on the Atlantic Ocean.',
   sections:[
    {heading:'Where does it run?',text:'The line starts in Kolwezi, in Lualaba, reaches the border at Dilolo, then crosses Angola to the sea. Its operator gives a length of 1,739 km: about 450 km in the DRC and 1,289 km in Angola.'},
    {heading:'What is it for?',text:'It carries copper and cobalt to the Atlantic for export, and brings goods in the other way. The operator quotes a seven-day journey from Lobito to Kolwezi.'},
    {heading:'Where does the project stand?',text:'The Lobito Atlantic Railway consortium has operated the Angolan line since 2024. In December 2025 it secured US$753 million in loans to upgrade it. On 26 August 2026 the DRC entrusted Mota-Engil with upgrading 1,037 km of track between Dilolo and Sakania, with an expected investment of about US$1.8 billion.'},
   ],
   next:{label:'Explore careers in mining',href:'/metiers?domaine=mines'},
  },
  sources:[
   {title:'Lobito Atlantic Railway',url:'https://www.lobitoatlantic.com/'},
   {title:'Macao News, 19/12/2025',url:'https://macaonews.org/news/lusofonia/lobito-corridor-angola-loans/'},
   {title:'Zambia Transport & Logistics News, 04/09/2026',url:'https://zambiatransportandlogistics.com/2026/09/04/drc-signs-30-year-concession-to-upgrade-lobito-corridor/'},
  ],
 },
 {
  slug:'prix-du-cobalt',image:'/images/questions/cobalt.webp',credit:'Hétérogénite, minerai de cobalt du Congo · Vassil · 2013 · CC0',checked:'2026-12-25',
  fr:{
   title:'Savez-vous combien coûte un kilo de cobalt ?',alt:'Morceau d’hétérogénite, un minerai de cobalt du Congo, exposé dans un musée',
   answer:'Environ 33 dollars en moyenne en 2025, sur la Bourse des métaux de Londres. Ce prix change sans cesse.',
   sections:[
    {heading:'Un prix en dents de scie',text:'D’après l’institut géologique des États-Unis (USGS), le kilo valait en moyenne près de 64 dollars en 2022, puis environ 26 dollars en 2024, avant de remonter en 2025. L’USGS publie ces prix par livre ; nous les avons convertis en kilos.'},
    {heading:'Pourquoi la RDC compte autant',text:'En 2025, la RDC a extrait environ 73 % du cobalt mondial. Ses décisions pèsent donc sur le marché : en février 2025, elle a suspendu ses exportations, puis les a limitées par des quotas en octobre. Depuis le 30 novembre 2026, elles sont de nouveau suspendues, à cause de la baisse des prix et de l’excès d’offre.'},
    {heading:'À quoi sert le cobalt ?',text:'Il entre dans la fabrication de batteries lithium-ion et d’alliages très résistants, utilisés notamment dans les moteurs d’avion.'},
   ],
   next:{label:'Découvrir les métiers des mines',href:'/metiers?domaine=mines'},
  },
  en:{
   title:'Do you know how much a kilo of cobalt costs?',alt:'Piece of heterogenite, a cobalt ore from the Congo, displayed in a museum',
   answer:'About US$33 on average in 2025, on the London Metal Exchange. The price changes constantly.',
   sections:[
    {heading:'A price of ups and downs',text:'According to the US Geological Survey (USGS), a kilo averaged almost US$64 in 2022, then about US$26 in 2024, before rising again in 2025. The USGS publishes prices per pound; we converted them to kilos.'},
    {heading:'Why the DRC matters so much',text:'In 2025 the DRC mined about 73% of the world’s cobalt, so its decisions move the market: it suspended exports in February 2025, then replaced the ban with quotas in October. Since 30 November 2026 exports have been suspended again, because of falling prices and oversupply.'},
    {heading:'What is cobalt used for?',text:'It is used to make lithium-ion batteries and highly resistant alloys, notably for aircraft engines.'},
   ],
   next:{label:'Explore careers in mining',href:'/metiers?domaine=mines'},
  },
  sources:[{title:'USGS, Mineral Commodity Summaries 2026 : Cobalt (PDF)',url:'https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-cobalt.pdf'},{title:'ExportFocus Africa, 25/11/2026',url:'https://exportfocusafrica.com/2026/11/25/drc-reimposes-cobalt-export-suspension-from-30-november-as-prices-fall-and-global-stocks-rise/'}],
 },
 {
  slug:'okapi-zebre-ou-girafe',image:'/images/questions/okapi.webp',credit:'Okapi en parc animalier · k7hpn · 2024 · CC BY 2.0',checked:'2026-12-25',
  fr:{
   title:'L’okapi est-il un zèbre ?',alt:'Un okapi aux pattes rayées, dans un parc animalier',
   answer:'Non. Malgré ses pattes rayées, l’okapi est une girafe de forêt, et il est propre à la RDC.',
   sections:[
    {heading:'Où vit-il ?',text:'Dans les forêts denses du nord-est du pays. La Réserve de faune à okapis protège environ un cinquième de la forêt de l’Ituri et figure au patrimoine mondial de l’UNESCO.'},
    {heading:'Combien en reste-t-il ?',text:'L’UNESCO indique environ 30 000 okapis à l’état sauvage, dont 5 000 dans la réserve. Il s’agit d’estimations : l’animal est discret et vit dans une forêt difficile à parcourir.'},
    {heading:'Il n’est pas seul',text:'La réserve compte 101 espèces de mammifères et 376 espèces d’oiseaux répertoriées.'},
   ],
   next:{label:'Explorer les parcs et réserves',href:'/destinations?famille=parcs-reserves'},
  },
  en:{
   title:'Is the okapi a zebra?',alt:'An okapi with striped legs in a zoo',
   answer:'No. Despite its striped legs, the okapi is a forest giraffe, and it is found only in the DRC.',
   sections:[
    {heading:'Where does it live?',text:'In the dense forests of the north-east. The Okapi Wildlife Reserve protects about one fifth of the Ituri forest and is a UNESCO World Heritage Site.'},
    {heading:'How many are left?',text:'UNESCO gives about 30,000 okapis in the wild, 5,000 of them in the reserve. These are estimates: the animal is shy and lives in forest that is hard to travel through.'},
    {heading:'It is not alone',text:'The reserve has 101 recorded mammal species and 376 recorded bird species.'},
   ],
   next:{label:'Explore parks and reserves',href:'/destinations?famille=parcs-reserves'},
  },
  sources:[{title:'UNESCO, Réserve de faune à okapis',url:'https://whc.unesco.org/fr/list/718/'}],
 },
 {
  slug:'fleuve-congo-profondeur',image:'/images/questions/fleuve.webp',credit:'Le fleuve Congo à Kinshasa · MONUSCO / Abel Kavanagh · 2014 · CC BY-SA 2.0',checked:'2026-12-25',
  fr:{
   title:'Quelle est la profondeur du fleuve Congo ?',alt:'Vue aérienne du fleuve Congo et de ses îles au crépuscule, à Kinshasa',
   answer:'Au moins 220 mètres à son point le plus profond. C’est le fleuve le plus profond du monde, selon Guinness World Records.',
   sections:[
    {heading:'Comment le sait-on ?',text:'En juillet 2008, des scientifiques de l’USGS et du Muséum américain d’histoire naturelle ont sondé le cours inférieur du fleuve avec des échosondeurs et des GPS.'},
    {heading:'220 mètres, c’est comment ?',text:'C’est la hauteur d’un immeuble de plus de 60 étages. Cette profondeur a été mesurée dans le cours inférieur : le fleuve n’est pas aussi profond partout.'},
    {heading:'Un géant',text:'La MONUSCO donne au fleuve 4 700 km de longueur et un débit de 41 000 m³ par seconde.'},
   ],
   next:{label:'Explorer les eaux et paysages',href:'/destinations?famille=eaux-paysages'},
  },
  en:{
   title:'How deep is the Congo River?',alt:'Aerial view of the Congo River and its islands at dusk, in Kinshasa',
   answer:'At least 220 metres at its deepest point. It is the deepest river in the world, according to Guinness World Records.',
   sections:[
    {heading:'How do we know?',text:'In July 2008, scientists from the USGS and the American Museum of Natural History surveyed the lower river with echo sounders and GPS.'},
    {heading:'What does 220 metres look like?',text:'It is the height of a building with more than 60 floors. The depth was measured in the lower river: the Congo is not this deep everywhere.'},
    {heading:'A giant',text:'MONUSCO gives the river a length of 4,700 km and a flow of 41,000 m³ per second.'},
   ],
   next:{label:'Explore rivers and landscapes',href:'/destinations?famille=eaux-paysages'},
  },
  sources:[
   {title:'Guinness World Records, Deepest river',url:'https://www.guinnessworldrecords.com/world-records/113299-deepest-river'},
   {title:'MONUSCO, légende de la photographie (Wikimedia Commons)',url:'https://commons.wikimedia.org/wiki/File:26_novembre_2014._Kinshasa,_RD_Congo._Le_fleuve_Congo_(4_700_km_de_longueur_et_un_d%C3%A9bit_de_41_000_m%C2%B3-s)._(16964181555).jpg'},
  ],
 },
 {
  slug:'ou-vivent-les-bonobos',image:'/images/anapi/salonga-bonobos.jpeg',credit:'Bonobos · Document touristique ANAPI',checked:'2026-12-25',
  fr:{
   title:'Où vivent les bonobos ?',alt:'Deux bonobos assis dans l’herbe',
   answer:'À l’état sauvage, uniquement en RDC. Le parc national de la Salonga est l’un de leurs grands refuges.',
   sections:[
    {heading:'Un parc plus grand que la Belgique',text:'La Salonga couvre environ 36 000 km². C’est la plus grande aire protégée de forêt dense humide d’Afrique, selon l’UNESCO. Le parc est très isolé et accessible seulement par voie d’eau.'},
    {heading:'Une espèce menacée',text:'Le bonobo est classé « en danger ». En 2016, l’Union internationale pour la conservation de la nature estimait sa population à au moins 15 000 à 20 000 individus.'},
    {heading:'Une bonne nouvelle',text:'En juillet 2021, la Salonga a été retirée de la Liste du patrimoine mondial en péril.'},
   ],
   next:{label:'Découvrir le parc de la Salonga',href:'/experiences/parc-salonga'},
  },
  en:{
   title:'Where do bonobos live?',alt:'Two bonobos sitting in the grass',
   answer:'In the wild, only in the DRC. Salonga National Park is one of their main refuges.',
   sections:[
    {heading:'A park larger than Belgium',text:'Salonga covers about 36,000 km². It is Africa’s largest protected area of dense rainforest, according to UNESCO. The park is very isolated and can only be reached by water.'},
    {heading:'A threatened species',text:'The bonobo is listed as Endangered. In 2016 the International Union for Conservation of Nature estimated its population at a minimum of 15,000 to 20,000.'},
    {heading:'Good news',text:'In July 2021, Salonga was removed from the List of World Heritage in Danger.'},
   ],
   next:{label:'Discover Salonga National Park',href:'/experiences/parc-salonga'},
  },
  sources:[
   {title:'UNESCO, Parc national de la Salonga',url:'https://whc.unesco.org/fr/list/280/'},
   {title:'UICN, évaluation du bonobo, 2016 (PDF)',url:'https://www.storre.stir.ac.uk/bitstream/1893/26839/1/10.2305_IUCN.UK.2016-2.RLTS.T15932A17964305.en.pdf'},
  ],
 },
 {
  slug:'visite-360-sans-casque',image:'/images/hero-enfants-vr.webp',credit:'Illustration',checked:'2026-12-25',
  fr:{
   title:'Faut-il un casque pour visiter en 360° ?',alt:'Illustration d’enfants découvrant la réalité virtuelle avec une accompagnatrice',
   answer:'Non. Un téléphone ou un ordinateur suffit pour commencer.',
   sections:[
    {heading:'Sur un écran',text:'Ouvrez une visite dans votre navigateur, puis regardez autour de vous avec le doigt, la souris ou les flèches du clavier.'},
    {heading:'Et avec un casque ?',text:'Le casque renforce l’impression d’être sur place. Commencez par une séance courte et faites une pause au moindre inconfort.'},
   ],
   next:{label:'Essayer une visite à 360°',href:'/experiences/premiers-pas-en-360'},
  },
  en:{
   title:'Do you need a headset for a 360° tour?',alt:'Illustration of children discovering virtual reality with a guide',
   answer:'No. A phone or a computer is enough to get started.',
   sections:[
    {heading:'On a screen',text:'Open a tour in your browser, then look around with your finger, your mouse or the arrow keys.'},
    {heading:'And with a headset?',text:'A headset makes it feel more like being there. Start with a short session and take a break at the first sign of discomfort.'},
   ],
   next:{label:'Try a 360° tour',href:'/experiences/premiers-pas-en-360'},
  },
  sources:[],
 },
];
export function questionUrl(slug:string){return '/questions/'+slug}
export function findQuestion(slug:string){return questions.find(question=>question.slug===slug)}
export function questionCopy(question:Question,locale:Locale){return (locale==='en'&&question.en)||question.fr}
/** Keeps « 1 289 km » or a final question mark from being split between two lines. Display only. */
export function unbroken(text:string){
 return text.replace(/(\d) (?=\d{3}(?!\d))/g,'$1\u202f').replace(/(\d) (?=(?:km|m|kg|m³|%|dollars|millions?|milliards?)(?![\p{L}\d]))/gu,'$1\u00a0').replace(/ (?=[?!:;»])/g,'\u00a0').replace(/« /g,'«\u00a0');
}
export function questionsIn(items:Question[],locale:Locale){return locale==='en'?items.filter(question=>question.en):items}
export function otherQuestions(items:Question[],slug:string){
 const index=items.findIndex(question=>question.slug===slug);
 return [...items.slice(index+1),...items.slice(0,Math.max(index,0))].slice(0,3);
}
/** An empty or unavailable place is filled with the first question not already shown. */
export function homeQuestions(items:Question[],choices:string[]){
 const chosen=Array.from({length:homeQuestionCount},(_,i)=>items.find(question=>question.slug===choices[i]));
 const rest=items.filter(question=>!chosen.includes(question));
 return chosen.map(question=>question??rest.shift()).filter(question=>question!==undefined);
}
