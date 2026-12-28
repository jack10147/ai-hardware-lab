/* Each comparison column owns an independent, optionally customized snapshot. */
const compareOpen = [false,false,false];
// A comparison is a thought experiment. Keep the strict hardware analysis
// unchanged for the builder, but do not let its validation block estimates.
function comparisonAnalysis(cfg){
 const a=analyze(cfg);
 return {...a,errors:0,theoretical:true};
}
function initCompareSlots(){
 const ids=Array.isArray(state.compare)?state.compare:[];
 const engines=Array.isArray(state.compareEngines)?state.compareEngines:[];
 const drafts=Array.isArray(state.compareDrafts)?state.compareDrafts:[];
 state.compare=Array.from({length:3},(_,i)=>lookup(ids[i])?ids[i]:'');
 state.compareEngines=Array.from({length:3},(_,i)=>COMPARE_ENGINES.some(e=>e.id===engines[i])?engines[i]:'estimate');
 state.compareDrafts=Array.from({length:3},(_,i)=>{
  const d=drafts[i];
  return d&&d.source===state.compare[i]&&d.cfg ? {source:d.source,cfg:normalize(clone(d.cfg))}:null;
 });
}
function comparisonPreset(i){
 const source=lookup(state.compare[i]), draft=state.compareDrafts[i];
 if(!source)return null;
 return draft&&draft.source===state.compare[i]?{...source,title:draft.cfg.name,cfg:draft.cfg,modified:true}:source;
}
function setCompareSource(i,id){
 if(i<0||i>2|| (id&&!lookup(id)))return;
 if(state.compare[i]===id)return;
 state.compare[i]=id;state.compareDrafts[i]=null;compareOpen[i]=false;
 if(!id)state.compareEngines[i]='estimate';
}
function ensureCompareDraft(i){
 const p=comparisonPreset(i);
 if(!p)return null;
 if(!p.modified){
  const cfg=normalize(clone(p.cfg));
  cfg.name=(p.title.slice(0,64)+' · вариант '+(i+1)).slice(0,80);
  state.compareDrafts[i]={source:state.compare[i],cfg};
 }
 return state.compareDrafts[i].cfg;
}
function addCompareSlot(id){
 if(!lookup(id))return;
 if(state.compare.some((v,i)=>v===id&&!state.compareDrafts[i]))return;
 let i=state.compare.indexOf('');
 if(i<0){
  state.compare.shift();state.compareDrafts.shift();state.compareEngines.shift();compareOpen.shift();
  state.compare.push('');state.compareDrafts.push(null);state.compareEngines.push('estimate');compareOpen.push(false);
  i=2;
 }
 setCompareSource(i,id);
}
function removeCompareSource(id){
 state.compare.forEach((v,i)=>{if(v===id)setCompareSource(i,'')});
}
function comparisonCard(i,opts){
 const p=comparisonPreset(i);
 const header='<label class="eyebrow">Конфигурация '+(i+1)+'</label>'+select('compare-'+i,[{id:'',name:'— Не выбрано —'},...opts],state.compare[i]||'');
 if(!p)return '<div class="panel comparecard">'+header+'<p class="compare-hint">Выберите сборку для сравнения.</p></div>';
 const a=comparisonAnalysis(p.cfg), c=p.cfg, edited=!!p.modified;
 const d='data-col="'+i+'"';
 const controls='<div class="compare-summary"><span><b>'+gbf(a.ram)+'</b><small>RAM</small></span><span><b>'+gbf(a.mac?a.perGPU:a.vr)+'</b><small>'+(a.mac?'Shared':'VRAM')+'</small></span><span><b>'+usdPrice(a.price)+'</b><small>Смета</small></span></div>';
 const hardware=a.mac?safe(a.mac.name):safe(a.c.name)+' · '+a.sticks+'×'+a.r.gb+' ГБ<br>'+ (a.g.length?a.g.map(g=>safe(g.p.name)+' × '+g.n).join(' · '):'Без GPU');
 let html='<div class="panel comparecard">'+header+controls+'<p class="compare-hardware">'+hardware+'</p>'+'<div class="compare-label"><span class="badge '+(edited?'good':'blue')+'">'+(edited?'Ваш вариант':'Исходная сборка')+'</span><span class="badge blue">Теоретический расчёт</span></div><div class="actions">'+btn(compareOpen[i]?'Свернуть':'⚙ Изменить сборку','cmp-toggle','small '+(compareOpen[i]?'ghost':'primary'),d)+(edited?btn('Сбросить','cmp-reset','small ghost',d):'')+'</div>';
 if(compareOpen[i]){
  const key=k=>'cmp-edit-'+i+'-'+k;
  const field=(label,control)=>'<div class="compare-field"><label>'+label+'</label>'+control+'</div>';
  html+='<div class="compare-editor"><p class="compare-hint">Изменения действуют только в этом столбце. Исходная сборка не меняется. Сохраните вариант как новую сборку, если хотите использовать его после выбора другого пресета.</p>'+field('Название варианта','<input type="text" maxlength="80" aria-label="Название варианта '+(i+1)+'" data-change="'+key('name')+'" value="'+safe(c.name)+'">');
  if(a.mac){
   html+=field('Готовая система',select(key('mac'),MACS,c.mac))+'<p class="compare-hint">RAM и GPU встроены: выберите другую готовую конфигурацию.</p>';
  }else{
   html+=field('RAM · модуль и количество','<div class="fieldrow">'+select(key('ram'),RAMS,c.ram)+input(key('sticks'),c.sticks,1,32)+'</div><small class="compare-hint">'+c.sticks+' / '+a.b.dimms+' DIMM · '+a.channels+' каналов · '+a.ram+' ГБ</small>');
   html+='<div class="compare-field"><div class="compare-label"><label>Видеокарты · количество</label>'+btn('+ GPU','cmp-addgpu','small',d)+'</div>'+c.gpus.map((g,j)=>'<div class="compare-gpu"><div class="fieldrow">'+select(key('gpu-'+j),GPUS,g.id)+input(key('gpu-n-'+j),g.n,1,8)+'</div><div class="row"><small>Лимит Вт (0 = TDP)</small>'+input(key('gpu-w-'+j),g.limit,0,1000,10)+btn('×','cmp-removegpu','small ghost danger',d+' data-i="'+j+'" aria-label="Удалить GPU '+(j+1)+'"')+'</div></div>').join('')+(!c.gpus.length?'<small class="compare-hint">Без GPU, расчёт CPU/RAM.</small>':'')+'</div>';
   html+=field('Материнская плата',select(key('board'),BOARDS,c.board))+field('Процессор и количество','<div class="fieldrow">'+select(key('cpu'),CPUS,c.cpu)+input(key('cpus'),c.cpus,1,2)+'</div>')+field('Блок питания',select(key('psu'),PSUS,c.psu))+'<div class="compare-label"><small class="compare-hint">БП от '+a.rec+' Вт</small>'+btn('Подобрать','cmp-autopsu','small ghost',d)+'</div>'+field('SSD',select(key('ssd'),SSD,c.ssd))+field('Корпус / рама',select(key('case'),CASES,c.case))+field('Охлаждение',select(key('cooler'),COOL,c.cooler))+field('Прочие расходы · ₸',input(key('extra'),c.extra,0,2000000,5000));
  }

  html+='<div class="actions">'+btn('Сохранить как новую','cmp-save','small',d)+btn('В конструктор ↗','cmp-build','small ghost',d)+'</div></div>';
 }
 return html+compareEngineControl(i,p)+'</div>';
}
function handleCompareAction(act,b){
 if(!act.startsWith('cmp-'))return false;
 const i=Number(b.dataset.col);if(!Number.isInteger(i)||i<0||i>2||!comparisonPreset(i))return true;
 if(act==='cmp-toggle'){compareOpen[i]=!compareOpen[i];render();return true;}
 if(act==='cmp-reset'){state.compareDrafts[i]=null;compareOpen[i]=false;render();toast('Исходная сборка восстановлена');return true;}
 const c=ensureCompareDraft(i);if(!c)return true;
 if(act==='cmp-addgpu'&&c.type==='pc'&&c.gpus.length<8){
  c.gpus.push({id:'3090',n:1,limit:0});
 }else if(act==='cmp-removegpu'&&c.type==='pc'){
  c.gpus.splice(Number(b.dataset.i),1);
 }else if(act==='cmp-autopsu'&&c.type==='pc'){
  const a=analyze(c),p=PSUS.find(p=>p.capacity>=a.rec)||PSUS.at(-1);c.psu=p.id;toast(p.capacity>=a.rec?'Подобран БП '+p.name:'Нужен БП мощнее максимума каталога');
 }else if(act==='cmp-save'){
  const id='s-'+Date.now()+'-'+i;
  state.saved.push({id,title:c.name,cfg:clone(c),tag:'Своя сборка'});
  state.compare[i]=id;state.compareDrafts[i]=null;compareOpen[i]=false;
  toast('Новая сборка сохранена');
 }else if(act==='cmp-build'){
  state.cfg=normalize(clone(c));nav('build');toast('Копия открыта в конструкторе');return true;
 }
 render();return true;
}
function handleCompareChange(key,v){
 const match=/^cmp-edit-([0-2])-(.+)$/.exec(key);
 if(!match)return false;
 const i=+match[1],k=match[2],c=ensureCompareDraft(i);
 if(!c)return true;
 if(k==='name')c.name=v.trim().slice(0,80)||'Мой вариант';
 else if(k==='mac'&&c.type==='mac'&&MACS.some(p=>p.id===v))c.mac=v;
 else if(c.type==='pc'){
  const g=/^gpu-(?:(n|w)-)?(\d+)$/.exec(k);
  if(g&&c.gpus[+g[2]]){
   const gpu=c.gpus[+g[2]];
   if(g[1]==='n')gpu.n=clamp(Math.round(+v||1),1,8);
   else if(g[1]==='w')gpu.limit=clamp(+v||0,0,1000);
   else if(GPUS.some(p=>p.id===v))gpu.id=v;
  }else if(k==='sticks')c.sticks=clamp(Math.round(+v||1),1,32);
  else if(k==='cpus')c.cpus=clamp(Math.round(+v||1),1,2);
  else if(k==='extra')c.extra=clamp(+v||0,0,2000000);
  else if(['ram','cpu','board','psu','ssd','case','cooler'].includes(k))c[k]=v;
 }
 state.compareDrafts[i].cfg=normalize(c);render();return true;
}
