import {cp,rm,mkdir} from 'node:fs/promises';
await import('./prepare-materials.mjs').then(m=>m.prepareMaterials());
await import('./check.mjs');
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
await cp('site','dist',{recursive:true});
console.log('Built dist/ — static files, relative paths, no external runtime.');
