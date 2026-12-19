/* AniStage Studio app — pure front-end. Keys never leave device except to user's chosen provider. */
(function(){
'use strict';
const C=window.AniCore, I=window.AniI18n;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('anistage.'+k);return v?JSON.parse(v):d;}catch(e){return d;}},
 set(k,v){try{localStorage.setItem('anistage.'+k,JSON.stringify(v));}catch(e){toast('儲存空間不足，請匯出項目備份');}}};
let settings=Object.assign({lang:'zh-Hant',mode:'simple',font:'normal',contrast:false,reduceMotion:false,focus:false,adClosed:false,adFreeDemo:false},store.get('settings',{}));
const t=(k,v)=>I.t(settings.lang,k,v);
let projects=store.get('projects',[]);
let project=null; let view='home'; let studioTab='script'; let wizStep=0;
let draft=null;
function defaultDraft(){return {id:'p'+Date.now(),title:'',idea:'',audience:'adult',purpose:'social',destination:'',duration:60,
 ratio:'16:9',resolution:'1080p',fps:24,output:'MP4',style:'anime-film',mood:'warm',voiceLang:'yue',subtitle:'zh-Hant',
 music:'local',route:'local-agent',budget:'free',privacy:'local',church:false,splitMode:'auto',
 characters:[{name:'小晴',appearance:'短黑髮、圓眼、暖色皮膚',outfit:'黃色外套、藍色長褲',personality:'好奇、善良',locked:'短黑髮＋黃色外套不可變'}],
 assets:[],scenes:[],sample:false,createdAt:new Date().toISOString()};}
function toast(msg){const el=$('#toast');el.textContent=msg;el.hidden=false;clearTimeout(el._h);el._h=setTimeout(()=>el.hidden=true,3400);}
function saveSettings(){store.set('settings',settings);applySettings();}
function applySettings(){
 document.documentElement.lang=settings.lang==='en'?'en':settings.lang==='zh-Hans'?'zh-Hans':'zh-Hant-HK';
 document.body.className=[settings.font==='large'?'font-large':settings.font==='xl'?'font-xl':'',
  settings.contrast?'contrast':'',settings.reduceMotion?'reduce-motion':'',settings.focus?'focus':''].join(' ');
 $('#langSel').value=settings.lang;
 $('#modeBtn').textContent=settings.mode==='pro'?t('modePro'):t('modeSimple');
 $('#modeBtn').setAttribute('aria-pressed',settings.mode==='pro');
 $$('[data-i18n]').forEach(el=>{el.textContent=t(el.dataset.i18n);});
 const kids=project&&project.audience==='kids';
 $('#navKeysBtn').style.display=kids?'none':'';
 const kb=$('#kidsBar'); kb.hidden=!kids; if(kids)kb.textContent='🧒 '+t('kidsLock');
}
function saveProject(){ if(!project)return; project.updatedAt=new Date().toISOString();
 const i=projects.findIndex(p=>p.id===project.id);
 const clean=C.stripSecrets(JSON.parse(JSON.stringify(project)));
 if(i>=0)projects[i]=clean; else projects.unshift(clean);
 store.set('projects',projects); }
function nav(v){ view=v; ['home','wizard','studio','keys','help'].forEach(x=>{$('#view-'+x).hidden=x!==v;});
 $$('.topnav button').forEach(b=>b.setAttribute('aria-current',b.dataset.nav===v?'page':'false'));
 window.scrollTo({top:0}); render(); }
function readAloud(text){ try{ speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(text); const vs=speechSynthesis.getVoices();
 const pref=vs.find(v=>/yue|zh[-_]HK|Cantonese|粵/i.test(v.lang+v.name))||vs.find(v=>/^zh/i.test(v.lang));
 if(pref)u.voice=pref; u.lang=pref?pref.lang:'zh-HK'; u.rate=0.95; speechSynthesis.speak(u);}catch(e){toast(t('error'));} }
function download(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
 document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);}
function downloadText(name,text,type){download(name,new Blob([text],{type:type||'text/plain;charset=utf-8'}));}
function modal(html){const r=$('#modalRoot');r.innerHTML=`<div class="modal-back" role="dialog" aria-modal="true"><div class="modal">${html}</div></div>`;
 r.querySelector('.modal-back').addEventListener('click',e=>{if(e.target.classList.contains('modal-back'))closeModal();});
 const f=r.querySelector('button,input,textarea,select'); if(f)f.focus();}
function closeModal(){$('#modalRoot').innerHTML='';}
function confirmSend(previewText,onOk,meta){ const warn=costWarning();
 modal(`<h2>${t('previewSend')}</h2><p>${t('previewSendBody')}</p>
 <div class="estimate">💰 成本守門：呢次呼叫用你自己嘅 Agent Key，費用由你自己帳戶承擔。實際收費以供應商為準（本平台唔知實際價，唔填假價）；如你喺 Key 槽填咗自填單價，會用嚟估算同記錄。${warn?'<br><strong>'+esc(warn)+'</strong>':''}</div>
 <pre class="prompt">${esc(previewText.slice(0,3000))}</pre>
 <div class="row"><button class="btn" id="mOk">${t('sendNow')}</button><button class="btn secondary" id="mCancel">${t('cancel')}</button></div>`);
 $('#mCancel').onclick=closeModal; $('#mOk').onclick=()=>{closeModal();onOk();}; }

/* ---------- Keys (max 5 slots) ---------- */
function loadKeys(){ const sess=JSON.parse(sessionStorage.getItem('anistage.keys')||'[]');
 const saved=store.get('keys',[]); const n=Math.min(10,Math.max(5,store.get('keySlots',5)));
 const out=[]; for(let i=0;i<n;i++) out.push(sess[i]||saved[i]||null); return out; }
function keysForRole(role){ return loadKeys().map((k,i)=>({k,i})).filter(x=>x.k&&x.k.key&&(x.k.role===role)); }
function saveKeySlot(i,data,remember){ const sess=JSON.parse(sessionStorage.getItem('anistage.keys')||'[]');
 const saved=store.get('keys',[]); sess[i]=data;
 if(remember)saved[i]=data; else saved[i]=null;
 sessionStorage.setItem('anistage.keys',JSON.stringify(sess)); store.set('keys',saved); }
function keyForRole(role){ const ks=loadKeys().filter(Boolean);
 return ks.find(k=>k.role===role&&k.key)||ks.find(k=>(k.roles||[]).includes(role)&&k.key)||null; }
function logUsage(entry){ const log=store.get('usageLog',[]);
 log.unshift(Object.assign({at:new Date().toISOString()},entry));
 store.set('usageLog',log.slice(0,500)); }
function usageEstimate(){ const log=store.get('usageLog',[]);
 return log.reduce((sum,e)=>sum+(Number(e.estCost)||0),0); }
function costWarning(){ if(!project||!project.budget||!project.budget.amount)return '';
 const spent=usageEstimate(); const pct=spent/Number(project.budget.amount)*100;
 if(pct>=100)return '⛔ 已達／超過你設定嘅預算上限（估算），請檢查用量紀錄先再呼叫付費 Agent。';
 if(pct>=80)return '⚠️ 用量估算已達預算上限 '+Math.round(pct)+'%，留意成本。';
 return ''; }
async function aiChat(slot,system,user){
 const url=slot.base.replace(/\/$/,'')+'/chat/completions';
 const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+slot.key},
  body:JSON.stringify({model:slot.model,messages:[{role:'system',content:system},{role:'user',content:user}],temperature:0.7})});
 if(!res.ok) throw new Error('HTTP '+res.status+' '+(await res.text()).slice(0,300));
 const j=await res.json(); return j.choices&&j.choices[0]&&j.choices[0].message.content||''; }
async function aiImage(slot,prompt,size){
 const url=slot.base.replace(/\/$/,'')+'/images/generations';
 const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+slot.key},
  body:JSON.stringify({model:slot.model||'gpt-image-1',prompt,size:size||'1024x1024',n:1})});
 if(!res.ok) throw new Error('HTTP '+res.status+' '+(await res.text()).slice(0,300));
 const j=await res.json(); const d=j.data&&j.data[0];
 if(d&&d.b64_json)return 'data:image/png;base64,'+d.b64_json;
 if(d&&d.url)return d.url; throw new Error('供應商冇回傳圖片'); }

/* ---------- Home ---------- */
function adSlot(){ const aud=project?project.audience:'adult';
 if(!C.adVisible({audience:aud,church:!!(project&&project.church),focus:settings.focus,
   adClosed:settings.adClosed,adFreeDemo:settings.adFreeDemo})) return '';
 return `<div class="ad-slot" role="complementary" aria-label="${esc(t('adLabel'))}">
 <strong>📣 ${esc(t('adLabel'))}</strong><p class="small">${esc(t('adBody'))}</p>
 ${aud==='teen'?`<p class="small">⚠️ ${esc(t('teenAdNote'))}</p>`:''}
 <p class="small muted">${esc(t('adDemoNote'))}</p>
 <div class="row"><button class="btn small secondary" data-ad-close>${esc(t('adClose'))}</button>
 <button class="btn small secondary" data-ad-free>${esc(t('adFree'))}</button></div></div>`; }
function bindAd(){ $$('[data-ad-close]').forEach(b=>b.onclick=()=>{settings.adClosed=true;saveSettings();render();});
 $$('[data-ad-free]').forEach(b=>b.onclick=()=>{settings.adFreeDemo=true;saveSettings();render();
   toast(t('adFree'));}); }

