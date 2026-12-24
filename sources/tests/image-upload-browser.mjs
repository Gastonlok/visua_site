import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {chromium} from '@playwright/test';
const source=readFileSync(new URL('../lib/prepare-image-upload.ts',import.meta.url),'utf8');
const script=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace(/^export /gm,'');
const browser=await chromium.launch({channel:'msedge'});
try{
 const page=await browser.newPage();await page.addScriptTag({content:script});
 const result=await page.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=3000;canvas.height=2000;
  const context=canvas.getContext('2d'),pixels=context.createImageData(canvas.width,canvas.height);
  let value=123456789;
  for(let i=0;i<pixels.data.length;i+=4){for(let c=0;c<3;c++){value^=value<<13;value^=value>>>17;value^=value<<5;pixels.data[i+c]=value&255;}pixels.data[i+3]=255;}
  context.putImageData(pixels,0,0);
  const original=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  const file=new File([original],'large.png',{type:'image/png'});
  const prepared=await prepareImageUpload(file),decoded=await createImageBitmap(prepared);
  const result={original:file.size,prepared:prepared.size,type:prepared.type,width:decoded.width,height:decoded.height};decoded.close();return result;
 });
 assert.ok(result.original>4_000_000);assert.ok(result.prepared<=3_500_000);assert.equal(result.type,'image/webp');assert.ok(result.width<=2400&&result.height<=1600);
 console.log('PASS: real Edge upload optimization',JSON.stringify(result));
}finally{await browser.close();}
