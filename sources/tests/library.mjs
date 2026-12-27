import assert from 'node:assert/strict';
import {test} from 'node:test';
import {db} from './runtime.mjs';
import {migrate} from '../scripts/migration-runner.ts';
import {provisionUser,createSession,cookieHeader} from '../lib/auth.ts';
import {saveContent,seedContent,listContent} from '../db/repository.ts';
import {seed} from '../lib/seed.ts';
import {GET as library,POST as saveDocument,DELETE as deleteDocument} from '../app/api/admin/library/route.ts';
import {GET as readTerms,POST as saveTerm,PUT as orderTerms,DELETE as deleteTerm} from '../app/api/admin/library/terms/route.ts';
import {GET as mediaFile} from '../app/media-files/[id]/route.ts';
import {GET as mediaImage} from '../app/media-images/[id]/route.ts';
import {GET as download} from '../app/mediatheque/telecharger/[slug]/route.ts';
import {POST as countView} from '../app/api/mediatheque/vues/route.ts';
import {DELETE as deleteMedia} from '../app/api/admin/media-assets/[id]/route.ts';
import {previewDocument,publicDocuments} from '../db/library.ts';
import {activePdf,demandSafeFile,validSignature} from '../lib/media-check.ts';
import {mediaLimits} from '../lib/media-limits.ts';
import {mediaType,mimeFromName} from '../lib/media-assets.ts';
import {deflateSync} from 'node:zlib';
import {publicTerms} from '../db/library-terms.ts';
import {builtInTerms,childTerms,termPath} from '../lib/library-terms.ts';
import {contentCategories} from '../lib/content-categories.ts';
import {filledTerms,filterLibrary,libraryEntries,libraryParams,recentEntries,featuredEntries,resourcesFor,rubriqueOf,similarEntries,termImage,shelves,subjectsOf,visibleTerms} from '../lib/library.ts';
import {t} from '../lib/i18n/text.ts';
import sitemap from '../app/sitemap.ts';

const origin=process.env.SITE_URL,password='Library-test-password-2026!',file='11111111-1111-4111-8111-111111111111',video='22222222-2222-4222-8222-222222222222';
await migrate();await seedContent(seed);
const cookie={};
for(const role of ['admin','content_manager','editor','support'])cookie[role]=cookieHeader(await createSession(await provisionUser(role+'@test.example',role,role,password)));
const request=(method,body,role='admin')=>new Request(origin+'/api/admin/library',{method,headers:{Origin:origin,'Content-Type':'application/json',...(role?{Cookie:cookie[role]}:{})},...(body?{body:JSON.stringify(body)}:{})});
async function call(handler,method,body,role,status=200){const response=await handler(request(method,body,role)),value=await response.json();assert.equal(response.status,status,JSON.stringify(value));return value}
const term=(fields={})=>({id:'',version:0,kind:'rubrique',parentId:null,label:'Orientation',labelEn:'',description:'',image:'',hidden:false,...fields});
const paper=(fields={})=>({id:'',version:0,type:'guide',language:'fr',title:'Guide de l’élève',summary:'Un guide pour choisir son métier.',body:'',author:'VISUA',year:2026,image:'',fileId:file,photos:[],rubrique:'mines',subjects:['eau'],keywords:[],fiches:[],credit:'',featured:false,rightsConfirmed:true,state:'published',...fields});
for(const [id,kind,mime] of [[file,'document','application/pdf'],[video,'video','video/mp4']]){
 await db.query("INSERT INTO media_assets (id,name,kind,mime_type,byte_size,category,chunk_size,chunk_count,status) VALUES ($1,'Été.pdf',$2,$3,5,'mediatheque',5,1,'ready')",[id,kind,mime]);
 await db.query('INSERT INTO media_asset_chunks (media_id,position,data,byte_size) VALUES ($1,0,$2,5)',[id,Buffer.from('%PDF-')]);
}

