import {readFile,readdir,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
async function files(dir){return(await Promise.all((await readdir(dir,{withFileTypes:true})).map(x=>x.isDirectory()?files(`${dir}/${x.name}`):`${dir}/${x.name}`))).flat();}
const publicFiles=await files('site');
for(const file of publicFiles){
 if(!/\.(html|js|css|json|md|csv|svg)$/.test(file))continue;
 const text=await readFile(file,'utf8');
 assert.ok(!/\/Users\//.test(text),`Machine path leaked: ${file}`);
 assert.ok(!/gh[pousr]_[A-Za-z0-9]{25,}|sk-[A-Za-z0-9]{30,}/.test(text),`Potential token: ${file}`);
}
const index=await readFile('site/index.html','utf8');
for(const match of index.matchAll(/(?:href|src)="\.\/([^"#]+)"/g))await stat(`site/${match[1]}`);
for(const old of ['site/research-background.html','site/assets/app.js','site/assets/style.css'])assert.ok(!publicFiles.includes(old),`Obsolete public file: ${old}`);
const library=JSON.parse(await readFile('site/review/library.json','utf8'));
assert.equal(library.version,2);assert.ok(Array.isArray(library.folders));assert.ok(Array.isArray(library.files));
const folderIds=new Set(library.folders.map(x=>x.id));assert.equal(folderIds.size,library.folders.length);
for(const folder of library.folders){assert.equal(typeof folder.title,'string');let parent=folder.parentId;const seen=new Set([folder.id]);while(parent){assert.ok(folderIds.has(parent),'Missing parent folder');assert.ok(!seen.has(parent),'Folder cycle');seen.add(parent);parent=library.folders.find(x=>x.id===parent).parentId;}}
const fileIds=new Set();
for(const file of library.files){
 assert.ok(/^review\/images\/[A-Za-z0-9._-]+$/.test(file.path),'Unsafe image path');
 assert.ok(!fileIds.has(file.id),'Duplicate image ID');fileIds.add(file.id);
 assert.ok(!file.folderId||folderIds.has(file.folderId),'Missing image folder');
 const bytes=await readFile(`site/${file.path}`);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256,'Image hash mismatch');
}
assert.equal(library.notes,undefined);await stat('site/templates/graph-review-guide.md');
console.log(`Checked ${publicFiles.length} public files, asset links, ${folderIds.size} folders and ${fileIds.size} image hashes.`);

for(const name of await readdir('site/review/reviewers')){
 assert.ok(/^[a-f0-9]{32}\.json$/.test(name),'Invalid reviewer manifest name');
 const assignment=JSON.parse(await readFile('site/review/reviewers/'+name,'utf8'));
 assert.equal(assignment.version,2);assert.equal(assignment.notes,undefined);
 const ids=new Set(assignment.folders.map(f=>f.id));
 for(const f of assignment.folders){assert.ok(folderIds.has(f.id));assert.ok(!f.parentId||ids.has(f.parentId));}
 for(const f of assignment.files){assert.ok(fileIds.has(f.id));assert.ok(ids.has(f.folderId));assert.equal(f.path,library.files.find(x=>x.id===f.id).path);}
}

// The local name mapping must not leak into files eligible for normal Git commits.
const assignments=JSON.parse(await readFile('reviewers.json','utf8'));
for(const entry of assignments.reviewers)assert.deepEqual(Object.keys(entry).sort(),['folders','token']);
const {readConfig}=await import('./reviewer-config.mjs');
const localMapping=await readConfig('.local/reviewers.json',{reviewers:[]});
async function commitFiles(dir){
 const entries=await readdir(dir,{withFileTypes:true});let result=[];
 for(const entry of entries){if(['.local','.git','node_modules','artifacts','dist'].includes(entry.name))continue;const path=`${dir}/${entry.name}`;if(entry.isDirectory())result.push(...await commitFiles(path));else if(entry.isFile())result.push(path);}
 return result;
}
const candidates=await commitFiles('.');
for(const {label} of localMapping.reviewers){
 if(typeof label!=='string'||!label)continue;
 for(const path of candidates){assert.ok(!path.includes(label),'Private reviewer name found in a repository path');const bytes=await readFile(path);assert.ok(!bytes.includes(Buffer.from(label)),'Private reviewer name found in a repository file');}
}
console.log('Checked anonymous assignments and local-name exclusion from repository files.');
