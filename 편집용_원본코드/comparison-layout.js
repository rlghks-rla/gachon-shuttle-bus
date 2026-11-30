// Move controls without cloning them, so file selections and event handlers survive.
const comparisonSettings=document.createElement('div');comparisonSettings.className='comparison-settings';comparisonSettings.hidden=true;comparisonSettings.setAttribute('role','dialog');comparisonSettings.setAttribute('aria-label','데이터·운영 설정');
comparisonSettings.innerHTML='<div class="comparison-settings-head"><b>데이터·운영 설정</b><button type="button" class="secondary">설정 닫기</button></div><div class="comparison-settings-body"></div>';
document.body.append(comparisonSettings);
const comparisonToolbar=document.createElement('div');comparisonToolbar.className='comparison-toolbar';comparisonToolbar.hidden=true;comparisonToolbar.innerHTML='<button type="button" class="secondary">데이터·운영 설정 열기</button>';content.prepend(comparisonToolbar);
const movableSettings=[...(baselineMode?[]:[operatingCard]),uploadCard];const settingHomes=movableSettings.map(card=>{const home=document.createComment('settings home');card.before(home);return home});
function closeComparisonSettings(){comparisonSettings.hidden=true;comparisonToolbar.querySelector('button').focus()}
comparisonToolbar.querySelector('button').onclick=()=>{comparisonSettings.hidden=false;comparisonSettings.querySelector('button').focus()};comparisonSettings.querySelector('button').onclick=closeComparisonSettings;
comparisonSettings.addEventListener('keydown',e=>{if(e.key==='Escape')closeComparisonSettings();if(e.key==='Tab'){const focusable=[...comparisonSettings.querySelectorAll('button,input,select,summary')].filter(el=>!el.disabled&&el.getClientRects().length);const first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}}});
scenario.setComparisonLayout=function(on){comparisonSettings.hidden=true;document.body.classList.toggle('compare-mode',on);comparisonToolbar.hidden=!on;if(on)movableSettings.forEach(card=>comparisonSettings.querySelector('.comparison-settings-body').append(card));else movableSettings.forEach((card,i)=>settingHomes[i].after(card));requestAnimationFrame(()=>scenario.resize())};
scenario.setComparisonLayout(parent.document.querySelector('[data-view="both"]')?.classList.contains('active')||false);
// A previously hidden Leaflet map must refit after its column becomes visible.
scenario.resize=function(){map.invalidateSize?.();map.fitBounds(roadLayer.getBounds().pad(.12))};
requestAnimationFrame(()=>scenario.resize());
