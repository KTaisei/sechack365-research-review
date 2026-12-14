import {readdir,lstat,mkdir,rm,writeFile} from 'node:fs/promises';
import {resolve,relative,sep,join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {prepareMaterials} from './prepare-materials.mjs';
import {loadReviewerConfig,writeConfig} from './reviewer-config.mjs';
async function folderList(root,prefix=''){let result=[];for(const entry of await readdir(join(root,prefix),{withFileTypes:true})){if(entry.isDirectory()&&!entry.name.startsWith('.')){const path=prefix?prefix+'/'+entry.name:entry.name;result.push(path,...await folderList(root,path));}}return result;}
async function main(){
 const {config,local,publicPath,privatePath}=await loadReviewerConfig();const [command,...args]=process.argv.slice(2);const root=resolve('materials');await mkdir(root,{recursive:true});
 if(command==='add'){
  const [label,...paths]=args;if(!label?.trim())throw Error('名前を指定してください。npm run reviewer -- add "教授名"');
  const existing=local.reviewers.find(r=>r.label===label);if(existing)throw Error('同じ名前のURLは登録済みです。npm run reviewer -- list で確認してください。');
  // If no path is supplied, create an anonymous folder; never use a person's name as a path.
  const token=randomBytes(16).toString('hex'),created=paths.length===0;const input=created?['review-'+token.slice(0,12)]:paths;const folders=[];
  if(created){await mkdir(join(root,input[0]));await writeFile(join(root,input[0],'.gitkeep'),'');}
  for(const path of input){const absolute=resolve(root,path),rel=relative(root,absolute);let info;try{info=await lstat(absolute);}catch(error){if(error.code==='ENOENT')throw Error(`フォルダ「${path}」がありません。「資料フォルダ名」は入力例です。実在するフォルダ名を指定するか、フォルダ名を省略して専用フォルダを自動作成してください。\n利用可能なフォルダ: ${(await folderList(root)).join(', ')||'まだありません'}`);throw error;}
   if(!rel||rel.startsWith('..'+sep)||rel==='..'||!info.isDirectory())throw Error('materials内の通常のフォルダを指定してください。');
   const normalized=rel.split(sep).join('/');if(normalized.includes(label))throw Error('資料フォルダ名には教授名を使わないでください。');folders.push(normalized);
  }
  const oldConfig=structuredClone(config),oldLocal=structuredClone(local);config.reviewers.push({token,folders});local.reviewers.push({token,label});
  await writeConfig(privatePath,local,true);await writeConfig(publicPath,config);
  try{await prepareMaterials();}catch(error){await writeConfig(publicPath,oldConfig);await writeConfig(privatePath,oldLocal,true);if(created)await rm(join(root,input[0]),{recursive:true,force:true});throw error;}
  console.log(`${label}（ローカル対応表のみ）\nhttp://127.0.0.1:4173/?review=${token}\n画像を置く場所: materials/${folders[0]}${created?'（作成しました）':''}`);
 }else if(command==='list'){
  const base=new URL(args[0]||'http://127.0.0.1:4173/');for(const r of config.reviewers){const url=new URL(base);url.searchParams.set('review',r.token);url.hash='';console.log(`${local.reviewers.find(x=>x.token===r.token)?.label||'名前未登録（この端末に対応表がありません）'}\n${url.href}\n資料: ${r.folders.join(', ')}\n`);}
 }else if(command==='folders'){console.log((await folderList(root)).join('\n')||'資料フォルダはまだありません。addで名前だけを指定すると作成できます。');
 }else{console.log('追加（匿名フォルダを作成）: npm run reviewer -- add "教授名"\n既存フォルダを指定: npm run reviewer -- add "教授名" "フォルダ名"\nURL対応表: npm run reviewer -- list [公開サイトURL]\nフォルダ一覧: npm run reviewer -- folders');}
}
try{await main();}catch(error){console.error('登録できませんでした：'+error.message);process.exitCode=1;}
