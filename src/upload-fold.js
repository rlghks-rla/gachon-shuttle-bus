// Keep the original controls and handlers intact while simplifying their presentation.
if(baselineMode){
 const hiddenInputs=document.createElement('div');hiddenInputs.hidden=true;
 for(const child of [...uploadCard.children])if(child!==demandSourceNote)hiddenInputs.append(child);
 uploadCard.prepend(hiddenInputs);
 const title=document.createElement('h2');title.textContent='현재 적용 데이터';uploadCard.prepend(title);
 comparisonToolbar.querySelector('button').textContent='적용 데이터 확인';
 comparisonSettings.querySelector('.comparison-settings-head b').textContent='현재 적용 데이터';
}else{
 const fold=document.createElement('details');fold.className='upload-fold';fold.id='uploadFold';
 const summary=document.createElement('summary');summary.innerHTML='<span>데이터 파일 입력</span><span class="upload-fold-icon" aria-hidden="true">+</span>';
 const body=document.createElement('div');body.className='upload-fold-body';
 uploadCard.querySelector('h2').remove();
 while(uploadCard.firstChild)body.append(uploadCard.firstChild);
 fold.append(summary,body);uploadCard.append(fold);
 fold.addEventListener('toggle',()=>{summary.querySelector('.upload-fold-icon').textContent=fold.open?'−':'+'});
}

// Retain values read by the engine, but remove redundant controls from the visible UI.
const legacyOperationCard=document.getElementById('capacityUp').closest('.card');
legacyOperationCard.hidden=true;
legacyOperationCard.parentElement.style.gridTemplateColumns='minmax(0,1fr)';
