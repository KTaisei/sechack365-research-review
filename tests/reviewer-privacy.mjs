import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,cp,rm,stat,readdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
const temp=await mkdtemp(join(tmpdir(),'reviewer-private-'));let checks=0;
const cli=resolve('scripts/reviewers.mjs');
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{cwd:temp,encoding:'utf8'});
try{
 await cp('.gitignore',join(temp,'.gitignore'));await writeFile(join(temp,'reviewers.json'),JSON.stringify({version:1,reviewers:[]}));
 let result=run('add','Local evaluator alpha');assert.equal(result.status,0,result.stderr);checks++;
 const assignments=JSON.parse(await readFile(join(temp,'reviewers.json'),'utf8')),local=JSON.parse(await readFile(join(temp,'.local/reviewers.json'),'utf8'));const entry=assignments.reviewers[0];
 assert.deepEqual(Object.keys(entry).sort(),['folders','token']);assert.ok(/^[a-f0-9]{32}$/.test(entry.token));assert.equal(local.reviewers[0].label,'Local evaluator alpha');assert.equal((await stat(join(temp,'.local/reviewers.json'))).mode&0o777,0o600);await stat(join(temp,'materials',entry.folders[0],'.gitkeep'));checks++;
 const published=await readFile(join(temp,'site/review/reviewers',entry.token+'.json'),'utf8');assert.ok(!published.includes(local.reviewers[0].label));assert.equal(JSON.parse(published).title,'評価資料');assert.ok(!JSON.stringify(assignments).includes(local.reviewers[0].label));checks++;
 result=run('list','https://example.com/project/');assert.equal(result.status,0);assert.ok(result.stdout.includes('Local evaluator alpha'));assert.ok(result.stdout.includes('https://example.com/project/?review='+entry.token));checks++;
 const before=await readFile(join(temp,'reviewers.json'),'utf8');result=run('add','Local evaluator beta','資料フォルダ名');assert.notEqual(result.status,0);assert.ok(result.stderr.includes('入力例'));assert.ok(!result.stderr.includes('ENOENT'));assert.equal(await readFile(join(temp,'reviewers.json'),'utf8'),before);checks++;
 // Legacy names migrate to the local map while keeping existing URLs stable.
 const legacyToken='d'.repeat(32);assignments.reviewers.push({token:legacyToken,label:'Local evaluator legacy',folders:entry.folders});await writeFile(join(temp,'reviewers.json'),JSON.stringify(assignments));result=run('list');assert.equal(result.status,0);assert.ok(result.stdout.includes('Local evaluator legacy'));const migrated=JSON.parse(await readFile(join(temp,'reviewers.json'),'utf8'));assert.equal(migrated.reviewers[1].token,legacyToken);assert.equal(migrated.reviewers[1].label,undefined);checks++;
 spawnSync('git',['init','-q'],{cwd:temp});const ignored=spawnSync('git',['check-ignore','.local/reviewers.json'],{cwd:temp,encoding:'utf8'});assert.equal(ignored.status,0);checks++;
 // Private names in generated text stop registration; no partial new assignment remains.
 await mkdir(join(temp,'materials','text-check'));await writeFile(join(temp,'materials','text-check','folder.json'),JSON.stringify({title:'Local evaluator alpha'}));result=run('add','Local evaluator gamma','text-check');assert.notEqual(result.status,0);assert.ok(result.stderr.includes('氏名'));const after=JSON.parse(await readFile(join(temp,'reviewers.json'),'utf8'));assert.equal(after.reviewers.length,2);checks++;
 console.log(`Passed ${checks} reviewer privacy checks: anonymous folders/URLs/manifests, private file permissions, local lookup, friendly errors, migration, Git exclusion and leak rejection/rollback.`);
}finally{await rm(temp,{recursive:true,force:true});}
