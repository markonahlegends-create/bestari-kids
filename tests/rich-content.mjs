import fs from 'node:fs';
import ts from 'typescript';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
const require=createRequire(import.meta.url);
function load(path){const container={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{module:container,exports:container.exports,require:name=>name==='./editorial-content'?load('lib/editorial-content.ts'):require(name)});return container.exports;}
const {cleanHtml,visualHtml,RICH_PREFIX}=load('lib/rich-content.ts');
const dirty='<p onclick="alert(1)" style="position:fixed;color:#ff0000;font-size:24px">A<strong>B</strong><em>C</em></p><script>alert(1)</script><iframe src="https://example.com"></iframe><a href="javascript:alert(1)">X</a><img src="x" onerror="alert(1)">';
const clean=cleanHtml(dirty);assert.ok(!/onclick|script|iframe|position|onerror|<img/.test(clean));assert.ok(clean.includes('<strong>B</strong>'));assert.ok(clean.includes('font-size:24px'));assert.ok(clean.includes('color:#ff0000'));assert.equal(cleanHtml(clean),clean);assert.ok(visualHtml('A < B\n\nC').includes('A &lt; B'));assert.ok(visualHtml(RICH_PREFIX+'<h2>T</h2>').includes('<h2>T</h2>'));console.log('PASS safe rich format roundtrip, allowlisted styles, legacy escaping and XSS removal');
