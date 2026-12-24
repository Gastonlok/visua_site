import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {publicationIssue} from '../lib/validation.ts';
import Viewer from '../app/viewer.tsx';
import {seed} from '../lib/seed.ts';
for(const format of ['text','panorama','video','video360']){
 const item={...seed[2],status:'published',isDemo:true,format,image:'',imageCredit:'',imageSource:''};
 assert.equal(publicationIssue(item),'');
 assert.equal(publicationIssue({...item,image:'/images/example.jpg'}),'');
 if(format!=='text')assert.ok(!renderToStaticMarkup(createElement(Viewer,{experience:item})).includes('src=""'));
}
console.log('PASS: publication accepts optional presentation images and credits in every format.');
