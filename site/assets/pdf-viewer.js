// Use the browser's PDF reader for paging, zoom, search, print and download.
export function createPDFViewer(){
 const dialog=document.createElement('dialog');dialog.id='pdf-viewer';dialog.className='image-viewer pdf-viewer';dialog.setAttribute('aria-labelledby','pdf-viewer-title');
 dialog.innerHTML=`<div class="viewer-shell pdf-viewer-shell"><header class="viewer-header"><h2 id="pdf-viewer-title"></h2><div class="viewer-actions"><a class="button" id="pdf-new-tab" target="_blank" rel="noopener">別タブで開く ↗</a><a class="button" id="pdf-download" download>PDFを保存</a><button class="button" id="pdf-native">⛶ 全画面表示</button><button class="button" id="pdf-close">閉じる ×</button></div></header><iframe id="pdf-full-frame" class="pdf-full-frame" title="PDFの全画面プレビュー"></iframe><footer class="viewer-footer">ページ移動・拡大・印刷はPDFビューアーの操作部品をご利用ください。表示できない場合は「別タブで開く」をお試しください。</footer></div>`;
 document.body.append(dialog);const get=id=>dialog.querySelector('#'+id),shell=dialog.querySelector('.viewer-shell');let opener=null;
 async function close(){if(document.fullscreenElement===shell)await document.exitFullscreen().catch(()=>{});dialog.close();get('pdf-full-frame').removeAttribute('src');document.body.classList.remove('image-viewer-open');if(opener?.isConnected)opener.focus({preventScroll:true});}
 get('pdf-close').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 get('pdf-native').hidden=!shell.requestFullscreen;get('pdf-native').onclick=async()=>{try{if(document.fullscreenElement===shell)await document.exitFullscreen();else await shell.requestFullscreen();}catch{get('pdf-native').textContent='全画面表示に切り替えられません';}};
 document.addEventListener('fullscreenchange',()=>{get('pdf-native').textContent=document.fullscreenElement===shell?'⛶ 全画面表示を解除':'⛶ 全画面表示';});
 return function open(file,url){opener=document.activeElement;get('pdf-viewer-title').textContent=file.name;get('pdf-full-frame').title=file.name+'のPDFビューアー';get('pdf-new-tab').href=url;get('pdf-download').href=url;get('pdf-download').download=file.name;document.body.classList.add('image-viewer-open');dialog.showModal();get('pdf-full-frame').src=url+'#toolbar=1&view=FitH';get('pdf-close').focus();};
}