function renderHome(){ const el=$('#view-home');
 el.innerHTML=`
 <div class="hero"><div class="badge warm">${esc(t('tagline'))}</div>
 <h1>${t('heroTitle')}</h1><p>${t('heroBody')}</p>
 <label class="field" style="text-align:left"><span style="color:#fff">✍️ 一句話講你想做咩（prompt-first，之後問卷補齊時長／格式／風格）</span>
 <textarea id="hPrompt" placeholder="例如：一隻怕水嘅小鴨學游水，60秒直版，兒童繪本風" style="min-height:64px"></textarea></label>
 <div class="row" role="group" aria-label="模式切換">
 ${[['wizard','🧭 引導問卷'],['short-drama','🎭 短劇'],['image','🖼 分鏡生圖'],['video','🎬 影片']].map(m=>
  `<button class="btn small secondary" data-hmode="${m[0]}" aria-pressed="${m[0]==='wizard'}">${m[1]}</button>`).join('')}</div>
 <div class="row" style="margin-top:12px"><button class="btn warm" id="hStart">🎬 ${t('startWizard')}</button>
 <button class="btn secondary" id="hSample">▶ ${t('trySample')}</button>
 ${projects.length?`<button class="btn secondary" id="hContinue">⏩ ${t('continueProject')}</button>`:''}</div>
 <p class="small" style="margin-top:14px"><strong>${t('publicNote')}</strong><br>💻 ${t('localNote')}<br>${t('freeNote')}</p></div>
 <div class="card"><h2>${t('howTitle')}</h2><div class="grid">
 ${[t('how1'),t('how2'),t('how3'),t('how4')].map(x=>`<div class="why" style="margin:0">${esc(x)}</div>`).join('')}</div>
 <p class="muted small">先樣片後成片：免費本機 animatic 確認風格／角色／節奏，先至用自己 Key 出高清，慳額度。邊步開始花錢，介面會明示，預算守門喺 Key 中心。</p></div>
 <div class="card"><h2>🧪 你嘅製作配方</h2><p class="muted">${t('templatesNote')}</p>
 <div class="choice-grid">${C.TEMPLATES.map(tp=>`<button class="choice" data-template="${tp.id}"><span class="badge">${esc(tp.cat||'配方')}</span><strong>${esc(tp.zh)}</strong><span class="muted">${esc(tp.desc)} · 一鍵套用</span></button>`).join('')}
 ${store.get('templates',[]).map((tp,i)=>`<button class="choice" data-myrecipe="${i}"><span class="badge warm">自建配方</span><strong>${esc(tp.name)}</strong><span class="muted">一鍵套用</span></button>`).join('')}
 </div><p class="muted small">自建配方：去製作間「流程圖」頁保存參數模板，呢度即刻變成配方卡，只存你部裝置。</p></div>
 <div class="card"><h2>${t('myProjects')}</h2>
 ${projects.length?projects.map(p=>`<div class="shot"><div class="shot-head"><strong>${esc(p.title||p.idea||'未命名')}</strong>
 <span class="badge">${p.duration}${t('seconds')} · ${esc(p.ratio)} · ${esc(C.styleById(p.style).zh)}${p.sample?' · '+t('sampleTag'):''}</span></div>
 <p class="muted small">${esc(p.idea||'')}</p><div class="row">
 <button class="btn small" data-open="${p.id}">${t('open')}</button>
 <button class="btn small secondary" data-dup="${p.id}">${t('duplicate')}</button>
 <button class="btn small danger" data-del="${p.id}">${t('delete')}</button></div></div>`).join('')
 :`<p class="muted">${t('noProject')}</p>`}
 <div class="row" style="margin-top:14px"><label class="btn small secondary" style="cursor:pointer">${t('importProject')}
 <input type="file" id="importFile" accept="application/json" class="sr"></label></div></div>
 ${projects.length&&(Date.now()-store.get('lastBackup',0)>7*24*3600*1000)?
   '<div class="why">💾 備份提醒：超過 7 日未匯出項目 JSON（不含 Key），去「輸出」頁備份一次穩陣啲。</div>':''}
 ${adSlot()}`;
 bindAd();
 let hMode='wizard';
 $$('[data-hmode]').forEach(b=>b.onclick=()=>{hMode=b.dataset.hmode;
   $$('[data-hmode]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
 $('#hStart').onclick=()=>{draft=defaultDraft();
   const prompt=$('#hPrompt').value.trim(); if(prompt)draft.idea=prompt;
   if(hMode==='short-drama'){draft.purpose='short-drama';draft.ratio='9:16';draft.duration=60;}
   if(hMode==='image'){draft.output='分鏡包';}
   if(hMode==='video'){draft.route='local-first';}
   wizStep=prompt?3:0;nav('wizard');};
 $('#hSample').onclick=()=>{project=sampleProject();saveProject();studioTab='animate';nav('studio');toast('範例項目已開啟（標明範例，可隨意改）');};
 const hc=$('#hContinue'); if(hc)hc.onclick=()=>{project=JSON.parse(JSON.stringify(projects[0]));nav('studio');};
 $$('[data-template]').forEach(b=>b.onclick=()=>{const tp=C.TEMPLATES.find(x=>x.id===b.dataset.template);
   draft=Object.assign(defaultDraft(),JSON.parse(JSON.stringify(tp.patch)));wizStep=0;nav('wizard');
   toast('已套用模板參數：'+tp.zh);});
 $$('[data-myrecipe]').forEach(b=>b.onclick=()=>{const tp=store.get('templates',[])[Number(b.dataset.myrecipe)];
   draft=Object.assign(defaultDraft(),JSON.parse(JSON.stringify(tp.patch)));wizStep=0;nav('wizard');});
 $$('[data-open]').forEach(b=>b.onclick=()=>{project=JSON.parse(JSON.stringify(projects.find(p=>p.id===b.dataset.open)));nav('studio');});
 $$('[data-dup]').forEach(b=>b.onclick=()=>{const p=JSON.parse(JSON.stringify(projects.find(x=>x.id===b.dataset.dup)));
   p.id='p'+Date.now();p.title=(p.title||'')+'（複製）';projects.unshift(p);store.set('projects',projects);render();});
 $$('[data-del]').forEach(b=>b.onclick=()=>{if(confirm(t('delete')+'？')){projects=projects.filter(p=>p.id!==b.dataset.del);
   store.set('projects',projects);render();}});
 const imp=$('#importFile'); if(imp)imp.onchange=()=>{const f=imp.files[0];if(!f)return;
   f.text().then(txt=>{try{const p=JSON.parse(txt);p.id='p'+Date.now();project=Object.assign(defaultDraft(),C.stripSecrets(p));
     saveProject();nav('studio');toast(t('saved'));}catch(e){toast(t('error')+': JSON 格式唔啱');}});};
}

function sampleProject(){ const p=defaultDraft(); p.sample=true;p.title='怕水小鴨（範例）';
 p.idea='一隻怕水嘅小鴨，喺朋友陪伴下學識游水';p.audience='kids';p.style='picture-book';p.duration=30;p.ratio='16:9';
 p.characters=[{name:'小鴨阿黃',appearance:'圓身黃色小鴨、大眼睛',outfit:'紅色小圍巾',personality:'膽小但善良',locked:'黃色羽毛＋紅色圍巾不可變'}];
 p.assets=[{type:'scene',name:'池塘',appearance:'清晨池塘、荷葉、木橋',outfit:'',locked:'荷葉同木橋位置固定',personality:''},
           {type:'prop',name:'救生圈',appearance:'紅白相間救生圈',outfit:'',locked:'紅白條紋',personality:''}];
 const sc=C.generateScript(p); p.scenes=sc.scenes;
 p.scenes.forEach((s,i)=>{s.assetRefs=['@池塘']; if(i>=2)s.assetRefs.push('@救生圈');});
 return p; }

/* ---------- Wizard: one question at a time ---------- */
const WIZ=[
 {key:'audience',q:'qAudience',why:'qAudienceWhy',type:'choice',options:[
   ['kids','🧒 小朋友（大人陪同）','大字、少步驟，收起 Key 同發布'],['teen','🧑 青少年','綁卡付費前問家長'],
   ['adult','👤 成年人','完整功能'],['senior','👴 長者','特大字、朗讀、慢節奏'],
   ['sen','🌿 SEN 易讀','低刺激、專注、清楚步驟'],['church','⛪ 教會／青年團契','永不賣廣告']]},
 {key:'purpose',q:'qPurpose',why:'qPurposeWhy',type:'choice',options:[
   ['social','📱 社交短片','直版優先'],['short-drama','🎭 短劇','反轉、對白密'],['story','📖 故事／繪本','溫暖節奏'],
   ['teaching','🎓 教學','清楚講解'],['ad','🛍 產品廣告','快節奏賣點'],['church','⛪ 教會／信仰','莊重溫暖'],
   ['family','🏠 家庭紀念','俾家人睇'],['work','💼 工作匯報','專業簡潔']]},
 {key:'idea',q:'qIdea',why:'qIdeaWhy',type:'idea'},
 {key:'duration',q:'qDuration',why:'qDurationWhy',type:'duration'},
 {key:'format',q:'qFormat',why:'qFormatWhy',type:'format'},
 {key:'style',q:'qStyle',why:'qStyleWhy',type:'style'},
 {key:'mood',q:'qMood',why:'qMoodWhy',type:'choice',options:[
   ['warm','☀️ 溫暖治癒',''],['funny','😄 輕鬆搞笑',''],['exciting','⚡ 熱血刺激',''],
   ['calm','🍃 平靜安穩','低刺激'],['sad','🌧 感人催淚',''],['mystery','🔍 神秘懸疑','']]},
 {key:'characters',q:'qCharacters',why:'qCharactersWhy',type:'characters'},
 {key:'voiceLang',q:'qVoice',why:'qVoiceWhy',type:'choice',options:[
   ['yue','🗣 廣東話（預設）','香港用字字幕'],['cmn','🗣 普通話',''],['en','🗣 English',''],['none','🔇 無對白','畫面＋音樂']]},
 {key:'subtitle',q:'qSubtitle',why:'qSubtitleWhy',type:'choice',options:[
   ['zh-Hant','繁體中文字幕',''],['zh-Hans','简体中文字幕',''],['en','English subtitles',''],
   ['bilingual','雙語字幕','繁中＋英文'],['none','唔要字幕','']]},
 {key:'music',q:'qMusic',why:'qMusicWhy',type:'choice',options:[
   ['local','🎵 本機簡單配樂','免費，即時生成'],['upload','⬆️ 上載自己音樂','要用自己有權用嘅'],
   ['sfx','🔔 只加音效提示','分鏡標示'],['none','🔇 靜音','']]},
 {key:'route',q:'qRoute',why:'qRouteWhy',type:'choice',options:[
   ['local-agent','💻 本地 Agent（推薦・私隱優先）','Ollama／LM Studio／Jan／ComfyUI 等，完全本機唔上傳，唔使 Key'],
   ['local-first','🌱 先免費本機樣片','確認先用 Key 出高清，慳額度'],
   ['free-cloud','☁️ 免費雲端 Key','唔綁卡優先'],
   ['paid','💎 付費專業','費用自付，明示先用'],['handoff','🤝 外部平台接力','提示詞包交 Kling／Runway 等']]}
];
function wizValue(step){ if(step.key==='format')return draft.ratio; if(step.key==='characters')return null; return draft[step.key]; }
function renderWizard(){ const el=$('#view-wizard'); if(!draft)draft=defaultDraft();
 if(wizStep>=WIZ.length){renderPlan(el);return;}
 const step=WIZ[wizStep]; const pct=Math.round((wizStep)/WIZ.length*100);
 let body='';
 if(step.type==='choice'){ const cur=wizValue(step);
   body=`<div class="choice-grid" role="group" aria-label="${esc(t(step.q))}">`+step.options.map(o=>
   `<button class="choice" data-opt="${o[0]}" aria-pressed="${cur===o[0]}"><strong>${esc(o[1])}</strong><span class="muted">${esc(o[2])}</span></button>`).join('')+'</div>';
   if(step.key==='audience'&&draft.audience==='teen')body+=`<div class="why">⚠️ ${t('teenNote')}</div>`;
   if(step.key==='route')body+=`<div class="estimate">💰 邊步開始花錢？問卷、劇本、分鏡、關鍵幀、本機樣片全部免費。用付費 Key／外部平台逐鏡出高清嗰步先開始計費，會再明示。</div>`;
 }
 if(step.type==='idea'){ body=`<label class="field"><span>片名（可留空，自動用想法開頭）</span>
   <input type="text" id="wTitle" value="${esc(draft.title)}" placeholder="例如：怕水小鴨"></label>
   <label class="field"><span>故事想法（一句話或詳細大綱都得）</span>
   <textarea id="wIdea" placeholder="例如：一隻怕水嘅小鴨，喺朋友陪伴下學識游水">${esc(draft.idea)}</textarea></label>
   <div class="row">${['一隻怕水嘅小鴨學游水','小朋友第一次自己搭巴士去婆婆屋企','少年喺球場跌低再企返起身','一間小店老闆用一碗麵溫暖街坊'].map(s=>`<button class="btn small secondary" data-idea="${esc(s)}">${esc(s)}</button>`).join('')}</div>`; }
 if(step.type==='duration'){ const est=C.estimate(draft.duration);
   body=`<div class="choice-grid">${[15,30,60,120,300].map(d=>`<button class="choice" data-dur="${d}" aria-pressed="${draft.duration===d}">
     <strong>${d<60?d+' 秒':(d/60)+' 分鐘'}</strong><span class="muted">約 ${C.estimate(d).shots} 鏡 · ${C.estimate(d).effort}</span></button>`).join('')}
     <div class="choice"><strong>自訂秒數</strong><input type="number" id="wDurCustom" min="5" max="1800" value="${draft.duration}" aria-label="自訂時長秒數"></div></div>
     <div class="estimate" id="durEst">⏱ ${draft.duration} 秒 ≈ <strong>${est.shots} 鏡</strong>、${est.clips} 段外部片段、製作量「${est.effort}」。${esc(est.note)}</div>`; }
 if(step.type==='format'){ body=`<div class="choice-grid">${Object.keys(C.FORMATS).map(r=>`<button class="choice" data-ratio="${r}" aria-pressed="${draft.ratio===r}">
     <strong>${esc(C.FORMATS[r].label)}</strong><span class="muted">${r==='9:16'?'Reels／Shorts／抖音':r==='16:9'?'YouTube／電視':r==='1:1'?'社交帖文':'社交直版'}</span></button>`).join('')}</div>
     <div class="three">
     <label class="field"><span>解像度</span><select id="wRes">${['720p','1080p','4K'].map(r=>`<option ${draft.resolution===r?'selected':''}>${r}</option>`).join('')}</select></label>
     <label class="field"><span>幀率 fps</span><select id="wFps">${[12,24,30].map(f=>`<option ${draft.fps===f?'selected':''}>${f}</option>`).join('')}</select></label>
     <label class="field"><span>輸出</span><select id="wOut">${['MP4','WebM','GIF','分鏡包'].map(o=>`<option ${draft.output===o?'selected':''}>${o}</option>`).join('')}</select></label></div>
     <p class="muted small">12fps 有手繪定格感又慳製作量；24fps 係電影感標準；4K 屬進階，外部平台通常更貴。</p>`; }
 if(step.type==='style'){ body=`<div class="choice-grid">${C.STYLES.map(s=>`<button class="choice" data-style="${s.id}" aria-pressed="${draft.style===s.id}">
   <span class="swatches">${s.palette.map(c=>`<i style="background:${c}"></i>`).join('')}</span>
   <strong>${esc(s.zh)}</strong><span class="muted small">${esc(s.en)} · 畫風鎖定全片</span></button>`).join('')}</div>
   <div class="why">🔒 畫風鎖定：選定後每鏡提示詞自動帶入同一風格＋負面提示詞，角色先唔會逐鏡變樣。之後一句「全片改水彩風」就轉到。</div>`; }
 if(step.type==='characters'){ const ch=draft.characters[0]||{name:'',appearance:'',outfit:'',locked:'',personality:''};
   body=`<div class="two">
   <label class="field"><span>主角名稱</span><input type="text" id="wChName" value="${esc(ch.name)}"></label>
   <label class="field"><span>性格</span><input type="text" id="wChPer" value="${esc(ch.personality)}" placeholder="好奇、善良"></label>
   <label class="field"><span>外貌</span><input type="text" id="wChLook" value="${esc(ch.appearance)}" placeholder="短黑髮、圓眼"></label>
   <label class="field"><span>服裝</span><input type="text" id="wChOutfit" value="${esc(ch.outfit)}" placeholder="黃色外套"></label></div>
   <label class="field"><span>不可變特徵（鎖定，跨鏡一致關鍵）</span><input type="text" id="wChLocked" value="${esc(ch.locked)}" placeholder="短黑髮＋黃色外套不可變"></label>
   <label class="field"><span>${t('refImage')}</span><input type="file" id="wChRef" accept="image/*"></label>
   <p class="muted small">之後去資產庫可以加配角、場景、道具，用 @名稱 喺分鏡引用。</p>`; }
 el.innerHTML=`<div class="card">
  <div class="row" style="justify-content:space-between"><span class="badge">${t('wizStep',{a:wizStep+1,b:WIZ.length})}</span>
  <button class="btn small secondary" id="wRead">🔊 ${t('readAloud')}</button></div>
  <div class="progress" aria-hidden="true"><i style="width:${pct}%"></i></div>
  <h2 class="wiz-q">${t(step.q)}</h2>
  <details><summary>${t('wizWhy')}</summary><div class="why">${t(step.why)}</div></details>
  ${body}
  <div class="row" style="margin-top:20px;justify-content:space-between">
   <button class="btn secondary" id="wBack" ${wizStep===0?'disabled':''}>← ${t('wizBack')}</button>
   <button class="btn secondary" id="wSkip">${t('wizSkip')}</button>
   <button class="btn" id="wNext">${wizStep===WIZ.length-1?t('wizSummary'):t('wizNext')} →</button></div></div>`;
 const collect=()=>{ if(step.type==='idea'){draft.title=$('#wTitle').value.trim();draft.idea=$('#wIdea').value.trim();}
   if(step.type==='duration'){const v=Number($('#wDurCustom').value);if(v>=5)draft.duration=v;}
   if(step.type==='format'){draft.resolution=$('#wRes').value;draft.fps=Number($('#wFps').value);draft.output=$('#wOut').value;}
   if(step.type==='characters'){draft.characters[0]={name:$('#wChName').value.trim()||'主角',personality:$('#wChPer').value.trim(),
     appearance:$('#wChLook').value.trim(),outfit:$('#wChOutfit').value.trim(),locked:$('#wChLocked').value.trim(),
     refImage:(draft.characters[0]||{}).refImage||''};} };
 $$('#view-wizard [data-opt]').forEach(b=>b.onclick=()=>{draft[step.key]=b.dataset.opt;
   if(step.key==='audience'){draft.church=b.dataset.opt==='church';
     if(b.dataset.opt==='senior'){settings.font='xl';saveSettings();}
     if(b.dataset.opt==='sen'){settings.focus=true;settings.reduceMotion=true;saveSettings();}}
   render();});
 $$('#view-wizard [data-idea]').forEach(b=>b.onclick=()=>{$('#wIdea').value=b.dataset.idea;});
 $$('#view-wizard [data-dur]').forEach(b=>b.onclick=()=>{draft.duration=Number(b.dataset.dur);render();});
 const dc=$('#wDurCustom'); if(dc)dc.oninput=()=>{const v=Number(dc.value);if(v>=5){draft.duration=v;
   const est=C.estimate(v);$('#durEst').innerHTML=`⏱ ${v} 秒 ≈ <strong>${est.shots} 鏡</strong>、${est.clips} 段外部片段、製作量「${est.effort}」。${esc(est.note)}`;}};
 $$('#view-wizard [data-ratio]').forEach(b=>b.onclick=()=>{collect();draft.ratio=b.dataset.ratio;render();});
 $$('#view-wizard [data-style]').forEach(b=>b.onclick=()=>{draft.style=b.dataset.style;render();});
 const ref=$('#wChRef'); if(ref)ref.onchange=()=>{const f=ref.files[0];if(!f)return;
   const r=new FileReader();r.onload=()=>{draft.characters[0].refImage=r.result;toast('參考圖只存呢部裝置');};r.readAsDataURL(f);};
 $('#wRead').onclick=()=>readAloud(t(step.q)+'。'+t(step.why));
 $('#wBack').onclick=()=>{collect();wizStep--;render();};
 $('#wSkip').onclick=()=>{collect();wizStep++;render();};
 $('#wNext').onclick=()=>{collect();
   if(step.type==='idea'&&!draft.idea){toast('寫一句想法先，或者撳上面範例');$('#wIdea').focus();return;}
   wizStep++;render();};
}
/* Production plan confirmation (agent summary, editable per item) */
function renderPlan(el){ const est=C.estimate(draft.duration); const st=C.styleById(draft.style);
 const rows=[
  [t('planName'),`<input type="text" id="planTitle" value="${esc(draft.title||draft.idea.slice(0,24))}" aria-label="${t('planName')}">`],
  [t('planLogline'),esc(draft.idea||'（未填想法，會用預設故事）')],
  [t('planDuration'),`${draft.duration} ${t('seconds')}（製作量：${est.effort}）`],
  [t('planRatio'),`${draft.ratio} · ${draft.resolution} · ${draft.fps}fps · ${draft.output}`],
  [t('planSplit'),`自動拆鏡：每鏡約 ${est.avgShot} 秒，共 ${est.shots} ${t('shotsUnit')}（分鏡頁可逐鏡改）`],
  [t('planStyle'),`${st.zh}（${st.en}）· 畫風鎖定`],
  [t('planShots'),`${est.shots} ${t('shotsUnit')} / ${est.clips} ${t('clipsUnit')}`],
  [t('planCost'),'問卷→劇本→分鏡→關鍵幀→本機樣片：免費。用付費 Key／外部平台出高清先開始計費，會再明示。'],
  ['受眾／用途',`${draft.audience} / ${draft.purpose}${draft.church?' · 教會模式永不賣廣告':''}`],
  ['聲音／字幕',`${draft.voiceLang} / ${draft.subtitle} / 音樂：${draft.music}`],
  ['AI 路線',draft.route]];
 el.innerHTML=`<div class="card"><span class="badge">${t('wizSummary')}</span>
 <h2>${t('planTitle')}</h2><p class="muted">${t('planBody')}</p>
 <table class="plan">${rows.map(r=>`<tr><th>${esc(r[0])}</th><td>${r[1]}</td></tr>`).join('')}</table>
 <div class="row" style="margin-top:18px"><button class="btn secondary" id="planBack">← ${t('wizBack')}</button>
 <button class="btn secondary" id="planRead">🔊 ${t('readAloud')}</button>
 <button class="btn warm" id="planStart">🎬 ${t('wizStart')}</button></div></div>`;
 $('#planBack').onclick=()=>{wizStep=WIZ.length-1;render();};
 $('#planRead').onclick=()=>readAloud(rows.map(r=>r[0]).join('、'));
 $('#planStart').onclick=()=>{ draft.title=$('#planTitle').value.trim()||draft.title;
   project=JSON.parse(JSON.stringify(draft));
   const sc=C.generateScript(project); project.title=sc.title; project.scenes=sc.scenes;
   project.assets=project.assets||[];
   saveProject(); studioTab='script'; nav('studio');
   toast('已開工：劇本同分鏡草稿已生成，全部可改'); };
}

/* ---------- Studio ---------- */
function ensureProject(){ if(!project){ if(projects.length)project=JSON.parse(JSON.stringify(projects[0]));
  else {project=sampleProject();} } if(!project.scenes||!project.scenes.length){
  const sc=C.generateScript(project);project.scenes=sc.scenes;} if(!project.assets)project.assets=[]; }
function allAssets(){ ensureProject();
 return [...(project.characters||[]).map(c=>Object.assign({type:'character'},c)),...project.assets]; }
function renderStudio(){ ensureProject(); const el=$('#view-studio'); const p=project;
 const tabs=[['script',t('tabScript')],['assets',t('tabAssets')],['board',t('tabBoard')],['frames',t('tabFrames')],
  ['animate',t('tabAnimate')],['voice',t('tabVoice')],['export',t('tabExport')],['flow',t('tabFlow')]];
 el.innerHTML=`<div class="card" style="margin-top:0">
  <div class="shot-head"><h2 style="margin:0">${esc(p.title||'未命名動畫')}${p.sample?` <span class="badge warm">${t('sampleTag')}</span>`:''}</h2>
  <span class="badge">${p.duration}${t('seconds')} · ${esc(p.ratio)} · ${esc(C.styleById(p.style).zh)} · ${p.scenes.length} ${t('shotsUnit')}</span></div>
  <p class="muted small">${esc(p.idea||'')}</p>
  <div class="row"><label style="flex:1;min-width:220px"><span class="sr">${t('nlTitle')}</span>
   <input type="text" id="nlInput" placeholder="🪄 ${esc(t('nlPlaceholder'))}"></label>
   <button class="btn small" id="nlApply">${t('nlApply')}</button>
   <button class="btn small secondary" id="stSave">${t('save')}</button></div>
  <div id="nlResult" class="small" aria-live="polite"></div></div>
  <div class="tabs" role="tablist" aria-label="製作步驟">${tabs.map(tb=>
   `<button role="tab" data-tab="${tb[0]}" aria-selected="${studioTab===tb[0]}">${tb[1]}</button>`).join('')}</div>
  <div id="tabBody"></div>`;
 $$('#view-studio [data-tab]').forEach(b=>b.onclick=()=>{studioTab=b.dataset.tab;render();});
 $('#stSave').onclick=()=>{saveProject();toast(t('saved'));};
 $('#nlApply').onclick=applyNlEdit;
 $('#nlInput').addEventListener('keydown',e=>{if(e.key==='Enter')applyNlEdit();});
 ({script:tabScript,assets:tabAssets,board:tabBoard,frames:tabFrames,animate:tabAnimate,
   voice:tabVoice,export:tabExport,flow:tabFlow}[studioTab]||tabScript)($('#tabBody'));
}
function applyNlEdit(){ const cmd=$('#nlInput').value.trim(); if(!cmd)return;
 const r=C.parseEditCommand(cmd,project); const box=$('#nlResult');
 if(r.applied.length){ project=r.project; saveProject(); render();
   const b2=$('#nlResult'); if(b2)b2.innerHTML='✅ '+r.applied.map(esc).join('；'); toast('改稿已執行'); }
 else { const slot=keyForRole('writer');
   if(slot){ box.innerHTML='本機解析唔到，交 AI 編劇處理？';
     const btn=document.createElement('button');btn.className='btn small';btn.textContent='交 AI 編劇';
     btn.onclick=()=>aiRewrite(cmd);box.appendChild(btn); }
   else box.innerHTML='ℹ️ '+esc(r.unhandled); } }
async function aiRewrite(cmd){ const slot=keyForRole('writer'); if(!slot)return;
 const payload=JSON.stringify({title:project.title,idea:project.idea,style:project.style,
   characters:project.characters,scenes:project.scenes.map(s=>({index:s.index,action:s.action,dialogue:s.dialogue,seconds:s.seconds}))},null,1);
 confirmSend('改稿指令：'+cmd+'\n\n'+payload,async()=>{ toast(t('loading'));
  try{ const out=await aiChat(slot,'你係動畫編劇。按用戶指令修改項目，輸出 JSON：{scenes:[{index,action,dialogue,seconds}]}，只輸出 JSON。',
    '指令：'+cmd+'\n項目：'+payload);
   const m=out.match(/\{[\s\S]*\}/); if(!m)throw new Error('AI 回覆唔係 JSON');
   const j=JSON.parse(m[0]); (j.scenes||[]).forEach(ns=>{const sc=project.scenes[ns.index-1];
     if(sc){if(ns.action)sc.action=ns.action;if(ns.dialogue!=null)sc.dialogue=ns.dialogue;if(ns.seconds)sc.seconds=ns.seconds;}});
   let tt=0;project.scenes.forEach((s,i)=>{s.index=i+1;s.start=Math.round(tt*10)/10;tt+=Number(s.seconds||0);});
   saveProject();render();toast('AI 改稿完成，已保留可再手動改'); }
  catch(e){ toast(t('error')+': '+e.message+'（已保留原版）'); } }); }

function tabScript(el){ const p=project;
 el.innerHTML=`<div class="card"><h2>${t('scriptTitle')}</h2>
 <p class="muted small">${t('scriptLocal')} · ${t('scriptAINote')}</p>
 <div class="row"><button class="btn small secondary" id="scRegen">↻ 本機重新生成</button>
 <label>編劇 Agent <select id="scAgent"><option value="">自動</option>
 ${loadKeys().map((k,ki)=>k&&k.key?`<option value="${ki}">槽位 ${ki+1} · ${esc(k.provider)}</option>`:'').join('')}</select></label>
 <button class="btn small" id="scAI">✨ ${t('scriptAI')}</button>
 <button class="btn small secondary" id="scRead">🔊 ${t('readAloud')}</button>
 <label class="btn small secondary" style="cursor:pointer">⬆ 貼上／匯入劇本自動拆鏡
 <input type="file" id="scImport" accept=".txt,.md,.csv,text/plain,text/csv" class="sr"></label></div>
 <details><summary>貼上劇本文字自動拆鏡（識別角色／場景）</summary>
 <textarea id="scPaste" placeholder="每行一場，或用「場景：」「角色：」標記。CSV 可含 動作,對白 欄。"></textarea>
 <button class="btn small" id="scPasteBtn">自動拆鏡</button></details>
 ${p.scenes.map((s,i)=>`<div class="shot"><div class="shot-head">
   <strong>第 ${s.index} 場 · ${esc(s.beat)} · ${s.seconds}${t('seconds')}</strong>
   <span class="badge">${esc(s.shotSize)} · ${esc(s.camera)}</span></div>
   <label class="field"><span>動作／畫面（可用 @資產名 引用）</span>
   <textarea data-sc-action="${i}">${esc(s.action)}</textarea></label>
   <div class="two"><label class="field"><span>對白／旁白</span>
   <input type="text" data-sc-dia="${i}" value="${esc(s.dialogue)}"></label>
   <label class="field"><span>字幕</span>
   <input type="text" data-sc-sub="${i}" value="${esc(s.subtitle)}"></label></div></div>`).join('')}
 </div>`;
 const bind=(attr,fn)=>$$('#tabBody ['+attr+']').forEach(inp=>inp.onchange=()=>{fn(Number(inp.getAttribute(attr)),inp.value);saveProject();});
 bind('data-sc-action',(i,v)=>project.scenes[i].action=v);
 bind('data-sc-dia',(i,v)=>{project.scenes[i].dialogue=v;});
 bind('data-sc-sub',(i,v)=>project.scenes[i].subtitle=v);
 $('#scRegen').onclick=()=>{const sc=C.generateScript(project);project.scenes=sc.scenes;saveProject();render();};
 const autoSplit=(text,isCsv)=>{ const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
   if(!lines.length){toast('冇內容可拆');return;}
   const foundChars=new Set(),foundScenes=new Set(); let rows=[];
   if(isCsv){ rows=lines.slice(1).map(l=>{const c=l.split(',');return{action:(c[0]||'').replace(/^"|"$/g,''),dialogue:(c[1]||'').replace(/^"|"$/g,'')};}).filter(r=>r.action); }
   else rows=lines.map(l=>{ const m=l.match(/^(.{1,12})[：:]\s*(.+)$/);
     if(m&&/場景|地點/.test(m[1])){foundScenes.add(m[2].slice(0,20));return{action:'場景：'+m[2],dialogue:''};}
     if(m&&m[1].length<=6){foundChars.add(m[1]);return{action:m[1]+'講嘢',dialogue:m[2]};}
     return{action:l,dialogue:''};});
   if(!rows.length){toast('拆唔到鏡，請檢查格式');return;}
   const parts=C.splitShots(project.duration,Math.min(rows.length,60));
   project.scenes=rows.slice(0,60).map((r,i)=>({id:'s'+(i+1),index:i+1,seconds:parts[i].seconds,start:parts[i].start,
     beat:'匯入分場',shotSize:'中景',camera:'固定',cameraEn:'static',speed:'normal',action:r.action,
     dialogue:r.dialogue,subtitle:r.dialogue,sfx:'',assetRefs:[],lipSync:!!r.dialogue,versions:[]}));
   foundChars.forEach(name=>{if(!project.characters.some(c=>c.name===name))
     project.characters.push({name,appearance:'',outfit:'',personality:'',locked:''});});
   foundScenes.forEach(name=>{if(!project.assets.some(a=>a.name===name))
     project.assets.push({type:'scene',name,appearance:name,outfit:'',personality:'',locked:''});});
   saveProject();render();
   toast('已拆 '+project.scenes.length+' 鏡，識別角色 '+foundChars.size+' 個、場景 '+foundScenes.size+' 個（去資產庫補鎖定特徵）'); };
 $('#scPasteBtn').onclick=()=>autoSplit($('#scPaste').value,false);
 const scImp=$('#scImport'); if(scImp)scImp.onchange=()=>{const f=scImp.files[0];if(!f)return;
   f.text().then(txt=>autoSplit(txt,/\.csv$/i.test(f.name)));};
 $('#scRead').onclick=()=>readAloud(project.scenes.map(s=>s.dialogue).filter(Boolean).join('。'));
 $('#scAI').onclick=()=>{ const sel=$('#scAgent'); const chosen=sel&&sel.value!==''?loadKeys()[Number(sel.value)]:null;
   const slot=(chosen&&chosen.key)?chosen:keyForRole('writer');
   if(!slot){toast('未設定編劇 Key：去 AI Key 中心加，或者繼續用本機版（免費）');
     nav('keys'); return;}
   const payload=`片名：${project.title}\n想法：${project.idea}\n時長：${project.duration}秒\n受眾：${project.audience}\n主角：${JSON.stringify(project.characters)}\n現有分場：${project.scenes.map(s=>s.index+'. '+s.action+' / '+s.dialogue).join('\n')}`;
   confirmSend(payload,async()=>{toast(t('loading'));
     try{ const out=await aiChat(slot,'你係香港動畫編劇，用廣東話寫旁白對白、繁體中文字幕。輸出 JSON：{scenes:[{index,action,dialogue,subtitle}]}，只輸出 JSON。',payload);
       const m=out.match(/\{[\s\S]*\}/); if(!m)throw new Error('AI 回覆唔係 JSON');
       const j=JSON.parse(m[0]); (j.scenes||[]).forEach(ns=>{const sc=project.scenes[ns.index-1];
         if(sc){if(ns.action)sc.action=ns.action;if(ns.dialogue!=null)sc.dialogue=ns.dialogue;if(ns.subtitle!=null)sc.subtitle=ns.subtitle;}});
       logUsage({provider:slot.provider,task:'編劇',ok:true,estCost:slot.unitPrice||0});saveProject();render();toast('AI 編劇完成'); }
     catch(e){ logUsage({provider:slot.provider,task:'編劇',ok:false,estCost:0});
       const bak=keysForRole('writer').find(x=>x.k!==slot);
       toast(t('error')+': '+e.message+'（已保留本機版）'+(bak?'。有後備編劇 Agent（槽位 '+(bak.i+1)+'），可喺劇本頁揀佢再試，切換前留意可能收費':'')); } }); };
}

function assetCard(a,i,isChar){ const typeZh={character:'👤 角色',scene:'🏞 場景',prop:'🧸 道具'}[a.type]||a.type;
 return `<div class="shot"><div class="shot-head"><strong>${typeZh} @${esc(a.name)}</strong>
 ${isChar?'':'<button class="btn small danger" data-asset-del="'+i+'">'+t('delete')+'</button>'}</div>
 ${a.refImage?`<img class="frame-img" src="${a.refImage}" alt="${esc(a.name)} 參考圖" style="max-width:220px">`:''}
 <div class="two">
 <label class="field"><span>${t('assetName')}</span><input type="text" data-a-name="${i}" data-char="${isChar?1:0}" value="${esc(a.name)}"></label>
 <label class="field"><span>${t('assetLook')}</span><input type="text" data-a-look="${i}" data-char="${isChar?1:0}" value="${esc(a.appearance||'')}"></label>
 <label class="field"><span>${t('assetOutfit')}</span><input type="text" data-a-outfit="${i}" data-char="${isChar?1:0}" value="${esc(a.outfit||'')}"></label>
 <label class="field"><span>${t('assetPersonality')}</span><input type="text" data-a-per="${i}" data-char="${isChar?1:0}" value="${esc(a.personality||'')}"></label></div>
 <label class="field"><span>🔒 ${t('assetLocked')}</span><input type="text" data-a-locked="${i}" data-char="${isChar?1:0}" value="${esc(a.locked||'')}"></label>
 <label class="field"><span>${t('refImage')}</span><input type="file" accept="image/*" data-a-ref="${i}" data-char="${isChar?1:0}"></label></div>`; }
function tabAssets(el){ const p=project; const st=C.styleById(p.style);
 el.innerHTML=`<div class="card"><h2>${t('assetsTitle')}</h2><p class="muted">${t('assetsNote')}</p>
 <div class="why"><strong>Style Bible（畫風聖經）</strong><br>${esc(st.zh)}：${esc(st.prompt)}<br>
 <span class="small">負面提示詞：${esc(st.neg)}</span><br>
 <span class="small">一致性檢查清單：☐ 主角髮型／服裝每鏡相同 ☐ 鎖定特徵有帶入提示詞 ☐ 場景資產 @引用正確 ☐ 色板一致 ☐ 冇多餘手指／變形</span></div>
 <div class="row"><button class="btn small" id="addChar">${t('addCharacter')}</button>
 <button class="btn small secondary" id="addScene">${t('addScene')}</button>
 <button class="btn small secondary" id="addProp">${t('addProp')}</button></div>
 ${(p.characters||[]).map((c,i)=>assetCard(Object.assign({type:'character'},c),i,true)).join('')}
 ${p.assets.map((a,i)=>assetCard(a,i,false)).join('')}</div>`;
 const target=inp=>inp.dataset.char==='1'?project.characters[Number(inp.dataset.aName||inp.dataset.aLook||inp.dataset.aOutfit||inp.dataset.aPer||inp.dataset.aLocked||inp.dataset.aRef)]
   :project.assets[Number(inp.dataset.aName||inp.dataset.aLook||inp.dataset.aOutfit||inp.dataset.aPer||inp.dataset.aLocked||inp.dataset.aRef)];
 const bind=(attr,field)=>$$('#tabBody ['+attr+']').forEach(inp=>inp.onchange=()=>{target(inp)[field]=inp.value;saveProject();
   toast('資產已更新，所有鏡頭提示詞即時同步');});
 bind('data-a-name','name');bind('data-a-look','appearance');bind('data-a-outfit','outfit');
 bind('data-a-per','personality');bind('data-a-locked','locked');
 $$('#tabBody [data-a-ref]').forEach(inp=>inp.onchange=()=>{const f=inp.files[0];if(!f)return;
   const r=new FileReader();r.onload=()=>{target(inp).refImage=r.result;saveProject();render();};r.readAsDataURL(f);});
 $$('#tabBody [data-asset-del]').forEach(b=>b.onclick=()=>{project.assets.splice(Number(b.dataset.assetDel),1);saveProject();render();});
 $('#addChar').onclick=()=>{project.characters.push({name:'新角色'+(project.characters.length+1),appearance:'',outfit:'',personality:'',locked:''});saveProject();render();};
 $('#addScene').onclick=()=>{project.assets.push({type:'scene',name:'新場景'+(project.assets.length+1),appearance:'',outfit:'',personality:'',locked:''});saveProject();render();};
 $('#addProp').onclick=()=>{project.assets.push({type:'prop',name:'新道具'+(project.assets.length+1),appearance:'',outfit:'',personality:'',locked:''});saveProject();render();};
}

function tabBoard(el){ const p=project; const total=C.totalSeconds(p.scenes);
 const ok=Math.abs(total-p.duration)<0.15;
 el.innerHTML=`<div class="card"><h2>${t('boardTitle')}</h2><p class="muted">${t('boardNote')}</p>
 <div class="estimate">${t('totalTime')} <strong>${total}${t('seconds')}</strong> / ${t('targetTime')} ${p.duration}${t('seconds')}
 ${ok?'✅ 啱啱好':'⚠️ 未對齊，改逐鏡秒數或撳重新拆鏡'}</div>
 <div class="row"><button class="btn small" id="bdAdd">${t('addShot')}</button>
 <button class="btn small secondary" id="bdResplit">${t('resplit')}</button></div>
 ${p.scenes.map((s,i)=>{const pr=C.shotPrompt(p,s,allAssets());return `<div class="shot">
  <div class="shot-head"><strong>鏡 ${s.index} · ${esc(s.beat)} · ${s.start}s</strong>
  <span class="row"><button class="btn small secondary" data-up="${i}" aria-label="上移">↑</button>
  <button class="btn small secondary" data-down="${i}" aria-label="下移">↓</button>
  <button class="btn small danger" data-delshot="${i}">${t('delete')}</button></span></div>
  <div class="three">
  <label class="field"><span>秒數</span><input type="number" step="0.5" min="0.5" data-b-sec="${i}" value="${s.seconds}"></label>
  <label class="field"><span>景別</span><select data-b-size="${i}">${['大遠景','全景','中景','中近景','近景','特寫'].map(x=>`<option ${s.shotSize===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <label class="field"><span>運鏡</span><select data-b-cam="${i}">${['固定','推近','快速推近','拉遠','橫移','跟拍','環繞','升降'].map(x=>`<option ${s.camera===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <label class="field"><span>速度</span><select data-b-speed="${i}">${[['slow','慢'],['normal','正常'],['fast','快']].map(x=>`<option value="${x[0]}" ${s.speed===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></label>
  <label class="field"><span>資產引用（@名稱，空格分隔）</span><input type="text" data-b-refs="${i}" value="${esc((s.assetRefs||[]).join(' '))}" placeholder="@池塘 @救生圈"></label>
  <label class="field"><span>對口型</span><select data-b-lip="${i}"><option value="">唔需要</option><option value="1" ${s.lipSync?'selected':''}>需要（外部平台交接）</option></select></label></div>
  <div class="three">
  <label class="field"><span>預設動作標籤</span><select data-b-acttag="${i}">${['','行路','揮手','講嘢','跑','跳','坐低','指向前方','擁抱'].map(x=>`<option ${s.actionTag===x?'selected':''}>${x||'（自訂）'}</option>`).join('')}</select></label>
  <label class="field"><span>表情標籤</span><select data-b-expr="${i}">${['','開心','驚訝','傷心','嬲','諗緊嘢','堅定','害羞'].map(x=>`<option ${s.expression===x?'selected':''}>${x||'（無）'}</option>`).join('')}</select></label>
  <label class="field"><span>嘴形（lip-sync 表）</span><select data-b-mouth="${i}">${['','A 張口','E 咧嘴','I 微笑齒','O 圓口','U 嘟嘴','閉口'].map(x=>`<option ${s.mouth===x?'selected':''}>${x||'（無）'}</option>`).join('')}</select></label></div>
  <label class="field"><span>動作（可用 @資產名）</span><textarea data-b-action="${i}">${esc(s.action)}</textarea></label>
  <div class="two"><label class="field"><span>對白／旁白</span><input type="text" data-b-dia="${i}" value="${esc(s.dialogue)}"></label>
  <label class="field"><span>音效</span><input type="text" data-b-sfx="${i}" value="${esc(s.sfx||'')}"></label></div>
  ${settings.mode==='pro'?`<details><summary>${t('proOnly')}：提示詞全文</summary>
   <p class="small muted">生圖（英文）</p><pre class="prompt">${esc(pr.image)}</pre>
   <p class="small muted">影片（英文）</p><pre class="prompt">${esc(pr.video)}</pre>
   <p class="small muted">負面：${esc(pr.negative)}<br>首尾幀：${esc(pr.firstFrame)}</p></details>`
  :`<p class="small muted">${esc(pr.zh)}</p>`}
 </div>`;}).join('')}</div>`;
 const retime=()=>{let tt=0;project.scenes.forEach((s,i)=>{s.index=i+1;s.start=Math.round(tt*10)/10;tt+=Number(s.seconds||0);});};
 const bind=(attr,fn)=>$$('#tabBody ['+attr+']').forEach(inp=>inp.onchange=()=>{fn(Number(inp.getAttribute(attr)),inp.value);retime();saveProject();render();});
 bind('data-b-sec',(i,v)=>project.scenes[i].seconds=Math.max(0.5,Number(v)||1));
 bind('data-b-size',(i,v)=>project.scenes[i].shotSize=v);
 bind('data-b-cam',(i,v)=>project.scenes[i].camera=v);
 bind('data-b-speed',(i,v)=>project.scenes[i].speed=v);
 bind('data-b-refs',(i,v)=>project.scenes[i].assetRefs=v.split(/\s+/).filter(Boolean));
 bind('data-b-lip',(i,v)=>project.scenes[i].lipSync=!!v);
 bind('data-b-acttag',(i,v)=>project.scenes[i].actionTag=v);
 bind('data-b-expr',(i,v)=>project.scenes[i].expression=v);
 bind('data-b-mouth',(i,v)=>project.scenes[i].mouth=v);
 bind('data-b-action',(i,v)=>project.scenes[i].action=v);
 bind('data-b-dia',(i,v)=>{project.scenes[i].dialogue=v;project.scenes[i].subtitle=v;});
 bind('data-b-sfx',(i,v)=>project.scenes[i].sfx=v);
 $$('#tabBody [data-up]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.up);if(i>0){
   [project.scenes[i-1],project.scenes[i]]=[project.scenes[i],project.scenes[i-1]];retime();saveProject();render();}});
 $$('#tabBody [data-down]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.down);
   if(i<project.scenes.length-1){[project.scenes[i+1],project.scenes[i]]=[project.scenes[i],project.scenes[i+1]];retime();saveProject();render();}});
 $$('#tabBody [data-delshot]').forEach(b=>b.onclick=()=>{if(project.scenes.length<=1){toast('至少保留一鏡');return;}
   project.scenes.splice(Number(b.dataset.delshot),1);retime();saveProject();render();});
 $('#bdAdd').onclick=()=>{project.scenes.push({id:'s'+Date.now(),index:project.scenes.length+1,seconds:4,start:0,
   beat:'新鏡頭',shotSize:'中景',camera:'固定',cameraEn:'static',speed:'normal',action:'新動作',dialogue:'',subtitle:'',sfx:'',assetRefs:[],lipSync:false,versions:[]});
   retime();saveProject();render();};
 $('#bdResplit').onclick=()=>{const parts=C.splitShots(project.duration,project.scenes.length);
   project.scenes.forEach((s,i)=>{s.seconds=parts[i].seconds;s.start=parts[i].start;});saveProject();render();toast('已按目標時長重新拆鏡');};
}

/* ---------- Keyframe canvas painting (illustration style, honest) ---------- */
function seedRand(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=> (s=s*16807%2147483647)/2147483647;}
function drawFrame(ctx,w,h,p,scene,progress){
 const st=C.styleById(p.style);const pal=st.palette;const rnd=seedRand((scene.index*997)+(p.title||'').length*131+7);
 const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,pal[3]);sky.addColorStop(.65,pal[2]);sky.addColorStop(1,pal[1]);
 ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 // sun / moon
 ctx.fillStyle=pal[1];ctx.beginPath();ctx.arc(w*.8,h*.2,Math.min(w,h)*.09,0,7);ctx.fill();
 // distant hills (parallax layer)
 const par=progress?progress*18:0;
 ctx.fillStyle=pal[0]+'99';ctx.beginPath();ctx.moveTo(0,h*.68);
 for(let x=0;x<=w;x+=w/8)ctx.lineTo(x,h*.68-Math.sin((x+par)/w*6+scene.index)*h*.06);
 ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
 // ground
 ctx.fillStyle=pal[0];ctx.fillRect(0,h*.78,w,h*.22);
 // trees / buildings silhouettes
 for(let i=0;i<6;i++){const x=(rnd()*w+par*(i%2?1.6:.8))%w;const th=h*(.14+rnd()*.16);
   ctx.fillStyle=pal[0];ctx.fillRect(x,h*.78-th,Math.max(6,w*.012),th);
   ctx.beginPath();ctx.arc(x+4,h*.78-th,Math.min(w,h)*(.035+rnd()*.03),0,7);ctx.fill();}
 // path
 ctx.fillStyle=pal[2]+'cc';ctx.beginPath();ctx.moveTo(w*.42,h);ctx.lineTo(w*.52,h*.78);ctx.lineTo(w*.6,h*.78);ctx.lineTo(w*.72,h);ctx.fill();
 // hero character (simple, consistent colours from outfit keywords)
 const outfit=(p.characters[0]&&p.characters[0].outfit)||'';
 const bodyCol=/紅/.test(outfit)?'#e63946':/黃/.test(outfit)?'#f4b400':/藍/.test(outfit)?'#4361ee':/綠/.test(outfit)?'#2a9d8f':pal[1];
 const cx=w*(.38+scene.index*.03% .25)+(progress?Math.sin(progress*Math.PI)*w*.05:0);
 const baseY=h*.86;const s=Math.min(w,h)/340;const bob=progress?Math.abs(Math.sin(progress*Math.PI*4))*6*s:0;
 ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(cx,baseY+4*s,34*s,8*s,0,0,7);ctx.fill();
 ctx.fillStyle=bodyCol; // body
 ctx.beginPath();ctx.ellipse(cx,baseY-52*s-bob,30*s,42*s,0,0,7);ctx.fill();
 ctx.fillStyle='#f2c9a0';ctx.beginPath();ctx.arc(cx,baseY-112*s-bob,26*s,0,7);ctx.fill(); // head
 ctx.fillStyle='#2b2b3a';ctx.beginPath();ctx.arc(cx,baseY-122*s-bob,27*s,Math.PI,0);ctx.fill(); // hair
 ctx.fillStyle='#2b2b3a';ctx.beginPath();ctx.arc(cx-9*s,baseY-110*s-bob,3.2*s,0,7);ctx.arc(cx+9*s,baseY-110*s-bob,3.2*s,0,7);ctx.fill();
 ctx.strokeStyle='#2b2b3a';ctx.lineWidth=3*s;ctx.beginPath();ctx.arc(cx,baseY-102*s-bob,9*s,.15*Math.PI,.85*Math.PI);ctx.stroke();
 const wave=progress?Math.sin(progress*Math.PI*6)*.5:0;
 ctx.strokeStyle=bodyCol;ctx.lineWidth=13*s;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(cx-26*s,baseY-72*s-bob);ctx.lineTo(cx-48*s,baseY-40*s-bob);ctx.stroke();
 ctx.beginPath();ctx.moveTo(cx+26*s,baseY-72*s-bob);ctx.lineTo(cx+48*s,baseY-(86+wave*22)*s-bob);ctx.stroke();
 // style texture hints
 if(p.style==='pixel'){ctx.fillStyle='rgba(255,255,255,.08)';
   for(let x=0;x<w;x+=16)for(let y=0;y<h;y+=16)if((x+y)%32===0)ctx.fillRect(x,y,8,8);}
 if(p.style==='watercolour'){ctx.fillStyle='rgba(255,255,255,.14)';
   for(let i=0;i<26;i++){ctx.beginPath();ctx.arc(rnd()*w,rnd()*h,20+rnd()*50,0,7);ctx.fill();}}
 // scene label ribbon (not burned subtitle; small slate)
 ctx.fillStyle='rgba(20,20,40,.55)';ctx.fillRect(14,14,Math.min(w-28,240),34);
 ctx.fillStyle='#fff';ctx.font='bold '+Math.max(14,Math.min(w,h)*.032)+'px sans-serif';
 ctx.fillText('鏡 '+scene.index+' · '+scene.beat,24,37);
}
function frameDataUrl(p,scene){ const f=C.FORMATS[p.ratio]||C.FORMATS['16:9'];
 const scale=p.resolution==='720p'?.75:1; const cv=document.createElement('canvas');
 cv.width=Math.round(f.w*scale);cv.height=Math.round(f.h*scale);
 drawFrame(cv.getContext('2d'),cv.width,cv.height,p,scene,0);
 return cv.toDataURL('image/png'); }
function tabFrames(el){ const p=project;
 el.innerHTML=`<div class="card"><h2>${t('framesTitle')}</h2><p class="muted">${t('framesNote')}</p>
 <div class="row"><button class="btn small" id="frAll">${t('genAllFrames')}</button>
 <span class="badge warm">先樣片後成片：呢步免費；AI 生圖／外部高清先用額度</span></div>
 <div class="frame-grid" style="margin-top:16px">${p.scenes.map((s,i)=>`<div class="shot" style="margin:0">
  ${s.frame?`<img class="frame-img" src="${s.frame}" alt="鏡 ${s.index} 關鍵幀">`
    :`<div class="why" style="text-align:center;padding:34px 10px">未生成<br><span class="muted small">撳下面生成（本機免費）</span></div>`}
  <p><strong>鏡 ${s.index}</strong> · ${esc(s.beat)} · ${s.seconds}${t('seconds')}
  ${s.frameSource?`<span class="badge">${esc(s.frameSource)}</span>`:''}
  ${(s.versions&&s.versions.length)?`<span class="badge">${t('versions')} ${s.versions.length}</span>`:''}</p>
  <div class="row">
   <button class="btn small" data-fr-gen="${i}">${s.frame?t('retake'):'生成'}</button>
   <button class="btn small secondary" data-fr-ai="${i}">${t('genFrameAI')}</button>
   <label class="btn small secondary" style="cursor:pointer">${t('uploadFrame')}
   <input type="file" accept="image/*" class="sr" data-fr-up="${i}"></label>
   ${(s.versions&&s.versions.length)?`<button class="btn small secondary" data-fr-ab="${i}">A/B 比較</button>`:''}
  </div>
  <label class="field"><span>呢鏡用邊個生圖 Agent</span><select data-fr-agent="${i}">
   <option value="">自動（第一個生圖槽）</option>
   ${loadKeys().map((k,ki)=>k&&k.key?`<option value="${ki}" ${s.imageSlot===ki?'selected':''}>槽位 ${ki+1} · ${esc(k.provider)} · ${esc(k.role)}</option>`:'').join('')}
   </select></label>
  <label class="field"><span>QC 檢查（自己逐鏡驗）</span><select data-fr-review="${i}">
   ${[['pending','待檢'],['approved','通過'],['revise','要改']].map(o=>`<option value="${o[0]}" ${s.review===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></label>
  <label class="field"><span>QC 備註</span><input type="text" data-fr-comment="${i}" value="${esc(s.reviewComment||'')}" placeholder="例如：主角大啲、背景光啲"></label>
 </div>`).join('')}</div></div>`;
 const snapshot=(s)=>{s.versions=s.versions||[];if(s.frame)s.versions.push({frame:s.frame,source:s.frameSource||'',at:new Date().toISOString()});
   if(s.versions.length>6)s.versions.shift();};
 $('#frAll').onclick=()=>{p.scenes.forEach(s=>{snapshot(s);s.frame=frameDataUrl(p,s);s.frameSource='本機 Canvas';});
   saveProject();render();toast('全部關鍵幀已本機生成（免費）');};
 $$('#tabBody [data-fr-gen]').forEach(b=>b.onclick=()=>{const s=p.scenes[Number(b.dataset.frGen)];
   snapshot(s);s.frame=frameDataUrl(p,s);s.frameSource='本機 Canvas（局部重拍）';saveProject();render();});
 $$('#tabBody [data-fr-up]').forEach(inp=>inp.onchange=()=>{const f=inp.files[0];if(!f)return;
   const s=p.scenes[Number(inp.dataset.frUp)];const r=new FileReader();
   r.onload=()=>{snapshot(s);s.frame=r.result;s.frameSource='自己上載';saveProject();render();};r.readAsDataURL(f);});
 $$('#tabBody [data-fr-ai]').forEach(b=>b.onclick=async()=>{const i=Number(b.dataset.frAi);const s=p.scenes[i];
   const chosen=loadKeys()[s.imageSlot]; const slot=(chosen&&chosen.key)?chosen:keyForRole('image');
   if(!slot){toast('未設定生圖 Key：去 AI Key 中心加，或用本機／上載圖（免費）');return;}
   const pr=C.shotPrompt(p,s,allAssets());
   confirmSend(pr.image,async()=>{toast(t('loading')+'（呢步用你供應商額度）');
     try{const url=await aiImage(slot,pr.image,p.ratio==='9:16'?'1024x1536':'1536x1024');
       logUsage({provider:slot.provider,task:'生圖',shot:s.index,ok:true,estCost:slot.unitPrice||0});snapshot(s);s.frame=url;s.frameSource='AI 生圖';saveProject();render();toast('AI 關鍵幀完成');}
     catch(e){logUsage({provider:slot.provider,task:'生圖',shot:s.index,ok:false,estCost:0});
       const bak=keysForRole('image').find(x=>x.k!==slot);
       toast(t('error')+': '+e.message+'（已保留本機圖）'+(bak?'。有後備生圖 Agent（槽位 '+(bak.i+1)+'），可喺呢鏡揀佢再試':''));}});});
 $$('#tabBody [data-fr-ab]').forEach(b=>b.onclick=()=>{const s=p.scenes[Number(b.dataset.frAb)];
   const prev=s.versions[s.versions.length-1];
   modal(`<h2>鏡 ${s.index} A/B 版本比較</h2><div class="two">
   <div><p><strong>A（上一版）</strong> ${esc(prev.source||'')}</p><img class="frame-img" src="${prev.frame}" alt="A 版"></div>
   <div><p><strong>B（現行）</strong> ${esc(s.frameSource||'')}</p><img class="frame-img" src="${s.frame}" alt="B 版"></div></div>
   <div class="row" style="margin-top:14px"><button class="btn small secondary" id="abUseA">用返 A 版</button>
   <button class="btn small" id="abKeepB">保留 B 版</button></div>`);
   $('#abKeepB').onclick=closeModal;
   $('#abUseA').onclick=()=>{const cur={frame:s.frame,source:s.frameSource,at:new Date().toISOString()};
     s.frame=prev.frame;s.frameSource=prev.source;s.versions.push(cur);saveProject();closeModal();render();};});
 $$('#tabBody [data-fr-agent]').forEach(sel=>sel.onchange=()=>{const s=p.scenes[Number(sel.dataset.frAgent)];
   s.imageSlot=sel.value===''?undefined:Number(sel.value);saveProject();toast('呢鏡 Agent 已揀定');});
 $$('#tabBody [data-fr-review]').forEach(sel=>sel.onchange=()=>{const s=p.scenes[Number(sel.dataset.frReview)];
   s.review=sel.value;s.reviewAt=new Date().toISOString();saveProject();toast('QC 狀態已記錄（本機）');});
 $$('#tabBody [data-fr-comment]').forEach(inp=>inp.onchange=()=>{p.scenes[Number(inp.dataset.frComment)].reviewComment=inp.value;saveProject();});
}

/* ---------- Animatic player + render ---------- */
let player={playing:false,start:0,raf:0,recorder:null};
function stageSize(p){const f=C.FORMATS[p.ratio]||C.FORMATS['16:9'];
 const scale=p.resolution==='4K'?1.5:p.resolution==='720p'?.75:1;
 return {w:Math.round(f.w*scale),h:Math.round(f.h*scale)};}
function drawStageAt(ctx,w,h,p,time){
 let acc=0,scene=p.scenes[0],local=0;
 for(const s of p.scenes){ if(time<acc+Number(s.seconds)){scene=s;local=time-acc;break;} acc+=Number(s.seconds);scene=s;local=Number(s.seconds);}
 const prog=C.clamp(local/Number(scene.seconds||1),0,1);
 const speedMul=scene.speed==='slow'?.5:scene.speed==='fast'?1.8:1;
 const eased=prog*speedMul;
 ctx.save();
 // camera move
 let scale=1,tx=0,ty=0;
 if(/推近/.test(scene.camera))scale=1+.16*eased;
 else if(/拉遠/.test(scene.camera))scale=1.16-.16*eased;
 else if(/橫移|跟拍/.test(scene.camera))tx=-w*.05*eased;
 else if(/環繞/.test(scene.camera)){tx=Math.sin(eased*Math.PI)*w*.03;scale=1+.06*eased;}
 else if(/升降/.test(scene.camera))ty=h*.04*eased;
 ctx.translate(w/2+tx,h/2+ty);ctx.scale(scale,scale);ctx.translate(-w/2,-h/2);
 if(scene.frame&&scene._img&&scene._img.complete&&scene._img.naturalWidth){
   ctx.drawImage(scene._img,0,0,w,h);
   // subtle parallax light sweep
   ctx.fillStyle='rgba(255,255,255,'+(0.05+0.04*Math.sin(prog*Math.PI))+')';ctx.fillRect(0,0,w,h);
 } else drawFrame(ctx,w,h,p,scene,settings.reduceMotion?0:prog);
 ctx.restore();
 // fade transition at edges
 const fade=Math.min(prog,1-prog);
 if(fade<.12&&!settings.reduceMotion){ctx.fillStyle='rgba(10,10,25,'+(0.55*(1-fade/.12))+')';ctx.fillRect(0,0,w,h);}
 // subtitle burn-in for preview/render
 const sub=(scene.subtitle||scene.dialogue||'').trim();
 if(sub&&p.subtitle!=='none'){ ctx.font='bold '+Math.max(18,h*.042)+'px sans-serif';ctx.textAlign='center';
   const tw=ctx.measureText(sub).width;const bw=Math.min(w-24,tw+36);
   ctx.fillStyle='rgba(0,0,0,.62)';const bx=(w-bw)/2,by=h-Math.max(56,h*.11);
   ctx.beginPath();ctx.roundRect?ctx.roundRect(bx,by,bw,Math.max(40,h*.07),12):ctx.rect(bx,by,bw,Math.max(40,h*.07));ctx.fill();
   ctx.fillStyle='#fff';ctx.fillText(sub,w/2,by+Math.max(28,h*.048),bw-20); ctx.textAlign='left'; }
 return scene;
}
function preloadFrames(p){p.scenes.forEach(s=>{if(s.frame&&!s._img){const im=new Image();im.src=s.frame;s._img=im;}});}
function tabAnimate(el){ const p=project; preloadFrames(p);
 const {w,h}=stageSize(p); const total=C.totalSeconds(p.scenes);
 const routeFor=s=>{ if(s.lipSync)return['Kling／Veo','需要對口型：揀支援原生對白／口型嘅平台，附對白音檔'];
   if(/快速|跟拍|環繞/.test(s.camera))return['Kling','大動作／運鏡幅度大，人物較穩'];
   if((s.assetRefs||[]).length>=2)return['Vidu','多主體／多資產一致、首尾幀'];
   if(p.ratio==='9:16'&&p.duration<=30)return['PixVerse','快速社交、多比例'];
   if(/近景|特寫/.test(s.shotSize))return['海螺 Hailuo','表情細節／產品參考'];
   if(p.route==='local-agent')return['通義萬相 Wan（本地）','本地運行、長片段；硬件要求高'];
   return['Runway／Luma','通用運鏡同角色參考']; };
 el.innerHTML=`<div class="card"><h2>${t('animateTitle')}</h2><p class="muted">${t('animateNote')}</p>
 <canvas class="stage" id="stage" width="${w}" height="${h}" aria-label="動畫樣片預覽"></canvas>
 <div class="row" style="margin-top:14px">
 <button class="btn" id="anPlay">▶ ${t('play')}（${total}${t('seconds')}）</button>
 <button class="btn secondary" id="anStop">⏸ ${t('pause')}</button>
 <label><input type="checkbox" id="anMusic" ${p.music==='local'?'checked':''}> 🎵 ${t('musicOn')}</label>
 <button class="btn warm" id="anRender">⬇ ${t('render')}</button></div>
 <p class="muted small">${t('renderNote')} 渲染會即時播放全片一次（${total} 秒），請唔好切走分頁。</p>
 <div id="anStatus" class="small" aria-live="polite"></div></div>
 <div class="card"><h2>${t('handoffTitle')}</h2><p class="muted">${t('handoffNote')}</p>
 <div class="why">⚠️ 商用授權／水印：每個平台免費版條款唔同，上載發布前去官網確認商用權、水印同地區支援；唔好用規避方法。逐鏡推薦唔綁死單一模型。</div>
 <table class="plan"><tr><th>鏡</th><th>推薦平台</th><th>理由</th><th>首尾幀／對口型</th></tr>
 ${p.scenes.map(s=>{const r=routeFor(s);return `<tr><td>${s.index}</td><td><strong>${esc(r[0])}</strong></td>
 <td>${esc(r[1])}</td><td>首幀=本鏡關鍵幀；尾幀=下一鏡關鍵幀${s.lipSync?'；<strong>需要對口型</strong>，附對白音檔':''}</td></tr>`;}).join('')}</table>
 <details><summary>本地路線說明（ComfyUI + AnimateDiff／Wan／ToonCrafter）</summary>
 <p class="small">ComfyUI（GPL-3.0）節點流程＋AnimateDiff（Apache-2.0）做動畫插幀；Wan（Apache-2.0）本地圖生影片／首尾幀，顯卡同記憶體要求高；ToonCrafter 程式碼 Apache-2.0，但公開 checkpoint 有非商業限制，商用前必須查清授權。本地路線完全唔上傳，適合私隱敏感內容。</p></details>
 <div class="row"><button class="btn small" id="anPack">⬇ 下載逐鏡交接包 TXT</button>
 <button class="btn small secondary" id="anCsv">⬇ ${t('dlCsv')}</button></div></div>`;
 const cv=$('#stage'),ctx=cv.getContext('2d');
 drawStageAt(ctx,w,h,p,0);
 let audioCtx=null,musicNodes=[];
 function startMusic(dest){ try{ audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
   const out=audioCtx.createGain();out.gain.value=.12;out.connect(audioCtx.destination);
   if(dest)out.connect(dest);
   const notes=[261.6,329.6,392,523.3,392,329.6];let i=0;
   const tick=()=>{ if(!player.playing)return; const o=audioCtx.createOscillator(),g=audioCtx.createGain();
     o.type='sine';o.frequency.value=notes[i++%notes.length];
     g.gain.setValueAtTime(.9,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.01,audioCtx.currentTime+.9);
     o.connect(g);g.connect(out);o.start();o.stop(audioCtx.currentTime+1);
     musicNodes.push(setTimeout(tick,620)); }; tick(); }catch(e){} }
 function stopMusic(){musicNodes.forEach(clearTimeout);musicNodes=[];}
 function play(destStream,onDone){ if(player.playing)return; player.playing=true;
   const t0=performance.now();
   if($('#anMusic').checked)startMusic(destStream);
   const frame=now=>{ if(!player.playing)return; const time=(now-t0)/1000;
     if(time>=total){drawStageAt(ctx,w,h,p,total-.01);player.playing=false;stopMusic();
       $('#anStatus').textContent='✅ 樣片播放完成。確認風格／角色／節奏啱，先至用 Key 出高清。';
       if(onDone)onDone();return;}
     drawStageAt(ctx,w,h,p,time);
     $('#anStatus').textContent='播放中 '+time.toFixed(1)+' / '+total+' 秒';
     player.raf=requestAnimationFrame(frame); };
   player.raf=requestAnimationFrame(frame); }
 $('#anPlay').onclick=()=>play(null,null);
 $('#anStop').onclick=()=>{player.playing=false;cancelAnimationFrame(player.raf);stopMusic();};
 $('#anRender').onclick=()=>{ if(player.playing){toast('播放緊，請等佢播完');return;}
   if(!window.MediaRecorder||!cv.captureStream){toast('呢個瀏覽器唔支援 MediaRecorder 渲染，請改用 Chrome／Edge，或匯出分鏡包');return;}
   const stream=cv.captureStream(p.fps||24); let audioDest=null;
   try{ audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
     audioDest=audioCtx.createMediaStreamDestination();
     audioDest.stream.getAudioTracks().forEach(tr=>stream.addTrack(tr)); }catch(e){}
   const mime=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm']
     .find(m=>{try{return MediaRecorder.isTypeSupported(m);}catch(e){return false;}});
   if(!mime){toast('瀏覽器唔支援可用影片格式，請匯出分鏡包接力');return;}
   const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6000000});
   const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   rec.onstop=()=>{const ext=mime.includes('mp4')?'mp4':'webm';
     download((p.title||'anistage')+'.'+ext,new Blob(chunks,{type:mime}));
     toast('影片已下載（'+ext.toUpperCase()+'，瀏覽器支援格式）');};
   rec.start(250); $('#anStatus').textContent='渲染中…即時播放全片，請唔好切走分頁';
   play(audioDest,()=>setTimeout(()=>{try{rec.stop();}catch(e){}},350)); };
 $('#anPack').onclick=()=>downloadText((p.title||'anistage')+'-handoff.txt',handoffText(p));
 $('#anCsv').onclick=()=>downloadText((p.title||'anistage')+'-storyboard.csv',C.buildCsv(p.scenes,p,allAssets()),'text/csv;charset=utf-8');
}
function handoffText(p){ const lines=[`逐幀工坊 AniStage Studio — 逐鏡交接包`,`片名：${p.title}`,`時長：${p.duration}s 格式：${p.ratio} ${p.resolution} ${p.fps}fps 風格：${C.styleById(p.style).zh}`,''];
 p.scenes.forEach(s=>{const pr=C.shotPrompt(p,s,allAssets());
  lines.push(`--- 鏡 ${s.index}（${s.seconds}s，${s.shotSize}，${s.camera}，速度 ${s.speed}）---`,
   '動作：'+C.expandRefs(s.action,allAssets()),'對白：'+(s.dialogue||'（無）'),'音效：'+(s.sfx||''),
   s.lipSync?'對口型：需要（附對白音檔，揀支援口型嘅平台）':'',
   '首尾幀：'+pr.firstFrame,'[Image prompt] '+pr.image,'[Video prompt] '+pr.video,
   '[Negative] '+pr.negative,'[中文] '+pr.zh,'');});
 lines.push('本地路線：ComfyUI(GPL-3.0)+AnimateDiff(Apache-2.0) / Wan(Apache-2.0,硬件要求高) / ToonCrafter(程式碼Apache-2.0，公開checkpoint有非商業限制，商用查授權)。',
  '商用前確認平台授權、水印同地區支援。');
 return lines.filter(x=>x!=='').join('\n'); }

/* ---------- Voice, export, flow ---------- */
function tabVoice(el){ const p=project; let t=0;
 el.innerHTML=`<div class="card"><h2>${t('voiceTitle')}</h2><p class="muted">${t('ttsNote')}</p>
 <div class="row"><button class="btn" id="voPlay">🔊 ${t('ttsPlay')}</button>
 <button class="btn secondary" id="voStop">${t('stopRead')}</button>
 <button class="btn secondary" id="voSrt">⬇ ${t('dlSrt')}</button></div>
 <div class="timeline">${p.scenes.map(s=>{const start=t;t+=Number(s.seconds);
   return `<div><strong>${start.toFixed(1)}–${t.toFixed(1)}s · 鏡 ${s.index}</strong><br>${esc(s.subtitle||s.dialogue||'（無字幕）')}
   <span class="muted small">音效：${esc(s.sfx||'—')}</span></div>`;}).join('')}</div>
 <label class="field"><span>${t('uploadMusic')}（只存本機，渲染時混入要瀏覽器支援）</span>
 <input type="file" id="voMusic" accept="audio/*"></label>
 <p class="muted small">旁白 Key 槽位可接 OpenAI 相容 TTS 服務（喺 Key 中心設定角色=旁白）；未接通前用瀏覽器語音預覽，唔扮已生成專業配音。</p></div>`;
 $('#voPlay').onclick=()=>readAloud(p.scenes.map(s=>s.dialogue).filter(Boolean).join('。'));
 $('#voStop').onclick=()=>{try{speechSynthesis.cancel();}catch(e){}};
 $('#voSrt').onclick=()=>downloadText((p.title||'anistage')+'.srt',C.buildSrt(p.scenes));
 $('#voMusic').onchange=e=>{const f=e.target.files[0];if(f)toast('已揀音樂：'+f.name+'（本機檔案，唔上傳）');};
}
/* minimal store-only ZIP for PNG sequence / review pack */
function zipStore(files){ const enc=new TextEncoder();let offset=0;const parts=[],central=[];
 const crcTable=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;crcTable[n]=c;}
 const crc32=buf=>{let c=0xFFFFFFFF;for(let i=0;i<buf.length;i++)c=crcTable[(c^buf[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;};
 files.forEach(f=>{const name=enc.encode(f.name);const data=f.data;const crc=crc32(data);
   const head=new DataView(new ArrayBuffer(30));
   head.setUint32(0,0x04034b50,true);head.setUint16(4,20,true);head.setUint16(6,0x0800,true);
   head.setUint32(14,crc,true);head.setUint32(18,data.length,true);head.setUint32(22,data.length,true);
   head.setUint16(26,name.length,true);
   parts.push(new Uint8Array(head.buffer),name,data);
   const cen=new DataView(new ArrayBuffer(46));
   cen.setUint32(0,0x02014b50,true);cen.setUint16(4,20,true);cen.setUint16(6,20,true);cen.setUint16(8,0x0800,true);
   cen.setUint32(16,crc,true);cen.setUint32(20,data.length,true);cen.setUint32(24,data.length,true);
   cen.setUint16(28,name.length,true);cen.setUint32(42,offset,true);
   central.push(new Uint8Array(cen.buffer),name);
   offset+=30+name.length+data.length;});
 const cenSize=central.reduce((a,c)=>a+c.length,0);
 const end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);
 end.setUint32(12,cenSize,true);end.setUint32(16,offset,true);
 return new Blob([...parts,...central,new Uint8Array(end.buffer)],{type:'application/zip'}); }
function dataUrlBytes(u){const b=atob(u.split(',')[1]);const arr=new Uint8Array(b.length);
 for(let i=0;i<b.length;i++)arr[i]=b.charCodeAt(i);return arr;}
function pitchDeckHtml(p){ const st=C.styleById(p.style);const est=C.estimate(p.duration);
 return `<!DOCTYPE html><html lang="zh-Hant-HK"><head><meta charset="utf-8"><title>${esc(p.title)} 製作簡報</title>
 <style>body{font-family:sans-serif;max-width:900px;margin:32px auto;padding:0 20px;line-height:1.7;color:#1b1f4b}
 h1{font-size:2em}.shot{border:1px solid #ccc;border-radius:14px;padding:16px;margin:14px 0;page-break-inside:avoid}
 img{max-width:100%;border-radius:10px}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:8px 12px;text-align:left}
 @media print{button{display:none}}</style></head><body>
 <h1>${esc(p.title||'未命名動畫')}</h1><p>${esc(p.idea||'')}</p>
 <table><tr><th>時長</th><td>${p.duration} 秒（${est.shots} 鏡）</td></tr>
 <tr><th>格式</th><td>${p.ratio} · ${p.resolution} · ${p.fps}fps</td></tr>
 <tr><th>風格</th><td>${st.zh} — ${esc(st.prompt)}</td></tr>
 <tr><th>受眾／用途</th><td>${esc(p.audience)} / ${esc(p.purpose)}</td></tr>
 <tr><th>角色</th><td>${(p.characters||[]).map(c=>esc(c.name)+'（'+esc(c.locked||'')+'）').join('、')}</td></tr></table>
 <h2>分鏡</h2>${p.scenes.map(s=>`<div class="shot"><strong>鏡 ${s.index} · ${esc(s.beat)} · ${s.seconds}s · ${esc(s.shotSize)} · ${esc(s.camera)}</strong>
 ${s.frame?`<p><img src="${s.frame}" alt="鏡 ${s.index}"></p>`:''}
 <p>${esc(C.expandRefs(s.action,allAssets()))}</p><p>對白：${esc(s.dialogue||'（無）')}</p>
 <p>評審：${esc(s.review||'pending')} ${esc(s.reviewComment||'')}</p></div>`).join('')}
 <p><small>由逐幀工坊 AniStage Studio 匯出 · ${new Date().toLocaleString('zh-HK')}</small></p>
 <button onclick="window.print()">列印 / 存 PDF</button></body></html>`; }
function tabExport(el){ const p=project;
 const dests={'9:16':'YouTube Shorts／Instagram Reels／抖音（直版）','16:9':'YouTube／Bilibili／電視播放',
  '1:1':'Instagram／Facebook 帖文','4:5':'Instagram 直版帖文'};
 el.innerHTML=`<div class="card"><h2>${t('exportTitle')}</h2><p class="muted">${t('publishNote')}</p>
 ${p.audience==='kids'?`<div class="why">🧒 ${esc(t('kidsLock'))}</div>`
 :`<div class="why">📍 發布目的地建議（按你格式 ${esc(p.ratio)}）：<strong>${esc(dests[p.ratio]||'')}</strong>。
 發布前確認平台商用／音樂授權同兒童內容政策；我哋唔自動上載、唔收集密碼。</div>`}
 <div class="grid">
 <button class="choice" id="exVideo"><strong>🎬 ${t('dlVideo')}</strong><span class="muted">去「動畫樣片」頁渲染下載</span></button>
 <button class="choice" id="exSrt"><strong>💬 ${t('dlSrt')}</strong><span class="muted">逐句時間軸</span></button>
 <button class="choice" id="exCsv"><strong>📊 ${t('dlCsv')}</strong><span class="muted">含中英提示詞</span></button>
 <button class="choice" id="exPrompts"><strong>🧩 ${t('dlPrompts')}</strong><span class="muted">TXT + JSON 逐鏡交接</span></button>
 <button class="choice" id="exProject"><strong>💾 ${t('dlProject')}</strong><span class="muted">${t('exportNote')}</span></button>
 <button class="choice" id="exCover"><strong>🖼 ${t('dlCover')}</strong><span class="muted">第一鏡關鍵幀</span></button>
 <button class="choice" id="exPng"><strong>🎞 PNG 序列包 ZIP</strong><span class="muted">俾 OpenToonz／Krita／FlipaClip 接力</span></button>
 <button class="choice" id="exDeck"><strong>📑 製作簡報（可列印 HTML）</strong><span class="muted">Pitch deck，列印存 PDF</span></button>
 <button class="choice" id="exReview"><strong>✅ QC 紀錄匯出</strong><span class="muted">逐鏡待檢／通過／要改＋備註＋版本（本機）</span></button>
 </div>
 ${settings.mode==='pro'?`<div class="card" style="box-shadow:none"><h3>${t('proOnly')}</h3>
 <p class="small muted">${t('costEst')}：${p.scenes.length} 鏡 × 外部逐鏡生成（按平台點數，官網為準）；本機樣片 $0。
 ${t('batchQueue')}：逐鏡 AI 生圖會逐張確認傳送，唔會一次過燒晒額度。Seed 記錄喺項目 JSON。</p></div>`:''}
 </div>${adSlot()}`;
 bindAd();
 $('#exVideo').onclick=()=>{studioTab='animate';render();};
 $('#exSrt').onclick=()=>downloadText((p.title||'anistage')+'.srt',C.buildSrt(p.scenes));
 $('#exCsv').onclick=()=>downloadText((p.title||'anistage')+'-storyboard.csv',C.buildCsv(p.scenes,p,allAssets()),'text/csv;charset=utf-8');
 $('#exPrompts').onclick=()=>{downloadText((p.title||'anistage')+'-handoff.txt',handoffText(p));
   downloadText((p.title||'anistage')+'-prompts.json',JSON.stringify(p.scenes.map(s=>({shot:s.index,seconds:s.seconds,
     ...C.shotPrompt(p,s,allAssets())})),null,2),'application/json');};
 $('#exProject').onclick=()=>{store.set('lastBackup',Date.now());
   downloadText((p.title||'anistage')+'-project.json',JSON.stringify(C.stripSecrets(p),null,2),'application/json');};
 $('#exCover').onclick=()=>{const s=p.scenes[0];const url=s.frame||frameDataUrl(p,s);
   download((p.title||'anistage')+'-cover.png',new Blob([dataUrlBytes(url)],{type:'image/png'}));};
 $('#exPng').onclick=()=>{const files=p.scenes.map((s,i)=>({name:'frame_'+String(i+1).padStart(3,'0')+'.png',
   data:dataUrlBytes(s.frame||frameDataUrl(p,s))}));
   files.push({name:'README.txt',data:new TextEncoder().encode('PNG keyframe sequence from AniStage Studio.\nImport into OpenToonz / Krita / FlipaClip / Synfig for hand-drawn in-betweening.\nShot timing: see storyboard CSV.\n')});
   download((p.title||'anistage')+'-png-sequence.zip',zipStore(files));toast('PNG 序列包已下載');};
 $('#exDeck').onclick=()=>downloadText((p.title||'anistage')+'-pitch-deck.html',pitchDeckHtml(p),'text/html;charset=utf-8');
 $('#exReview').onclick=()=>downloadText((p.title||'anistage')+'-review.json',JSON.stringify({
   title:p.title,exportedAt:new Date().toISOString(),
   shots:p.scenes.map(s=>({shot:s.index,review:s.review||'pending',comment:s.reviewComment||'',
     reviewedAt:s.reviewAt||null,versions:(s.versions||[]).length}))},null,2),'application/json');
}
function tabFlow(el){ const p=project;
 const nodes=[['script','📝 劇本',p.scenes.length+' 場'],['assets','🧩 資產庫',allAssets().length+' 個資產'],
  ['board','🎬 分鏡',p.scenes.length+' 鏡 · '+C.totalSeconds(p.scenes)+'s'],
  ['frames','🖼 關鍵幀',p.scenes.filter(s=>s.frame).length+'/'+p.scenes.length+' 已生成'],
  ['animate','▶ 動畫樣片','免費預覽'],['voice','🔊 聲音字幕',p.voiceLang],['export','⬇ 輸出',p.output]];
 el.innerHTML=`<div class="card"><h2>${t('flowTitle')}</h2><p class="muted">${t('flowNote')}</p>
 <div class="flow">${nodes.map((n,i)=>`${i?'<span class="arrow" aria-hidden="true">→</span>':''}
  <button class="node ${i<3?'done':''}" data-node="${n[0]}"><strong>${n[1]}</strong><br><span class="muted small">${esc(n[2])}</span></button>`).join('')}</div>
 <h3>你嘅預設（常用角色＋畫風＋供應商組合）</h3>
 <div class="row"><button class="btn small" id="presetSave">保存而家組合做你嘅預設</button>
 <button class="btn small secondary" id="presetApply">套用你嘅預設</button></div>
 <h3>流程／參數模板</h3><p class="muted small">保存而家嘅參數組合（時長／格式／風格／聲音），下次一鍵套用。只存本機。</p>
 <div class="row"><input type="text" id="tplName" placeholder="模板名稱" style="flex:1;min-width:180px">
 <button class="btn small" id="tplSave">保存模板</button></div>
 <div id="tplList" style="margin-top:12px"></div></div>`;
 $$('#tabBody [data-node]').forEach(b=>b.onclick=()=>{studioTab=b.dataset.node;render();});
 const renderTpl=()=>{const tpls=store.get('templates',[]);
   $('#tplList').innerHTML=tpls.length?tpls.map((tp,i)=>`<div class="shot"><div class="shot-head">
    <strong>${esc(tp.name)}</strong><span class="badge">${tp.patch.duration}s · ${esc(tp.patch.ratio)} · ${esc(C.styleById(tp.patch.style).zh)}</span></div>
    <div class="row"><button class="btn small" data-tpl-use="${i}">套用開新項目</button>
    <button class="btn small danger" data-tpl-del="${i}">${t('delete')}</button></div></div>`).join('')
    :'<p class="muted small">未有自訂模板。</p>';
   $$('#tplList [data-tpl-use]').forEach(b=>b.onclick=()=>{const tp=store.get('templates',[])[Number(b.dataset.tplUse)];
     draft=Object.assign(defaultDraft(),JSON.parse(JSON.stringify(tp.patch)));wizStep=0;nav('wizard');});
   $$('#tplList [data-tpl-del]').forEach(b=>b.onclick=()=>{const tpls=store.get('templates',[]);
     tpls.splice(Number(b.dataset.tplDel),1);store.set('templates',tpls);renderTpl();});};
 renderTpl();
 $('#presetSave').onclick=()=>{store.set('myPreset',{characters:project.characters,style:project.style,
   ratio:project.ratio,voiceLang:project.voiceLang,subtitle:project.subtitle,
   providers:loadKeys().map(k=>k?{role:k.role,provider:k.provider,model:k.model}:null)});
   toast('你嘅預設已保存（唔含 Key 本身）');};
 $('#presetApply').onclick=()=>{const pr=store.get('myPreset',null);
   if(!pr){toast('未保存過預設');return;}
   project.characters=JSON.parse(JSON.stringify(pr.characters||project.characters));
   project.style=pr.style||project.style;project.ratio=pr.ratio||project.ratio;
   project.voiceLang=pr.voiceLang||project.voiceLang;project.subtitle=pr.subtitle||project.subtitle;
   saveProject();render();toast('已套用你嘅預設');};
 $('#tplSave').onclick=()=>{const name=$('#tplName').value.trim()||'我的模板';
   const tpls=store.get('templates',[]);
   tpls.unshift({name,patch:{duration:p.duration,ratio:p.ratio,resolution:p.resolution,fps:p.fps,output:p.output,
     style:p.style,mood:p.mood,voiceLang:p.voiceLang,subtitle:p.subtitle,music:p.music,route:p.route,audience:p.audience,purpose:p.purpose}});
   store.set('templates',tpls);renderTpl();toast('模板已保存（本機）');};
}

/* ---------- Key centre ---------- */
function renderKeys(){ const el=$('#view-keys'); const keys=loadKeys();

 el.innerHTML=`<div class="card"><h2>${t('keysTitle')}</h2><p class="muted">${t('keysNote')}</p>
 <div class="why"><strong>${t('keyWhat')}</strong><br>${t('keyWhatBody')}</div>
 <div class="why">推薦次序：<strong>1 本地 Agent（私隱優先）</strong>——完全本機唔上傳、唔使 Key、唔使綁卡、免費，計入槽位可做編劇／生圖／審核／轉寫，逐任務路由可揀本地
 → <strong>2 免費雲端 Key</strong>（Groq／Cloudflare Workers AI／OpenRouter 免費層，唔綁卡優先，額度以官網為準）
 → <strong>3 付費可選</strong>（OpenAI／fal／Replicate，費用自付）。香港不支援嘅服務唔推薦、唔教規避；申請前去官網確認地區同收費。</div>
 <details open><summary>💻 本地 Agent 清單同安裝引導（正式路線，唔係附屬）</summary>
 <div class="timeline">
 <div><strong>本地文字（編劇／審核）</strong>：Ollama（localhost:11434）、LM Studio（1234）、Jan（1337）、GPT4All（4891）、llama.cpp server（8080）、LocalAI（8080）、KoboldCpp（5001）、text-generation-webui（5000）。多數係 OpenAI 相容接口，槽位揀供應商自動填地址。</div>
 <div><strong>本地生圖</strong>：ComfyUI（8188）、AUTOMATIC1111／Forge（7860）。建議獨顯；ComfyUI 配 AnimateDiff／Wan 工作流用交接包匯入。</div>
 <div><strong>本地轉寫</strong>：Whisper 路線（預設 localhost:8000，可改），錄音唔使上傳都做到字幕。</div>
 <div><strong>逐步安裝</strong>：1 去官網下載官方程式安裝 → 2 下載模型（建議先細模型，約 2–5GB 起，硬件一般都行到；生圖模型更大）→ 3 開啟本地服務／Server 模式 → 4 返嚟槽位揀供應商（地址自動填）→ 5 撳「測試連線」，成功先用。本地唔使填 Key（留空儲存都得）。</div>
 <div><strong>硬件分級</strong>：文字細模型一般電腦可跑、16GB RAM 較順；生圖建議獨顯 6–8GB VRAM 以上；本地影片工作流要求更高，唔夠力就用免費樣片＋交接包。</div>
 <div><strong>連唔到排錯</strong>：檢查程式開咗未、本地服務／Server 模式開咗未、埠號啱唔啱、防火牆有冇擋、瀏覽器 CORS（部分程式要喺設定開 CORS／允許跨來源）。連唔到會誠實報錯，唔會假裝連通；本機基本功能照用。</div>
 <div><strong>手機點用</strong>：手機通常跑唔到本地模型，可連同一 Wi-Fi 電腦嘅內部 IP（例如將 localhost 改做電腦內部 IP，埠號不變）。⚠️ 安全警告：本地服務只好畀自己部機同屋企網絡用，<strong>唔好暴露去互聯網、唔好亂開端口畀外人</strong>。</div>
 </div></details>
 <p class="small muted">${t('keySafety')}</p>
 ${project&&project.audience==='teen'?`<div class="why">⚠️ ${t('teenNote')}</div>`:''}
 ${keys.map((k,i)=>keySlotHtml(k,i)).join('')}
 <div class="row"><button class="btn secondary" id="addSlot" ${keys.length>=10?'disabled':''}>＋ 加 Agent 槽位（${keys.length}/10）</button></div>
 <div class="shot"><h3>💰 你嘅成本守門</h3>
 <p class="small muted">全部 AI 用你自己嘅 Agent Key，費用由你自己供應商帳戶承擔。預算上限同單價都係你自填估算，實際收費以供應商為準。記得喺供應商後台設用量上限，共用電腦唔好勾「記住」。</p>
 <div class="two"><label class="field"><span>每項目預算上限金額</span>
 <input type="number" min="0" step="1" id="budgetAmt" value="${project&&project.budget?project.budget.amount||'':''}" placeholder="例如 100"></label>
 <label class="field"><span>貨幣</span><select id="budgetCur">
 ${['HK$','US$'].map(c=>`<option ${project&&project.budget&&project.budget.currency===c?'selected':''}>${c}</option>`).join('')}</select></label></div>
 <button class="btn small" id="budgetSave">儲存預算</button>
 <p class="small">用量估算累計：<strong>${usageEstimate().toFixed(2)}</strong>（按自填單價） ${esc(costWarning())}</p>
 <details><summary>本機用量紀錄（最近 50 次）</summary><div class="timeline">
 ${store.get('usageLog',[]).slice(0,50).map(e=>`<div>${esc(e.at.slice(0,16).replace('T',' '))} · ${esc(e.provider||'')} · ${esc(e.task||'')}${e.shot?' · 鏡 '+e.shot:''} · ${e.ok?'成功':'失敗'} · 估算 ${Number(e.estCost||0).toFixed(2)}</div>`).join('')||'<p class="muted small">未有紀錄</p>'}
 </div><button class="btn small danger" id="usageClear">清除用量紀錄</button></details></div></div>`;
 keys.forEach((k,i)=>bindKeySlot(i));
 const addB=$('#addSlot'); if(addB)addB.onclick=()=>{store.set('keySlots',Math.min(10,loadKeys().length+1));renderKeys();};
 const bs=$('#budgetSave'); if(bs)bs.onclick=()=>{ensureProject();
   project.budget={amount:Number($('#budgetAmt').value)||0,currency:$('#budgetCur').value};
   saveProject();toast('預算上限已儲存（估算守門）');renderKeys();};
 const uc=$('#usageClear'); if(uc)uc.onclick=()=>{store.set('usageLog',[]);renderKeys();};
}
function keySlotHtml(k,i){ const roles=[['writer',t('roleWriter')],['image',t('roleImage')],['video',t('roleVideo')],['voice',t('roleVoice')],['reviewer',t('roleReviewer')]];
 return `<div class="shot"><div class="shot-head"><strong>${t('keySlot')} ${i+1}</strong>
 ${k&&k.key?'<span class="badge good">已設定（遮罩顯示）</span>':'<span class="badge">未設定</span>'}</div>
 <div class="two">
 <label class="field"><span>${t('keyRole')}</span><select id="kRole${i}">${roles.map(r=>
   `<option value="${r[0]}" ${k&&k.role===r[0]?'selected':''}>${r[1]}</option>`).join('')}</select></label>
 <label class="field"><span>${t('keyProvider')}</span><select id="kProv${i}">${C.PROVIDERS.map(pv=>
   `<option value="${pv.id}" ${k&&k.provider===pv.id?'selected':''}>${esc(pv.name)}</option>`).join('')}</select></label></div>
 <p class="small muted" id="kProvNote${i}"></p>
 <label class="field"><span>${t('keyPaste')}</span>
 <input type="password" id="kKey${i}" autocomplete="off" placeholder="${k&&k.key?'••••••••（已儲存，貼新 Key 先會取代）':'貼上 Key'}"></label>
 <div class="two">
 <label class="field"><span>${t('keyBase')}</span><input type="text" id="kBase${i}" value="${esc(k?k.base||'':'')}"></label>
 <label class="field"><span>${t('keyModel')}</span><input type="text" id="kModel${i}" value="${esc(k?k.model||'':'')}"></label></div>
 <label class="field"><span>自填單價估算（每次呼叫，HK$，可留空=未知）</span>
 <input type="number" step="0.01" min="0" id="kUnit${i}" value="${k&&k.unitPrice?k.unitPrice:''}"></label>
 <label class="row" style="min-height:44px"><input type="checkbox" id="kRemember${i}" style="width:22px;height:22px">
 <span>${t('keyRemember')}</span></label>
 <div class="row"><button class="btn small" id="kSave${i}">${t('keySave')}</button>
 <button class="btn small secondary" id="kTest${i}">${t('keyTest')}</button>
 <button class="btn small danger" id="kDel${i}">${t('keyDelete')}</button></div>
 <div class="small" id="kStatus${i}" aria-live="polite"></div>
 <details><summary>${t('keySteps')}</summary><ol class="small">
 <li><strong>本地 Agent</strong>：官網下載安裝 → 下載模型（先細模型）→ 開啟本地服務 → 呢度揀供應商自動填地址（唔使 Key）→ 測試連線。</li>
 <li><strong>雲端 Key</strong>：去供應商官網註冊（自己申請，唔好俾密碼任何人）→ 建立 API Key 複製 → 返嚟貼上，自動估供應商同填 Base URL／建議模型（可改）→ 測試連線。</li>
 <li>成功先用；失敗會保留輸入並講可能原因（CORS／防火牆／服務未開／地區不支援），唔會假裝連通。</li></ol></details></div>`; }
function bindKeySlot(i){ const provSel=$('#kProv'+i),note=$('#kProvNote'+i);
 const showNote=()=>{const pv=C.PROVIDERS.find(x=>x.id===provSel.value);note.textContent=pv?({local:'🔒 本地免費・完全本機唔上傳・唔使 Key',free:'🟢 免費層優先',paid:'🟠 付費，費用自付',custom:'⚪ 自訂，收費自己確認'}[pv.kind]+' — '+pv.free+(pv.hw?' 硬件：'+pv.hw+'。':'')+(pv.size?' 模型大小：'+pv.size+'。':'')):'';};
 showNote();
 provSel.onchange=()=>{const pv=C.PROVIDERS.find(x=>x.id===provSel.value);showNote();
   if(pv){if(pv.base)$('#kBase'+i).value=pv.base;if(pv.model)$('#kModel'+i).value=pv.model;}};
 $('#kKey'+i).addEventListener('paste',()=>setTimeout(()=>{const v=$('#kKey'+i).value.trim();
   const g=C.guessProvider(v); if(g){provSel.value=C.PROVIDERS.some(p=>p.id===g.id)?g.id:'custom';showNote();
     if(g.base)$('#kBase'+i).value=g.base; if(g.model)$('#kModel'+i).value=g.model;
     $('#kStatus'+i).textContent='估計供應商：'+g.name+(g.note?'。'+g.note:'（唔肯定可以自己改）');}},50));
 const collect=()=>{const existing=loadKeys()[i];
   return {role:$('#kRole'+i).value,provider:provSel.value,
     key:$('#kKey'+i).value.trim()||(existing?existing.key:''),
     base:$('#kBase'+i).value.trim(),model:$('#kModel'+i).value.trim(),unitPrice:Number($('#kUnit'+i).value)||0};};
 $('#kSave'+i).onclick=()=>{const d=collect();
   const pv=C.PROVIDERS.find(x=>x.id===d.provider);
   if(!d.key&&!(pv&&pv.kind==='local')){$('#kStatus'+i).textContent='未貼 Key（本地 Agent 可唔使 Key 直接儲存）';}
   saveKeySlot(i,d,$('#kRemember'+i).checked);renderKeys();toast('Key 已儲存喺呢部裝置');};
 $('#kDel'+i).onclick=()=>{saveKeySlot(i,null,false);renderKeys();toast('Key 已刪除');};
 $('#kTest'+i).onclick=async()=>{const d=collect();const st=$('#kStatus'+i);
   if(!d.base){st.textContent='請先填 Base URL';return;}
   st.textContent=t('loading');
   try{const res=await fetch(d.base.replace(/\/$/,'')+'/models',
     {headers:d.key?{'Authorization':'Bearer '+d.key}:{}});
     if(res.ok){const j=await res.json().catch(()=>({}));
       st.textContent='✅ 連線成功'+(j.data?'，可用模型 '+j.data.length+' 個':'');}
     else st.textContent='❌ HTTP '+res.status+'：Key／Base URL 可能唔啱，或供應商唔支援瀏覽器直連（CORS）。輸入已保留。';}
   catch(e){st.textContent='❌ 連唔到（誠實報錯，冇假裝連通）：檢查本地程式同服務開咗未、埠號、CORS 設定、防火牆；雲端就檢查網絡同地區支援。輸入已保留，本機功能照用，亦可改用交接包。';}};
}

/* ---------- Help / settings ---------- */
function renderHelp(){ const el=$('#view-help');
 el.innerHTML=`<div class="card"><h2>${t('helpTitle')}</h2><p>${t('helpBody')}</p>
 <h3>無障礙同顯示</h3>
 <div class="switch-row">
 <label>${t('fontSize')} <select id="hFont">
  <option value="normal" ${settings.font==='normal'?'selected':''}>${t('fontNormal')}</option>
  <option value="large" ${settings.font==='large'?'selected':''}>${t('fontLarge')}</option>
  <option value="xl" ${settings.font==='xl'?'selected':''}>${t('fontXL')}</option></select></label>
 <label><input type="checkbox" id="hContrast" ${settings.contrast?'checked':''}> ${t('contrast')}</label>
 <label><input type="checkbox" id="hMotion" ${settings.reduceMotion?'checked':''}> ${t('reduceMotion')}</label>
 <label><input type="checkbox" id="hFocus" ${settings.focus?'checked':''}> ${t('focusMode')}</label>
 <label><input type="checkbox" id="hChurch" ${project&&project.church?'checked':''}> ${t('churchMode')}</label>
 </div>
 <h3>誠實界線</h3><ul>
 <li>本機關鍵幀係插圖風 Canvas 生成，唔係相片級 AI 圖；要高質用 Key 生圖或外部平台。</li>
 <li>外部影片平台（Kling／Runway／Pika／Luma／Veo 等）以逐鏡交接包配合，未聲稱已接通 API。</li>
 <li>瀏覽器 TTS 同 MediaRecorder 質素／格式視乎裝置同瀏覽器，唔支援會明示。</li>
 <li>價格／免費額度以各供應商官網為準，申請前確認；香港不支援嘅服務唔推薦。</li>
 <li>公開免費使用、無需帳號；AI 功能用你自己嘅 Agent Key，費用自付，預算守門見 Key 中心。</li></ul>
 <h3>${t('privacyTitle')}</h3><p>${t('privacyBody')}</p>
 <h3>${t('termsTitle')}</h3><p>${t('termsBody')}</p>
 <h3>${t('safetyTitle')}</h3><p>${t('safetyBody')}</p>
 <h3>${t('adLabel')}</h3><p>${t('adBody')} ${t('adDemoNote')}</p>
 <div class="switch-row"><label><input type="checkbox" id="hAdFree" ${settings.adFreeDemo?'checked':''}> ${t('adFree')}</label></div>
 <h3>關於名稱</h3><p><strong>逐幀工坊 AniStage Studio</strong>。商標／域名／社交帳號未查，正式推廣前要查。</p>
 <p class="muted small">版本 v${C.VERSION} · 純前端 PWA · 零追蹤 · Key 只存裝置</p></div>`;
 $('#hFont').onchange=e=>{settings.font=e.target.value;saveSettings();};
 $('#hContrast').onchange=e=>{settings.contrast=e.target.checked;saveSettings();};
 $('#hMotion').onchange=e=>{settings.reduceMotion=e.target.checked;saveSettings();};
 $('#hFocus').onchange=e=>{settings.focus=e.target.checked;saveSettings();render();};
 $('#hAdFree').onchange=e=>{settings.adFreeDemo=e.target.checked;saveSettings();toast(t('adFree'));};
 $('#hChurch').onchange=e=>{ensureProject();project.church=e.target.checked;saveProject();toast(e.target.checked?'教會模式：永不賣廣告':'已關閉教會模式');};
}

/* ---------- Render dispatch / init / update check ---------- */
function render(){ applySettings();
 ({home:renderHome,wizard:renderWizard,studio:renderStudio,keys:renderKeys,help:renderHelp}[view]||renderHome)(); }
async function checkUpdate(){ try{
   const last=store.get('updateCheck',0); const snooze=store.get('updateSnooze',0);
   if(Date.now()<snooze)return;
   if(Date.now()-last<24*3600*1000)return;
   store.set('updateCheck',Date.now());
   const res=await fetch('version.json',{cache:'no-store'}); if(!res.ok)return;
   const j=await res.json();
   if(j.version&&j.version!==C.VERSION&&store.get('updateSkip','')!==j.version){
     const bar=$('#updateBar');bar.hidden=false;
     bar.innerHTML=`<span>🔔 ${t('updateAvail')}：v${esc(j.version)}</span>
      <button class="btn small" id="upNow">${t('updateNow')}</button>
      <button class="btn small secondary" id="upLater">${t('updateLater')}</button>
      <button class="btn small secondary" id="upSkip">${t('updateSkip')}</button>`;
     $('#upNow').onclick=()=>location.reload();
     $('#upLater').onclick=()=>{store.set('updateSnooze',Date.now()+7*24*3600*1000);bar.hidden=true;};
     $('#upSkip').onclick=()=>{store.set('updateSkip',j.version);bar.hidden=true;};
   } }catch(e){/* offline: silent */} }
document.addEventListener('DOMContentLoaded',()=>{
 $('#verSpan').textContent=C.VERSION;
 $$('.topnav button').forEach(b=>b.onclick=()=>nav(b.dataset.nav));
 $('#brandBtn').onclick=()=>nav('home');
 $('#langSel').onchange=e=>{settings.lang=e.target.value;saveSettings();render();};
 $('#modeBtn').onclick=()=>{settings.mode=settings.mode==='pro'?'simple':'pro';saveSettings();render();
   toast(settings.mode==='pro'?'進階模式：提示詞全文／成本估算／批量提示已顯示':'一般模式：大字大掣、少步驟');};
 if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
   navigator.serviceWorker.register('sw.js').catch(()=>{}); }
 const q=new URLSearchParams(location.search);
 if(q.get('sample')==='1'){project=sampleProject();saveProject();}
 if(q.get('tab'))studioTab=q.get('tab');
 if(q.get('view'))view=q.get('view');
 ['home','wizard','studio','keys','help'].forEach(x=>{$('#view-'+x).hidden=x!==view;});
 render(); checkUpdate();
});
})();
