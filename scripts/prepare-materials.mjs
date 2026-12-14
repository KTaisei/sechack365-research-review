// Author-only filesystem workflow: folders/images in materials/ become the published library.
import {readdir,readFile,writeFile,mkdir,rm,rename} from 'node:fs/promises';
import {resolve,join,extname,relative} from 'node:path';
import {readConfig} from './reviewer-config.mjs';
import {createHash} from 'node:crypto';
export async function prepareMaterials({source=resolve('materials'),output=resolve('site/review'),reviewersPath=resolve('reviewers.json')}={}){
 const hash=x=>createHash('sha256').update(x).digest('hex');
 const folders=[],files=[],images=new Map();
 const mime={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.svg':'image/svg+xml','.pdf':'application/pdf'};
 async function walk(dir,parentId=null){
  const entries=(await readdir(dir,{withFileTypes:true})).filter(e=>!e.name.startsWith('.')).sort((a,b)=>a.name.localeCompare(b.name,'ja'));
  for(const entry of entries){
   const path=join(dir,entry.name),rel=relative(source,path).split('\\').join('/');
   if(entry.isDirectory()){
    const id='folder-'+hash(rel).slice(0,20);let metadata={};
    try{metadata=JSON.parse(await readFile(join(path,'folder.json'),'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
    const record={id,parentId,title:typeof metadata.title==='string'?metadata.title:entry.name};
    for(const key of ['subject','conditions','learner'])if(typeof metadata[key]==='string')record[key]=metadata[key];
    folders.push(record);await walk(path,id);
   }else if(entry.isFile()&&mime[extname(entry.name).toLowerCase()]){
    const bytes=await readFile(path);if(bytes.length>20*1024*1024)throw Error(`Material exceeds 20MB: ${rel}`);
    const sha256=hash(bytes),extension=extname(entry.name).toLowerCase(),filename=sha256+extension;
    images.set(filename,bytes);files.push({id:'image-'+hash(rel).slice(0,20),folderId:parentId,name:entry.name,path:'review/images/'+filename,mime:mime[extension],size:bytes.length,sha256});
   }
  }
 }
 await mkdir(source,{recursive:true});await walk(source);
 const config=JSON.parse(await readFile(reviewersPath,'utf8'));
 if(config.version!==1||!Array.isArray(config.reviewers))throw Error('Invalid reviewers.json');
 const reviewerLibraries=new Map();
 for(const reviewer of config.reviewers){
  if(!/^[a-f0-9]{32}$/.test(reviewer.token)||reviewerLibraries.has(reviewer.token)||reviewer.label!==undefined||!Array.isArray(reviewer.folders)||!reviewer.folders.length)throw Error('Invalid or duplicate reviewer');
  const roots=new Set(reviewer.folders.map(path=>{
   if(typeof path!=='string'||!path||path.startsWith('/')||path.split('/').some(p=>!p||p==='.'||p==='..'))throw Error('Invalid reviewer folder');
   const id='folder-'+hash(path).slice(0,20);if(!folders.some(f=>f.id===id))throw Error('Reviewer folder does not exist: '+path);return id;
  }));
  const included=new Set(folders.filter(f=>{let current=f.id;while(current){if(roots.has(current))return true;current=folders.find(x=>x.id===current)?.parentId;}return false;}).map(f=>f.id));
  reviewerLibraries.set(reviewer.token,{version:2,title:'評価資料',folders:folders.filter(f=>included.has(f.id)).map(f=>({...f,parentId:included.has(f.parentId)?f.parentId:null})),files:files.filter(f=>included.has(f.folderId))});
 }
 const privateConfig=await readConfig(resolve('.local/reviewers.json'),{reviewers:[]});
 for(const entry of privateConfig.reviewers){
  if(typeof entry.label!=='string'||!entry.label)continue;
  const publicText=JSON.stringify({config,folders,files});
  if(publicText.includes(entry.label)||[...images.values()].some(bytes=>bytes.includes(Buffer.from(entry.label))))throw Error('公開資料にローカル対応表の氏名が含まれています。ファイル名・フォルダ名・資料の内容を確認してください。');
 }
 // Validate all inputs before replacing generated output. Unreferenced old images are removed.
 const stage=output+'-staging';await rm(stage,{recursive:true,force:true});await mkdir(join(stage,'images'),{recursive:true});
 await mkdir(join(stage,'reviewers'),{recursive:true});
 for(const [token,library] of reviewerLibraries)await writeFile(join(stage,'reviewers',token+'.json'),JSON.stringify(library,null,2)+'\n');
 for(const [name,bytes] of images)await writeFile(join(stage,'images',name),bytes);
 await writeFile(join(stage,'library.json'),JSON.stringify({version:2,folders,files},null,2)+'\n');
 await mkdir(output,{recursive:true});await rm(join(output,'reviewers'),{recursive:true,force:true});await rename(join(stage,'reviewers'),join(output,'reviewers'));await rm(join(output,'images'),{recursive:true,force:true});await rename(join(stage,'images'),join(output,'images'));await rename(join(stage,'library.json'),join(output,'library.json'));await rm(stage,{recursive:true,force:true});
 console.log(`Prepared ${folders.length} folders and ${files.length} files from materials/. No review notes are published.`);
 return {folders,files};
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname))await prepareMaterials();