await test('built-in terms are unique, translated and cover every category and entry',()=>{
 assert.equal(new Set(builtInTerms.map(item=>item.id)).size,builtInTerms.length);
 for(const item of builtInTerms){const path=termPath(builtInTerms,item.id);assert.ok(path.length<=3&&path[0].parentId===null,item.id)}
 for(const category of contentCategories.filter(item=>item.id!=='mediatheque'))assert.ok(builtInTerms.some(item=>item.kind==='rubrique'&&item.id===category.id),category.id);
 for(const e of seed){assert.ok(builtInTerms.some(item=>item.id===rubriqueOf(e)),e.id);for(const id of subjectsOf(e))assert.ok(builtInTerms.some(item=>item.kind==='sujet'&&item.id===id),id)}
 for(const label of ['Catégorie','Sujets','Télécharger','Voir toute la médiathèque','Eau','Gros œuvre'])assert.notEqual(t(label,'en'),label);
});
await test('only the roles that publish can manage the library; an editor can read the sections',async()=>{
 for(const role of ['editor','support',null])for(const [handler,method] of [[library,'GET'],[saveDocument,'POST'],[deleteDocument,'DELETE'],[saveTerm,'POST'],[orderTerms,'PUT'],[deleteTerm,'DELETE']])
  assert.equal((await handler(request(method,method==='GET'?undefined:{},role))).status,role?403:401,method+' '+role);
 assert.equal((await call(readTerms,'GET',undefined,'editor')).terms.length,builtInTerms.length);
 assert.equal((await readTerms(request('GET',undefined,'support'))).status,403);
 await call(library,'GET',undefined,'content_manager');
 assert.equal((await saveTerm(new Request(origin,{method:'POST',headers:{Origin:'https://ailleurs.test','Content-Type':'application/json',Cookie:cookie.admin},body:'{}'}))).status,403);
});
await test('sections are created, renamed, moved, ordered and hidden within three levels',async()=>{
 let {terms}=await call(saveTerm,'POST',term());const top=terms.find(item=>item.label==='Orientation');assert.equal(top.slug,'orientation');
 await call(saveTerm,'POST',term({label:'ORIENTATION'}),'admin',409);
 terms=(await call(saveTerm,'POST',term({label:'Lycée',parentId:top.id}))).terms;const middle=terms.find(item=>item.label==='Lycée');
 terms=(await call(saveTerm,'POST',term({label:'Terminale',parentId:middle.id}))).terms;const low=terms.find(item=>item.label==='Terminale');
 await call(saveTerm,'POST',term({label:'Trop bas',parentId:low.id}),'admin',400);
 await call(saveTerm,'POST',{...top,parentId:low.id},'admin',400);await call(saveTerm,'POST',{...top,parentId:'metiers'},'admin',400);
 await call(saveTerm,'POST',term({label:'Perdue',parentId:'inconnue'}),'admin',400);await call(saveTerm,'POST',term({parentId:'eau',label:'Dans un sujet'}),'admin',400);
 // A built-in section keeps its address when renamed.
 const mines=builtInTerms.find(item=>item.id==='mines');terms=(await call(saveTerm,'POST',{...mines,label:'Mines et carrières'})).terms;
 const renamed=terms.find(item=>item.id==='mines');assert.deepEqual([renamed.label,renamed.slug,renamed.version,renamed.position],['Mines et carrières','mines',1,mines.position]);
 await call(saveTerm,'POST',{...mines,label:'Autre nom'},'admin',409);
 const ids=childTerms(terms,'rubrique',null).map(item=>item.id),order=[ids.at(-1),...ids.slice(0,-1)];
 terms=(await call(orderTerms,'PUT',{ids:order})).terms;assert.deepEqual(childTerms(terms,'rubrique',null).map(item=>item.id),order);
 await call(orderTerms,'PUT',{ids:order.slice(1)},'admin',409);
 const current=terms.find(item=>item.id===top.id);terms=(await call(saveTerm,'POST',{...current,hidden:true})).terms;
 assert.ok(!visibleTerms(terms).some(item=>[top.id,middle.id,low.id].includes(item.id)));
 await call(deleteTerm,'DELETE',{id:'mines',version:1},'admin',409);await call(deleteTerm,'DELETE',{id:middle.id,version:middle.version},'admin',409);
 await call(deleteTerm,'DELETE',{id:low.id,version:low.version});
});
await test('a document is checked, published, served, downloaded and withdrawn',async()=>{
 const refused=async(fields,text)=>assert.match((await call(saveDocument,'POST',paper(fields),'admin',400)).error,text);
 await refused({fileId:''},/fichier/);await refused({summary:'court'},/résumé/);await refused({rightsConfirmed:false},/droits/);await refused({rubrique:'inconnue'},/catégorie/);await refused({rubrique:'eau'},/catégorie/);
 await refused({subjects:['mines']},/sujets/);await refused({fileId:video},/Guide/);await refused({type:'video',body:'Texte'},/PDF/);await refused({type:'galerie'},/photos/);await refused({fiches:['inconnue']},/n’existe plus/);await refused({photos:[{url:'https://ailleurs.test/a.png',caption:''}]},/galerie/);await refused({type:'video',fileId:video},/transcription/);await refused({image:'https://ailleurs.test/a.png'},/couverture/);await refused({year:12},/année/);
 const params={params:Promise.resolve({id:file})},get=query=>mediaFile(new Request(origin+'/media-files/'+file+query),params);
 const {item:draft}=await call(saveDocument,'POST',paper({state:'draft'}));assert.equal(draft.slug,'guide-de-l-eleve');assert.equal((await get('')).status,404);assert.equal((await publicDocuments()).documents.length,0);
 const {item}=await call(saveDocument,'POST',paper({id:draft.id,version:draft.version}),'content_manager');
 assert.equal((await publicDocuments()).documents[0].file.byteSize,5);
 assert.match((await get('')).headers.get('content-disposition'),/^inline;/);assert.equal((await get('?lecture=1')).headers.get('content-disposition'),null);const download=await get('?telecharger=1');assert.equal(download.status,200);assert.match(download.headers.get('content-disposition'),/^attachment; .*%C3%89t%C3%A9\.pdf/);
 await call(saveDocument,'POST',paper({id:draft.id,version:draft.version}),'admin',409);
 await call(deleteDocument,'DELETE',{id:item.id,version:item.version},'admin',409);
 assert.equal((await deleteMedia(new Request(origin,{method:'DELETE',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie.admin},body:'{}'}),params)).status,409);
 process.env.SITE_PUBLIC='true';const urls=(await sitemap()).map(entry=>entry.url);
 for(const path of ['/mediatheque/ressources/'+item.slug,'/mediatheque/categories/mines','/mediatheque/sujets/eau'])assert.ok(urls.includes(origin+path),path);
 assert.ok(!urls.includes(origin+'/mediatheque/categories/agriculture'));
 const {item:second}=await call(saveDocument,'POST',paper());assert.match(second.slug,/^guide-de-l-eleve-[0-9a-f]{8}$/);
 const {item:withdrawn}=await call(saveDocument,'POST',paper({id:second.id,version:second.version,state:'draft'}));await call(deleteDocument,'DELETE',{id:withdrawn.id,version:withdrawn.version});
});
await test('filters combine sections, topics, types and older addresses',async()=>{
 const terms=visibleTerms(await publicTerms()),entries=libraryEntries(await listContent(),(await publicDocuments()).documents,terms),count=params=>filterLibrary(entries,terms,params).total;
 assert.equal(entries.length,169);assert.equal(count({}),169);
 assert.equal(count({rubrique:'mines'}),29);assert.equal(count({rubrique:'mines',type:'guide'}),1);assert.equal(count({rubrique:'mines',sujet:'eau'}),1);
 assert.equal(count({rubrique:'metiers'}),146);assert.equal(count({rubrique:'inexistante'}),0);assert.equal(count({format:'pdf',langue:'fr'}),count({format:'pdf'}));
 assert.equal(count(libraryParams({theme:'destinations'})),22);const search=q=>filterLibrary(entries,terms,{q}).items.map(entry=>entry.title);
 // Without accents « élève » is also found in « élevé »: the title that answers comes first.
 assert.equal(search('  ÉLÈVE ')[0],'Guide de l’élève');assert.ok(count({q:'eleve'})>1);assert.equal(search('eleve guide')[0],'Guide de l’élève');assert.equal(count({q:'eleve introuvable'}),0);assert.equal(count({selection:'doc--guide-de-l-eleve,dans-les-pas-du-geologue'}),2);
 assert.ok(count({q:'patrimoine'})>=count({sujet:'culture-patrimoine'}));
 assert.ok(filledTerms(terms,entries,'rubrique').every(item=>item.term.id!=='btp'));
 assert.deepEqual(new Set(shelves(terms,entries).map(item=>item.term.id)),new Set(['mines','agriculture','tourisme','environnement','territoires','visites-360']));
});
await test('an entry follows its category until someone files it elsewhere, and a used topic cannot be deleted',async()=>{
 const {terms}=await call(saveTerm,'POST',term({kind:'sujet',label:'Kinshasa'})),topic=terms.find(item=>item.label==='Kinshasa');
 const user=(await db.query("SELECT * FROM users WHERE role='admin'")).rows[0],fiche=(await listContent()).find(item=>item.category==='extraction');
 assert.deepEqual([rubriqueOf(fiche),subjectsOf(fiche)],['extraction',['machines-equipements']]);
 await assert.rejects(saveContent({...fiche,rubrique:'inconnue'},user),/catégorie/);await assert.rejects(saveContent({...fiche,subjects:['inconnu']},user),/sujets/);
 const saved=await saveContent({...fiche,rubrique:'territoires',subjects:[topic.id]},user);assert.deepEqual([rubriqueOf(saved),subjectsOf(saved),saved.category],['territoires',[topic.id],'extraction']);
 await call(deleteTerm,'DELETE',{id:topic.id,version:topic.version},'admin',409);
 const emptied=await saveContent({...saved,rubrique:undefined,subjects:[]},user);assert.deepEqual([rubriqueOf(emptied),subjectsOf(emptied)],['extraction',[]]);
 await call(deleteTerm,'DELETE',{id:topic.id,version:topic.version});
});
await test('a gallery stays hidden until it is published; views and downloads are counted without duplicates in the totals',async()=>{
 const photo=async id=>{await db.query("INSERT INTO uploaded_images (id,mime_type,data,byte_size) VALUES ($1,'image/webp',$2,4)",[id,Buffer.from('RIFF')]);return '/media-images/'+id};
 const one=await photo('33333333-3333-4333-8333-333333333333'),two=await photo('44444444-4444-4444-8444-444444444444'),id=one.split('/').pop();
 const show=(role,query='')=>mediaImage(new Request(origin+one+query,{headers:role?{Cookie:cookie[role]}:{}}),{params:Promise.resolve({id})});
 const geologist=(await listContent()).find(item=>item.id==='geologue');
 const gallery=(fields={})=>paper({type:'galerie',title:'Le terrain en images',fileId:'',photos:[{url:two,caption:'Deux'},{url:one,caption:''}],rubrique:'extraction',subjects:[],keywords:['Kolwezi','kolwezi','cuivre'],fiches:[geologist.id],featured:true,...fields});
 const {item:draft}=await call(saveDocument,'POST',gallery({state:'draft'}));
 assert.deepEqual(draft.photos.map(item=>item.caption),['Deux','']);assert.deepEqual(draft.keywords,['kolwezi','cuivre']);
 assert.equal((await show()).status,404);assert.equal((await show('support')).status,404);assert.equal((await show('editor')).status,200);
 const user=(await db.query("SELECT * FROM users WHERE role='editor'")).rows[0];await assert.rejects(previewDocument(draft.id,user));
 const call2=(query='',agent='Mozilla/5.0')=>download(new Request(origin+'/x'+query,{headers:{'User-Agent':agent}}),{params:Promise.resolve({slug:draft.slug})});
 assert.equal((await call2('?photo='+id)).status,404);
 const {item}=await call(saveDocument,'POST',gallery({id:draft.id,version:draft.version}));
 const shown=await show();assert.equal(shown.status,200);assert.match(shown.headers.get('cache-control'),/^public/);assert.match((await show(null,'?telecharger=1')).headers.get('content-disposition'),/^attachment/);
 const given=await call2('?photo='+id);assert.equal(given.status,302);assert.equal(given.headers.get('location'),one+'?telecharger=1');
 await call2('?photo='+id,'Googlebot/2.1');assert.equal((await call2()).status,404);assert.equal((await call2('?photo=55555555-5555-4555-8555-555555555555')).status,404);
 const view=(slug,agent='Mozilla/5.0',from=origin)=>countView(new Request(origin,{method:'POST',headers:{Origin:from,'Content-Type':'application/json','User-Agent':agent},body:JSON.stringify({slug})}));
 assert.equal((await view(item.slug)).status,204);await view(item.slug);await view(item.slug,'Googlebot/2.1');assert.equal((await view('inconnue')).status,204);assert.equal((await view(item.slug,'Mozilla/5.0','https://ailleurs.test')).status,403);assert.equal((await view('<script>')).status,400);
 await db.query("INSERT INTO library_stats (item_id,day,views) VALUES ($1,current_date-90,10)",[item.id]);
 const {stats,fiches}=await call(library,'GET');assert.deepEqual(stats[item.id],{views:12,downloads:1,recentViews:2,recentDownloads:1});assert.ok(fiches.some(entry=>entry.id===geologist.id));
 const columns=(await db.query("SELECT column_name FROM information_schema.columns WHERE table_name='library_stats' ORDER BY 1")).rows.map(row=>row.column_name);assert.deepEqual(columns,['day','downloads','item_id','views']);

 const terms=await publicTerms(),all=await listContent(),entries=libraryEntries(all,(await publicDocuments()).documents,terms),entry=entries.find(value=>value.document?.id===item.id);
 assert.equal(entry.image,two);assert.deepEqual(entry.formats,['photo']);assert.equal(recentEntries(entries)[0],entry);assert.deepEqual(featuredEntries(entries),[entry]);
 for(const q of ['kolwezi','geologue images'])assert.ok(filterLibrary(entries,terms,{q}).items.includes(entry),q);
 assert.equal(resourcesFor(entries,geologist)[0],entry);assert.equal(similarEntries(entries,entry)[0].fiche?.id,geologist.id);assert.ok(!similarEntries(entries,entry).includes(entry));
 assert.ok(termImage(terms.find(value=>value.id==='agriculture'),entries));

 const {item:archived}=await call(saveDocument,'POST',gallery({id:item.id,version:item.version,state:'archived'}));assert.ok(archived.archivedAt&&!archived.publishedAt);assert.equal((await show()).status,404);
 const {item:back}=await call(saveDocument,'POST',gallery({id:item.id,version:archived.version,state:'draft',photos:[]}));assert.equal(back.archivedAt,null);
 await call(deleteDocument,'DELETE',{id:back.id,version:back.version});assert.equal((await db.query('SELECT count(*)::int AS n FROM library_stats WHERE item_id=$1',[back.id])).rows[0].n,0);
});
await test('imported files are checked: name, type, content, size and programs inside a PDF',async()=>{
 assert.equal(mimeFromName('Son.M4A'),'audio/mp4');assert.equal(mediaType('application/pdf','facture.pdf.exe'),undefined);assert.equal(mediaType('video/mp4','page.html'),undefined);assert.equal(mediaType('image/svg+xml','logo.svg'),undefined);assert.equal(mediaType('audio/mpeg','a.mp3').kind,'audio');
 for(const [type,bytes] of [['audio/mpeg','ID3'],['audio/ogg','OggS'],['audio/wav','RIFF0000WAVE'],['image/webp','RIFF0000WEBP'],['audio/mp4','0000ftypM4A ']]){assert.ok(validSignature(type,Buffer.from(bytes)),type);assert.ok(!validSignature(type,Buffer.from('<html><script>')),type)}
 const pdf=body=>Buffer.from('%PDF-1.7\n'+body+'\n%%EOF','latin1'),packed=text=>{const data=deflateSync(Buffer.from(text));return Buffer.concat([Buffer.from('%PDF-1.7\n1 0 obj<</Type/ObjStm/Filter/FlateDecode/Length '+data.length+'>>stream\n'),data,Buffer.from('\nendstream endobj\n%%EOF')])};
 assert.equal(activePdf(pdf('1 0 obj<</Type/Catalog/OpenAction[3 0 R/Fit]>>endobj')),false);assert.equal(activePdf(pdf('1 0 obj<<>>stream\n/JS (dessin)\nendstream')),false);
 for(const body of ['<</S/JavaScript/JS(app.alert(1))>>','<</S/#4aavaScript>>','<</S/Launch/F(cmd.exe)>>'])assert.equal(activePdf(pdf(body)),true,body);
 assert.equal(activePdf(packed('5 0 <</Type/Page>>')),false);assert.equal(activePdf(packed('5 0 <</S/JavaScript/JS 6 0 R>>')),true);assert.equal(activePdf(pdf('<</Type/ObjStm>>stream\nillisible\nendstream')),true);
 const png=(width,height)=>{const data=Buffer.alloc(24);Buffer.from([0x89,0x50,0x4e,0x47,13,10,26,10]).copy(data);data.writeUInt32BE(width,16);data.writeUInt32BE(height,20);return data};
 await demandSafeFile('panorama',png(4096,2048));await assert.rejects(demandSafeFile('panorama',png(4096,3000)),/deux fois plus large/);await assert.rejects(demandSafeFile('panorama',png(1000,500)),/2000 pixels/);
 assert.equal(mediaLimits().audio,50_000_000);process.env.MEDIA_MAX_AUDIO_MB='12';assert.equal(mediaLimits().audio,12_000_000);process.env.MEDIA_MAX_AUDIO_MB='-3';assert.equal(mediaLimits().audio,50_000_000);delete process.env.MEDIA_MAX_AUDIO_MB;
});
await test('the site keeps its built-in sections when the tables are missing',async()=>{
 await db.query('ALTER TABLE library_terms RENAME TO hidden_terms');await db.query('ALTER TABLE library_items RENAME TO hidden_items');
 const errors=console.error;console.error=()=>{};
 try{assert.equal((await publicTerms()).length,builtInTerms.length);assert.equal((await publicDocuments()).unavailable,true)}finally{console.error=errors}
});
