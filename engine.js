const byId=(id)=>PARTS.find(p=>p.id===id);
const clone=x=>JSON.parse(JSON.stringify(x));
const nfmt=(v)=>Number.isFinite(v)?Math.round(v).toLocaleString('ru-RU'):'—';
const gbf=(n)=>nfmt(n)+' ГБ';
const money=n=>nfmt(n)+' ₸';
const usdPrice=n=>'$'+Math.round(n/456.73).toLocaleString('en-US');
const contextHeadroom=k=>Math.max(3,Math.min(40,2+k/8));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const safe=(s)=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const kinds={cpu:'Процессор',board:'Материнская плата',gpu:'Видеокарта',ram:'Память',psu:'Блок питания',ssd:'SSD',case:'Корпус',cooler:'Кулер',mac:'Готовые компактные системы'};
const prices=(cfg,p)=>Number.isFinite(+cfg.prices?.[p.id])&&cfg.prices?.[p.id]!==undefined?Math.max(0,+cfg.prices[p.id]):p.price;
function analyze(cfg){
 if(cfg.type==='mac'){let m=byId(cfg.mac);return {mac:m,ram:m.ram,vr:0,unified:m.ram,bw:m.bw,gCount:0,devices:0,perGPU:m.gfxMem??m.ram,price:prices(cfg,m),peak:m.w,wall:m.wall??m.w,rec:0,idle:m.idle??24,load:m.load??Math.round(m.w*.65),channels:0,rows:[{p:m,n:1,w:m.w}],issues:[{t:'ok',s:'Интегрированная система: проверка модулей не требуется.'},{t:'warn',s:m.amd?'Общая память '+m.ram+' ГБ; выделение GPU до '+m.gfxMem+' ГБ. ROCm/Vulkan, CUDA нет, RAM распаяна.':m.cuda?'128 ГБ shared, CUDA доступна; Linux ARM64, проверить совместимость ПО. Адаптер 240 Вт включён. GPU и память не расширяются.':'Unified memory фиксирована; CUDA и внутренние GPU-апгрейды недоступны.'}],errors:0};}
 const c=byId(cfg.cpu),b=byId(cfg.board),r=byId(cfg.ram),ps=byId(cfg.psu),ss=byId(cfg.ssd),cs=byId(cfg.case),co=byId(cfg.cooler);
 let cpus=+cfg.cpus||1,sticks=Math.max(0,+cfg.sticks||0),g=cfg.gpus.filter(x=>x.n>0&&byId(x.id)?.kind==='gpu').map(x=>({...x,p:byId(x.id),n:+x.n})),gCount=g.reduce((s,x)=>s+x.n,0),devices=g.reduce((s,x)=>s+x.n*x.p.dies,0),vr=g.reduce((s,x)=>s+x.p.vram*x.p.dies*x.n,0),perGPU=Math.max(0,...g.map(x=>x.p.vram)),vendor=new Set(g.map(x=>x.p.vendor));
 let channels=Math.min(sticks,c.chan*cpus),mt=Math.min(r.mt,c.mem.startsWith('DDR4')?3200:c.socket==='SP5'?4800:5600);if(sticks>c.chan*cpus&&c.mem.startsWith('DDR4')&&b.dimms>=16)mt=Math.min(mt,2933);if(c.socket==='AM5'&&sticks>2)mt=Math.min(mt,3600);
 const bw=channels*mt*8/1000;
 const rows=[{p:c,n:cpus,w:c.w},{p:b,n:1,w:b.w},{p:r,n:sticks,w:r.w},...g.map(x=>({p:x.p,n:x.n,w:(x.limit>0?Math.min(x.limit,x.p.w):x.p.w)})),{p:ss,n:1,w:ss.w},{p:cs,n:1,w:cs.w},{p:co,n:cpus,w:co.w},{p:ps,n:1,w:0}];
 let peak=rows.reduce((a,x)=>a+x.n*x.w,0),rec=Math.ceil(peak/0.8/50)*50;
 let price=rows.reduce((a,x)=>a+prices(cfg,x.p)*x.n,0)+Math.max(0,+cfg.extra||0);
 let issues=[], add=(t,s)=>issues.push({t,s}); 
 if(c.socket!==b.socket)add('error','Сокеты не совпадают: '+c.socket+' ≠ '+b.socket+'.');
 if(cpus>b.maxCpu)add('error','Плата рассчитана на '+b.maxCpu+' CPU.');
 if(cpus>1&&c.id.endsWith('p'))add('error','Процессор с суффиксом P поддерживает только один сокет.');
 if(cpus>1&&b.maxCpu>1&&c.socket==='SP3')add('warn','Dual CPU: проверить одинаковые модели, NUMA, распределение памяти и PCIe между сокетами.');
 if(b.mem!==r.type&&!(b.mem==='DDR4 RDIMM'&&r.type==='DDR4 LRDIMM'))add('error','Тип памяти не совпадает: плата '+b.mem+', выбрана '+r.type+'.');
 if(c.mem!==r.type&&!(c.mem==='DDR4 RDIMM'&&r.type==='DDR4 LRDIMM'))add('error','CPU не поддерживает выбранный тип RAM.');
 if(sticks<1)add('error','Нужна хотя бы одна планка памяти.');
 if(sticks>b.dimms)add('error','Не хватает DIMM: '+sticks+' модулей / '+b.dimms+' слотов.');
 if(sticks*r.gb>b.maxram)add('error','Объём RAM превышает заявленный предел платы.');
 if(b.maxCpu===2&&cpus===1&&sticks>b.dimms/2)add('warn','На двухсокетной плате часть DIMM и PCIe недоступна без второго CPU.');
 if(channels<c.chan*cpus)add('warn','Задействованы '+channels+' из '+(c.chan*cpus)+' каналов памяти. Можно повысить пропускную способность заполнением каналов.');
 if(sticks>c.chan*cpus)add('warn','2 DIMM на канал: частота зависит от rank, QVL, BIOS; '+mt+' MT/s — консервативный расчёт.');
 if(b.unknown)add('warn','Модель материнской платы неизвестна: PCIe/совместимость не подтверждены. Слоты и частота RAM условные.');
 if(gCount>b.slots)add('error','На плате не хватает подходящих физических PCIe слотов: '+gCount+' / '+b.slots+'.');
 if(gCount>cs.gpuMax)add('error','Выбранный тип корпуса рассчитан максимум на '+cs.gpuMax+' плат GPU.');
 if(gCount>=2&&cs.id==='tower'&&g.some(x=>x.p.slot>2))add('warn','В закрытом корпусе несколько толстых GPU могут перекрывать слоты: проверьте ширину и зазор.');
 if(gCount>=3)add('warn','Для 3+ GPU необходима проверка реальной разводки PCIe, x16 / x8, райзеров и расстояний между картами.');
 if((c.socket==='AM4'||c.socket==='AM5')&&gCount>1)add('warn',c.socket+': два CPU-слота обычно x8/x8; часть M.2 может делить линии. 4 GPU требуют отдельной проверки.');
 if(g.some(x=>x.p.dies>1))add('warn','Dual GPU: проверьте PCIe bifurcation/адаптеры и ПО, на плате два отдельных GPU.');
 if(vendor.size>1)add('warn','Разные производители GPU: VRAM не складываем для одной модели; раздельные задачи поддерживаются лучше.');
 if(gCount>0&&vendor.size===1&&!vendor.has('NVIDIA'))add('warn','Нет CUDA/OptiX: проверяйте SYCL/ROCm, Vulkan и совместимость программ.');
 if(peak>ps.capacity)add('error','Пиковая расчётная DC-нагрузка '+peak+' Вт выше '+ps.capacity+' Вт блока питания.');
 else if(ps.capacity<rec)add('warn','БП работает без достаточного резерва. Рекомендуем от '+rec+' Вт (расчёт 80% загрузки).');
 else add('ok','Блок питания: достаточный расчётный запас '+Math.round((ps.capacity-peak)/ps.capacity*100)+'%.');
 if(gCount>=3||peak>=1200)add('warn','Высокая тепловая нагрузка. Нужны качественный БП/розетка, вентиляция и проверка кабелей. Не смешивайте модульные кабели разных БП.');
 if(c.w>co.capacity)add('error','Расчётная мощность CPU выше класса выбранного охлаждения.');
 if(c.w>=200)add('warn','Тепловая нагрузка CPU '+c.w+' Вт: проверяйте крепление и эффективный TDP кулера.');
 if(!b.unknown&&!issues.some(i=>i.t==='error'))add('ok','Нет явных ошибок в проверяемых параметрах. QVL, BIOS, габариты и разъёмы проверяйте отдельно.');
 let idle=45+cpus*15+sticks*1.3+devices*20+cs.w*.4;
 let load=Math.round((c.w*cpus*.55+b.w+sticks*r.w*.65+g.reduce((a,x)=>a+x.n*(x.limit>0?Math.min(x.limit,x.p.w):x.p.w)*.82,0)+ss.w+cs.w+co.w*cpus)/.9);
 return {c,b,r,ps,ss,cs,co,cpus,sticks,g,ram:sticks*r.gb,vr,unified:0,bw,mt,channels,devices,gCount,perGPU,vendor,price,peak,wall:Math.ceil(peak/.9),rec,idle:Math.round(idle/.9),load,rows,issues,errors:issues.filter(i=>i.t==='error').length};
}
function fit(a,m,k=16){
 if(a.errors)return {mode:'invalid',label:'Ошибка сборки',need:0,lo:0,hi:0};
 if(m.minRuntime && (a.mac ? a.unified : (a.g||[]).filter(x=>x.p.vendor==='NVIDIA').reduce((sum,x)=>sum+x.p.vram*x.n*x.p.dies,0))<m.minRuntime)return {mode:'none',label:'Требуется ≥'+m.minRuntime+' ГБ (официальный runtime)',need:m.minRuntime,lo:0,hi:0,estimate:'—',uncertain:true};
 const overhead=contextHeadroom(k),need=m.gb+overhead,available=a.mac?(a.mac.amd?Math.min(a.unified*.86,a.perGPU):a.unified*.86):a.ram*.85;
 let mode='none',label='Не помещается',lo=0,hi=0;const factor=m.active/m.total;
 const activeGB=Math.max(1,m.gb*factor);
 const gpuPool=a.mac?0:Math.max(0,...['NVIDIA','Intel','AMD'].map(v=>a.g.filter(x=>x.p.vendor===v).reduce((t,x)=>t+x.p.vram*x.p.dies*x.n,0)));
 if(a.mac&&available>=need){mode='unified';label=a.mac.amd?'Unified / ROCm/Vulkan':a.mac.cuda?'Unified / CUDA':'Unified / Metal';lo=a.bw*.28/activeGB;hi=a.bw*.52/activeGB;}
 else if(!a.mac&&a.perGPU*.9>=need){mode='gpu';label='Один GPU';let top=a.g.filter(x=>x.p.vram*.9>=need).sort((x,y)=>y.p.bw-x.p.bw)[0];lo=top.p.bw*.22/activeGB;hi=top.p.bw*.48/activeGB;}
 else if(!a.mac&&gpuPool*.85>=need){mode='multi';label='Разделение GPU';const vendorGroups=['NVIDIA','Intel','AMD'].map(v=>({g:a.g.filter(x=>x.p.vendor===v),gb:a.g.filter(x=>x.p.vendor===v).reduce((t,x)=>t+x.p.vram*x.p.dies*x.n,0)}));let eligible=vendorGroups.filter(v=>v.gb*.85>=need).sort((x,y)=>y.gb-x.gb)[0].g;let bwGPU=Math.max(...eligible.map(x=>x.p.bw));lo=bwGPU*.15/activeGB;hi=bwGPU*.37/activeGB;}
 else if(!a.mac&&available+gpuPool*.8>=need&&a.ram>=16){mode='offload';label=gpuPool?'RAM + GPU (offload*)':'CPU / RAM';lo=a.bw*.23/activeGB;hi=a.bw*.47/activeGB;if(gpuPool){let fraction=clamp((gpuPool*.8-overhead/2)/m.gb,0,.93),vBW=Math.max(1,...a.g.map(x=>x.p.bw));let mixedBW=1/((1-fraction)/Math.max(1,a.bw)+fraction/vBW);lo=Math.max(lo*.9,mixedBW*.14/activeGB);hi=Math.max(hi,mixedBW*.39/activeGB);}}
 if(m.id==='qwen4small'&&!a.mac&&a.perGPU>=24&&a.g.some(x=>x.p.id==='3090')&&a.ram>=32&&k<=64){mode='gpu';label='Оптимизированный 3090';lo=100;hi=245;}
 if(mode==='none'&&a.mac&&a.unified>=m.gb+2){label=a.mac.amd?'Нужен особый shared/offload runtime':'Очень тесно, возможен swap';}
 if(mode==='none'&&!a.mac&&gpuPool+a.ram>=need){label='Погранично: RAM/VRAM';}
 if(mode!=='none'){const cap=m.kind==='moe'?300:180;lo=clamp(lo,.2,cap);hi=clamp(Math.max(lo,hi),.2,cap);}
 return {mode,label,need,lo,hi,estimate:mode!=='none'?(lo<10?lo.toFixed(1):Math.round(lo))+'–'+(hi<10?hi.toFixed(1):Math.round(hi)):'—',uncertain:true};
}
function scoreBlender(a){if(a.mac||a.errors)return null;let sum=a.g.filter(x=>x.p.blender).reduce((s,x)=>s+x.n*x.p.blender,0);return sum||null}
function normalize(x){ if(!x||typeof x!=='object')return clone(base);if(x.type==='mac'&&MACS.some(m=>m.id===x.mac))return {type:'mac',name:String(x.name||byId(x.mac).name).slice(0,80),mac:x.mac,prices:x.prices||{}};let v={...clone(base),...x};const checks=[['cpu',CPUS],['board',BOARDS],['ram',RAMS],['psu',PSUS],['ssd',SSD],['case',CASES],['cooler',COOL]];for(let [k,a]of checks)if(!a.some(p=>p.id===v[k]))v[k]=base[k];v.cpus=clamp(Math.round(+v.cpus||1),1,2);v.sticks=clamp(Math.round(+v.sticks||0),0,32);v.gpus=(Array.isArray(v.gpus)?v.gpus:[]).filter(g=>GPUS.some(p=>p.id===g.id)).slice(0,8).map(g=>({id:g.id,n:clamp(Math.round(+g.n||1),1,8),limit:clamp(+g.limit||0,0,1000)}));v.prices=v.prices&&typeof v.prices==='object'?v.prices:{};v.name=String(v.name||'Моя сборка').slice(0,80);v.type='pc';return v;}
