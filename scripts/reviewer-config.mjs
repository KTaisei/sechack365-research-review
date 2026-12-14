import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {dirname} from 'node:path';
export async function readConfig(path,fallback){try{return JSON.parse(await readFile(path,'utf8'));}catch(error){if(error.code==='ENOENT')return fallback;throw error;}}
export async function writeConfig(path,data,privateFile=false){await mkdir(dirname(path),{recursive:true});const temp=path+'.tmp';await writeFile(temp,JSON.stringify(data,null,2)+'\n',privateFile?{mode:0o600}:undefined);await rename(temp,path);}
export async function loadReviewerConfig(){
 const publicPath='reviewers.json',privatePath='.local/reviewers.json';
 const config=await readConfig(publicPath,{version:1,reviewers:[]});
 const local=await readConfig(privatePath,{version:1,reviewers:[]});
 let migrated=false;
 for(const entry of config.reviewers){if(typeof entry.label==='string'){const existing=local.reviewers.find(x=>x.token===entry.token);if(!existing)local.reviewers.push({token:entry.token,label:entry.label});else existing.label=entry.label;delete entry.label;migrated=true;}}
 if(migrated){await writeConfig(privatePath,local,true);await writeConfig(publicPath,config);}
 return {config,local,publicPath,privatePath};
}
