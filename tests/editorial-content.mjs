import {strict as assert} from 'node:assert';
import fs from 'node:fs';
import ts from 'typescript';
const source=ts.transpileModule(fs.readFileSync('lib/editorial-content.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {imageMarker,editorialBlocks}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const image={path:'/editorial/meja-cerita.webp',alt:'Ilustrasi & anak',caption:'Foto: Redaksi'};
assert.deepEqual(editorialBlocks(imageMarker(image)).find(x=>x.type==='image').image,image);
assert.equal(editorialBlocks('awal'+imageMarker(image)+'akhir').filter(x=>x.type==='text').map(x=>x.text.trim()).join('|'),'awal|akhir');
for(const path of ['javascript:alert(1)','https://example.com/x.webp','/editorial/../secret.webp','/editorial/test.svg']){const token=imageMarker({...image,path});assert.equal(editorialBlocks(token).some(x=>x.type==='image'),false);assert.equal(editorialBlocks(token)[0].text,token);}
for(const token of ['[[gambar:%invalid]]','[[gambar:null]]','[[gambar:%7B%7D]]'])assert.equal(editorialBlocks(token)[0].text,token);
assert.equal(editorialBlocks(imageMarker({...image,alt:'a'.repeat(251)})).some(x=>x.type==='image'),false);
const unsafe={...image,caption:'<script>alert(1)</script>'};assert.equal(editorialBlocks(imageMarker(unsafe)).find(x=>x.type==='image').image.caption,unsafe.caption);
console.log('PASS inline image parsing, text preservation, malformed tokens and path allowlist');
