/* Source-tagged reference measurements, not inferred speed multipliers.
   Basalt is the upstream Blackwell inference engine; Ampere is a third-party fork. */
const COMPARE_ENGINES=[
 {id:'estimate',name:'Обычный прогноз (без движка)'},
 {id:'basalt',name:'Basalt · Blackwell'},
 {id:'basalt-ampere',name:'Basalt-Ampere · RTX 30 / 40'}
];
const BASALT_SOURCES={
 official:'https://github.com/jesdga95/basalt',
 ampere:'https://github.com/dunkman/Basalt-Ampere',
 ampereRuns:'https://github.com/dunkman/Basalt-Ampere#v0110-ampere4-multi-model-benchmarks-on-single-rtx-3090-24-gb-sm_86',
 ampereDetail:'https://github.com/dunkman/Basalt-Ampere/blob/ampere-sm86/docs/ampere-benchmarks.md',
 qwen5090:'https://github.com/jesdga95/basalt/blob/main/docs/changelog/0.7.2.md',
 flash5090:'https://basaltllm.com/engine/#all-the-numbers',
 spark:'https://github.com/jesdga95/basalt/issues/3846'
};
const BASALT_BLACKWELL=new Set(['5070ti','5080','5090','pro4000','pro4500','pro5000']);
const BASALT_FORK_GPU=new Set(['3090','3090ti','a6000','4090','5000ada','6000ada']);
const BASALT_FAMILIES=new Set(['qwen4','qwen4small','glimmer15','qwen38','gemma26','gemma31','gemma12','qwen38flash','qwen38flashsmall','qwen36_35','qwen36_35q8','deepv4','deepv4q2','mistral5nano3','mistral5nano4']);
const BASALT_REF=[
 {gpu:'3090',engine:'basalt-ampere',ids:['qwen4'],pack:'UD-Q4_K_M · DFlash 2',vram:24,ram:64,pp:4191,ppctx:'16K',decode:222,prose:194,struct:414,power:400,version:'v0.11.0-ampere.4',src:BASALT_SOURCES.ampereRuns,notes:'26,3 GiB загружено (GPU + RAM); KV int8. Сторонний пак.'},
 {gpu:'3090',engine:'basalt-ampere',ids:['qwen4small'],pack:'UD-IQ3_XXS · DFlash 2',ram:64,vram:24,pp:4158,ppctx:'16K',decode:253,prose:224,struct:494,power:400,version:'v0.11.0-ampere.4',src:BASALT_SOURCES.ampereRuns,notes:'20,2 GiB в VRAM; KV int8. Компактный квант отличается от Q4.'},
 {gpu:'3090',engine:'basalt-ampere',ids:['glimmer15'],pack:'NVFP4 · DFlash 2',ram:64,vram:24,pp:2916,ppctx:'16K',decode:133,prose:95,struct:731,power:400,version:'v0.11.0-ampere.4',src:BASALT_SOURCES.ampereRuns,notes:'16,3 GiB в VRAM; NVFP4-пак отличается от каталожного GGUF.'},
 {gpu:'3090',engine:'basalt-ampere',ids:['mistral5nano4'],pack:'MXFP4 · MTP',ram:64,vram:24,pp:2451,ppctx:'16K',decode:111,prose:124,struct:321,power:400,version:'v0.11.0-ampere.4',src:BASALT_SOURCES.ampereRuns,notes:'52 GiB загружено, VRAM + RAM. Отдельный Basalt-пак, не GGUF.'},
 {gpu:'3090',engine:'basalt-ampere',ids:['qwen38flash','qwen38flashsmall'],pack:'125B NVFP4-DQ6_K · spec 8',ram:128,vram:24,pp:2817,ppctx:'16K',decode:76,prose:77,struct:126,power:350,version:'v0.11.0-ampere.2',src:BASALT_SOURCES.ampereDetail,notes:'16,3 GiB VRAM + 57,5 GiB RAM + NVMe PLE; i5-12600KF, 128 GiB RAM, контекст настроен на 1M. Иной квант.'},
 {gpu:'5090',engine:'basalt',ids:['qwen4','qwen4small'],pack:'NVFP4',ram:null,vram:32,pp:32400,ppctx:'32K',decode:555,prose:431,struct:1187,power:400,version:'v0.7.2',src:BASALT_SOURCES.qwen5090,notes:'Официальный тест разработчика; KV int8, PLE в RAM. RAM в источнике для этого замера не указана; другой квант.'},
 {gpu:'5090',engine:'basalt',ids:['qwen38flash','qwen38flashsmall'],pack:'NVFP4 (другой квант)',ram:128,vram:32,pp:8666,ppctx:'100K',decode:188,prose:180,struct:354,power:400,version:'октябрь 2026 · 5b0eaeb8',src:BASALT_SOURCES.flash5090,notes:'Ryzen 9950X + 121 ГБ доступной RAM. Decode короткий диалог; при 100K — 184 ток/с.'},
 {gpu:'dgxspark',engine:'basalt',ids:['qwen4','qwen4small'],pack:'NVFP4 · DFlash 2',ram:128,decode:115,pp:null,ppctx:null,version:'v0.10.0',src:BASALT_SOURCES.spark,notes:'ASUS Ascent GX10, GB10 128 ГБ shared (класс DGX Spark). Один запрос при 16K глубины истории; pp2048/tg128. На 4 запросах 47,1 суммарно; есть регрессия v0.10.0. Не переносить на иной квант.'},
 {gpu:'dgxspark',engine:'basalt',ids:['mistral5nano4'],pack:'Mistral 5 Nano Preview',ram:128,decode:53.2,pp:null,ppctx:null,version:'v0.10.0',src:BASALT_SOURCES.spark,notes:'ASUS Ascent GX10, GB10 128 ГБ shared. Один запрос при 16K глубины истории; точный квант в отчёте не указан. Четыре запроса суммарно 19,9 ток/с.'}
];
function compareEngineId(i){const v=state.compareEngines?.[i];return COMPARE_ENGINES.some(x=>x.id===v)?v:'estimate'}
function basaltCompatible(a,e){
 if(e==='estimate')return {ok:true,why:'Расчётная эвристика без привязки к движку'};
 if(!a||a.errors)return {ok:false,why:'Сначала исправьте ошибки совместимости сборки'};
 if(a.mac)return e==='basalt'&&a.mac.id==='dgxspark'?{ok:true,why:'GB10 Blackwell · ARM64'}:{ok:false,why:a.mac.cuda?'Этот порт не для GB10':'Нужен совместимый NVIDIA CUDA GPU; Mac/AMD не поддерживаются'};
 const allowed=e==='basalt'?BASALT_BLACKWELL:BASALT_FORK_GPU, matching=(a.g||[]).filter(g=>allowed.has(g.p.id));
 return matching.length?{ok:true,why:e==='basalt'?'Найден NVIDIA Blackwell · CUDA 13':'Сторонний порт · Ampere/Ada · CUDA 13',matching}:{ok:false,why:e==='basalt'?'Нет поддерживаемого Blackwell GPU (для RTX 3090 выберите Basalt-Ampere)':'Нет поддерживаемого Ampere/Ada GPU'};
}
function compareEngineControl(i,p){
 const e=compareEngineId(i),c=p?basaltCompatible(comparisonAnalysis(p.cfg),e):null;
 return '<div style="margin-top:10px"><label class="eyebrow" style="display:block">Движок LLM '+(i+1)+'</label>'+select('compare-engine-'+i,COMPARE_ENGINES,e)+(c&&e!=='estimate'?'<p style="font-size:11px;margin-top:6px;color:var(--'+(c.ok?'muted':'yellow')+')">'+safe(c.why)+'</p>':'')+'</div>';
}
function basaltReference(a,e,m){
 const compat=basaltCompatible(a,e);if(!compat.ok)return {status:'incompatible',why:compat.why};
 if(!BASALT_FAMILIES.has(m.id))return {status:'unsupported',why:'Поддержка этой модели не подтверждена для выбранного движка'};
 const candidates=BASALT_REF.filter(x=>x.engine===e&&x.ids.includes(m.id)&&((a.mac?.id===x.gpu)||compat.matching?.some(g=>g.p.id===x.gpu)));
 if(!candidates.length)return {status:'unknown',why:'Есть поддерживаемая серия, но нет сопоставимого замера этой GPU/кванта'};
 const r=candidates[0],gpu=a.mac?null:compat.matching.find(g=>g.p.id===r.gpu),notes=[];
 if(!a.mac&&a.devices>1)notes.push('Тест 1 GPU из '+a.devices+'; общий multi-GPU результат неизвестен');
 if(r.ram&&a.ram<r.ram)notes.push('RAM ниже референса '+r.ram+' ГБ; запуск и скорость не подтверждены');
 if(r.power&&gpu&&(gpu.limit||gpu.p.w)<r.power)notes.push('Референс '+r.power+' Вт выше лимита выбранной карты; скорость может быть ниже');
 return {status:'reference',r,notes};
}
function basaltCell(a,m,e){
 const v=basaltReference(a,e,m);
 if(v.status!=='reference')return '<td><span class="badge '+(v.status==='incompatible'?'red':'warn')+'">'+(v.status==='incompatible'?'Несовместимо':v.status==='unsupported'?'Не подтверждено':'Нет замера')+'</span><p style="font-size:11px;line-height:1.45;margin-top:6px">'+safe(v.why)+'</p><strong>—</strong></td>';
 const r=v.r,fmt=n=>n===null||n===undefined?'—':Number(n).toLocaleString('ru-RU',{maximumFractionDigits:1});
 return '<td><span class="badge blue">Референс · '+safe(r.gpu==='dgxspark'?'GB10':'RTX '+r.gpu)+'</span><div style="font-size:17px;margin:5px 0"><strong class="accent">'+fmt(r.decode)+'</strong> <small>ток/с · decode</small></div><div><b>'+fmt(r.pp)+'</b> <small>ток/с · prefill'+(r.ppctx?' ('+safe(r.ppctx)+')':'')+'</small></div><small style="display:block;margin:6px 0">'+safe(r.pack)+'<br>'+safe(r.version)+(r.power?' · '+r.power+' Вт':'')+'</small><p style="font-size:11px;line-height:1.45">'+safe(r.notes)+'</p>'+v.notes.map(t=>'<p style="font-size:11px;color:var(--yellow);line-height:1.45;margin-top:4px">'+safe(t)+'</p>').join('')+'<a href="'+safe(r.src)+'" target="_blank" rel="noopener" style="font-size:11px">Условия / источник ↗</a></td>';
}
function basaltInfo(){
 return '<div class="heroNote"><h3>Движок можно выбрать отдельно для каждой сборки</h3><p>Обычный прогноз — модель вместимости и приблизительной скорости без привязки к движку. <b>Basalt</b> — официальный движок Blackwell (RTX 50, RTX PRO Blackwell, DGX Spark); <b>Basalt-Ampere</b> — сторонний порт для Ampere/Ada, в том числе RTX 3090. Apple Silicon, AMD и Intel не поддерживаются этими движками. <a href="'+BASALT_SOURCES.official+'" target="_blank" rel="noopener">Basalt ↗</a> · <a href="'+BASALT_SOURCES.ampere+'" target="_blank" rel="noopener">Basalt-Ampere ↗</a></p><p>Ускорение MoE через кеш экспертов, RAM/offload и speculative decoding. Для каждой GPU выводится <b>опубликованный референс с точным паком, версией и условиями</b>, а не прогноз выбранной системы. Выбор контекста 4–512K меняет только обычную эвристику; референсы сохраняют исходный размер входа. Нажмите «Источник» для настроек. Совместимость конкретного пака, реальная VRAM, RAM и качество требуют проверки. Не сравнивайте разные кванты или structured и dialog как одинаковый тест; без замера оставляем «—».</p><details style="margin-top:8px"><summary style="cursor:pointer;color:var(--blue)">Прямое сравнение 3090: Basalt-Ampere и llama.cpp (Qwen4)</summary><div class="tablewrap" style="margin-top:8px"><table><thead><tr><th>Квант · 65K настроенный контекст</th><th>llama.cpp MTP n2</th><th>Basalt-Ampere DFlash 2</th></tr></thead><tbody><tr><td>UD-IQ3_XXS · decode среднее</td><td>151,5 ток/с</td><td>220 ток/с (+45%)</td></tr><tr><td>UD-Q3_K_XL · decode среднее</td><td>153,8 ток/с</td><td>162,3 ток/с (+6%)</td></tr><tr><td>UD-IQ3_XXS · prefill 23K</td><td>4 666 ток/с</td><td>6 112 ток/с (+31%)</td></tr><tr><td>UD-Q3_K_XL · prefill 23K</td><td>3 838 ток/с</td><td>6 042 ток/с (+57%)</td></tr></tbody></table></div><p>Опубликованный тест порта на одной RTX 3090; разные drafter и vision-настройки, поэтому это не строго одинаковый пайплайн. <a href="'+BASALT_SOURCES.ampereDetail+'" target="_blank" rel="noopener">Методика ↗</a></p></details></div>';
}
