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
let boardView='list';
let comfyState={base:'http://localhost:8188',workflowId:'keyframe',queue:{jobs:[]},status:'',stats:null};
let rewriteState={mode:'polish-yue',locks:{plot:true,characters:true,foreshadow:true,verbatim:true},targetDuration:60,proposals:null,decisions:{},warnings:[],estBefore:null,estAfter:null,variant:0};
let draft=null;
function defaultDraft(){return {id:'p'+Date.now(),kind:'single',series:null,currentEpisodeId:null,title:'',idea:'',audience:'adult',purpose:'social',destination:'',duration:60,
 platforms:[],ratio:'16:9',resolution:'1080p',fps:24,output:'MP4',style:'anime-film',mood:'warm',voiceLang:'yue',subtitle:'zh-Hant',
 music:'local',route:'local-agent',budget:'free',privacy:'local',church:false,splitMode:'auto',
 background:{setting:'',protagonist:'',obstacle:'',helper:'',feeling:'',ending:'',theme:'',taboo:''},
 characters:[{name:'小晴',appearance:'短黑髮、圓眼、暖色皮膚',outfit:'黃色外套、藍色長褲',personality:'好奇、善良',locked:'短黑髮＋黃色外套不可變'}],
 assets:[],scenes:[],sample:false,createdAt:new Date().toISOString()};}
function toast(msg){const el=$('#toast');el.textContent=settings.mode==='pro'?msg:C.plainify(msg);el.hidden=false;clearTimeout(el._h);el._h=setTimeout(()=>el.hidden=true,3400);}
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
function currentEpisode(){ if(!project||project.kind!=='series'||!project.series)return null;
 return (project.series.episodes||[]).find(e=>e.id===project.currentEpisodeId)||null; }
function syncEpisode(){ const ep=currentEpisode(); if(!ep)return;
 ep.scenes=JSON.parse(JSON.stringify(project.scenes||[]));
 if(ep.status==='todo'&&ep.scenes.length)ep.status='script';
 project.series.assetNames=(project.assets||[]).map(a=>a.name); }
function saveProject(){ if(!project)return; syncEpisode(); project.updatedAt=new Date().toISOString();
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
 const saved=store.get('keys',[]); const n=C.keySlotCount(store.get('keySlots',5));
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
 const keys=loadKeys(); const order=C.keyRouteOrder(keys,slot.role||'writer');
 const candidates=order.length?order.map(i=>keys[i]):[slot];
 let lastErr=null;
 for(const cand of candidates){ try{
  const url=cand.base.replace(/\/$/,'')+'/chat/completions';
  const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',
   ...(cand.key?{'Authorization':'Bearer '+cand.key}:{})},
   body:JSON.stringify({model:cand.model,messages:[{role:'system',content:system},{role:'user',content:user}],temperature:0.7})});
  if(!res.ok) throw new Error('HTTP '+res.status+' '+(await res.text()).slice(0,300));
  const j=await res.json();
  logUsage({provider:cand.provider,task:'編劇',ok:true,estCost:cand.unitPrice||0});
  return j.choices&&j.choices[0]&&j.choices[0].message.content||'';
 }catch(e){ lastErr=e; logUsage({provider:cand.provider,task:'編劇',ok:false,estCost:0}); } }
 throw lastErr||new Error('全部後備 Key 都失敗，本機版已保留'); }
async function aiImage(slot,prompt,size){
 const url=slot.base.replace(/\/$/,'')+'/images/generations';
 const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+slot.key},
  body:JSON.stringify({model:slot.model||'gpt-image-1',prompt,size:size||'1024x1024',n:1})});
 if(!res.ok) throw new Error('HTTP '+res.status+' '+(await res.text()).slice(0,300));
 const j=await res.json(); const d=j.data&&j.data[0];
 if(d&&d.b64_json)return 'data:image/png;base64,'+d.b64_json;
 if(d&&d.url)return d.url; throw new Error('供應商冇回傳圖片'); }

/* ---------- Home ---------- */
function adSlot(){ return ''; /* 冇廣告版：唔預留廣告位 */ }
function bindAd(){}

function renderHome(){ const el=$('#view-home');
 el.innerHTML=`
 <div class="hero"><div class="badge warm">${esc(t('tagline'))}</div>
 <h1>${t('heroTitle')}</h1><p>${t('heroBody')}</p>
 <label class="field" style="text-align:left"><span style="color:#fff">✍️ 一句話講你想做咩（之後一步步問你時長／格式／風格）</span>
 <textarea id="hPrompt" placeholder="例如：一隻怕水嘅小鴨學游水，60秒直版，兒童繪本風" style="min-height:64px"></textarea></label>
 <div class="row" role="group" aria-label="模式切換">
 ${[['wizard','🧭 引導問卷'],['series','📚 多集系列'],['short-drama','🎭 短劇'],['image','🖼 分鏡生圖'],['video','🎬 影片'],['mv','🎵 音樂 MV'],['oneclick','⚡ 一鍵成片']].map(m=>
  `<button class="btn small secondary" data-hmode="${m[0]}" aria-pressed="${m[0]==='wizard'}">${m[1]}</button>`).join('')}</div>
 <div class="row" style="margin-top:12px"><button class="btn warm" id="hStart">🎬 ${t('startWizard')}</button>
 <button class="btn secondary" id="hSample">▶ ${t('trySample')}</button>
 ${projects.length?`<button class="btn secondary" id="hContinue">⏩ ${t('continueProject')}</button>`:''}</div>
 <p class="small" style="margin-top:14px"><strong>${esc(C.plainify(t('publicNote'),settings.mode==='pro'))}</strong><br>💻 ${esc(C.plainify(t('localNote'),settings.mode==='pro'))}<br>${esc(C.plainify(t('freeNote'),settings.mode==='pro'))}</p></div>

 <div class="card"><h2>😊 第一次嚟？60 秒試做，唔使識任何嘢</h2>
 <p class="muted">跟住撳三下就出到樣片：<strong>① 撳下面大掣 → ② 睇範例故事 → ③ 撳播放</strong>。唔使睇說明，唔使識術語，刪錯有回收站。</p>
 <div class="row"><button class="btn warm" id="hIntro60">▶ 60 秒試做（跟住撳）</button>
 <button class="btn secondary" id="hHelp">❓ 唔明？撳我聽白話解釋</button></div>
 <div id="hHelpBox" class="small" aria-live="polite"></div>
 <h3>🎯 新手三個小任務（唔排名唔扣分）</h3>
 ${C.missionProgress(projects[0]||{}).map(m=>`<div class="why">${m.done?'✅':'⬜'} <strong>${esc(m.zh)}</strong>
  <span class="muted small">${esc(m.hint)} · ${esc(m.encouragement)}</span></div>`).join('')}</div>
 <div class="card"><h2>📚 ${t('seriesTitle')}</h2><p class="muted">${t('seriesNote')}</p>
 <div class="row"><button class="btn" id="hSeries">📚 ${t('kindSeries')}</button>
 <button class="btn secondary" id="hSampleSeries">▶ ${t('sampleSeries')}</button></div>
 <p class="small muted">⚖️ ${t('copyrightNote')}</p></div>
 <div class="card"><h2>${t('howTitle')}</h2><div class="grid">
 ${[t('how1'),t('how2'),t('how3'),t('how4')].map(x=>`<div class="why" style="margin:0">${esc(x)}</div>`).join('')}</div>
 <p class="muted small">先樣片後成片：免費本機 animatic 確認風格／角色／節奏，先至用自己 Key 出高清，慳額度。邊步開始花錢，介面會明示，預算守門喺 Key 中心。</p></div>
 <div class="card"><h2>🧪 你嘅製作配方</h2><p class="muted">${t('templatesNote')}</p>
 <div class="choice-grid">${C.TEMPLATES.map(tp=>`<button class="choice" data-template="${tp.id}"><span class="badge">${esc(tp.cat||'配方')}</span><strong>${esc(tp.zh)}</strong><span class="muted">${esc(tp.desc)} · 一鍵套用</span></button>`).join('')}
 ${store.get('templates',[]).map((tp,i)=>`<button class="choice" data-myrecipe="${i}"><span class="badge warm">自建配方</span><strong>${esc(tp.name)}</strong><span class="muted">一鍵套用</span></button>`).join('')}
 </div><p class="muted small">自建配方：去製作間「流程圖」頁保存參數模板，呢度即刻變成配方卡，只存你部裝置。</p>
 <h3>🔁 範本重製（睇範例，一撳換角色場景）</h3>
 <div class="two"><label class="field"><span>新主角名</span><input type="text" id="remakeChar" placeholder="例如：阿明"></label>
 <label class="field"><span>新場景</span><input type="text" id="remakeScene" placeholder="例如：山頂小屋"></label></div>
 <button class="btn small warm" id="hRemake">用範例重製自己版本</button></div>
 <div class="card"><h2>${t('myProjects')}</h2>
 ${projects.length?projects.map(p=>`<div class="shot"><div class="shot-head"><strong>${esc(p.title||p.idea||'未命名')}</strong>
 <span class="badge">${p.kind==='series'?'📚 '+((p.series&&p.series.episodes)||[]).length+' '+t('episodesUnit')+' · ':''}${p.duration}${t('seconds')} · ${esc(p.ratio)} · ${esc(C.styleById(p.style).zh)}${p.sample?' · '+t('sampleTag'):''}</span></div>
 <p class="muted small">${esc(p.idea||'')}</p><div class="row">
 <button class="btn small" data-open="${p.id}">${t('open')}</button>
 <button class="btn small secondary" data-dup="${p.id}">${t('duplicate')}</button>
 <button class="btn small danger" data-del="${p.id}">${t('delete')}</button></div></div>`).join('')
 :`<p class="muted">${t('noProject')}</p>`}
 <div class="row" style="margin-top:14px"><label class="btn small secondary" style="cursor:pointer">${t('importProject')}
 <input type="file" id="importFile" accept="application/json" class="sr"></label></div></div>
 ${projects.length&&(Date.now()-store.get('lastBackup',0)>7*24*3600*1000)?
   '<div class="why">💾 備份提醒：超過 7 日未匯出項目 JSON（不含 Key），去「輸出」頁備份一次穩陣啲。</div>':''}

 ${(()=>{const tr=store.get('trash',[]);return tr.length?`<div class="card"><h2>🗑 回收站（刪錯唔驚）</h2>
 ${tr.map(p=>`<div class="shot"><div class="shot-head"><strong>${esc(p.title||p.idea||'未命名')}</strong></div>
 <div class="row"><button class="btn small" data-restore="${p.id}">↩️ 還原</button>
 <button class="btn small danger" data-purge="${p.id}">永久刪除</button></div></div>`).join('')}</div>`:'';})()}
 <div class="card"><h2>📱 iPad／手機加入主畫面（全屏用）</h2>
 <p class="muted">Safari 開呢個網站 → 撳分享掣 →「加入主畫面」→ 之後好似 App 咁全屏開，唔使每次打網址。iPad 直向單欄、橫向雙欄，Split View 分屏都唔亂版；Apple Pencil 可以手繪塗鴉同標註；檔案 App／相簿可以直接匯入相片音樂，匯出檔案去檔案 App。橫直切換進度唔會唔見（自動儲存喺裝置）。</p>
 <p class="small muted">外接鍵盤快捷鍵：Ctrl／⌘+S 儲存、1–5 切換主要分頁、? 開說明。真機項目（Pencil 壓感、Safari 工具列、安全區）待 iPad 實測。</p></div>
 ${adSlot()}`;
 bindAd();
 let hMode='wizard';
 $$('[data-hmode]').forEach(b=>b.onclick=()=>{hMode=b.dataset.hmode;
   $$('[data-hmode]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
 $('#hStart').onclick=()=>{draft=defaultDraft();
   const prompt=$('#hPrompt').value.trim(); if(prompt)draft.idea=prompt;
   if(hMode==='series'){draft.kind='series';}
   if(hMode==='short-drama'){draft.purpose='short-drama';draft.ratio='9:16';draft.duration=60;}
   if(hMode==='image'){draft.output='分鏡包';}
   if(hMode==='video'){draft.route='local-first';}
   if(hMode==='oneclick'){draft.idea=prompt||draft.idea;project=draft;saveProject();studioTab='oneclick';nav('studio');return;}
   if(hMode==='mv'){draft.purpose='music-mv';draft.mv={fileName:'',duration:0,bpm:0,lyricMode:'paste',lyrics:'',cues:[],plan:[],energies:[],analysis:'',step:1};project=draft;saveProject();studioTab='mv';nav('studio');return;}
   wizStep=prompt?3:0;nav('wizard');};
 const hi=$('#hIntro60'); if(hi)hi.onclick=()=>{store.set('seenIntro',true);
   project=sampleProject();saveProject();studioTab='animate';nav('studio');
   toast('第 2 步：呢個係範例故事，撳播放就出樣片（第 3 步）');};
 const hh=$('#hHelp'); if(hh)hh.onclick=()=>{const msg='呢個平台幫你將一句故事變成動畫。你只需要講想講咩故事，系統會一步步問你，唔識揀就撳「幫我揀推薦」。免費本機樣片唔使錢；要花錢嗰步會大字警告。';
   $('#hHelpBox').innerHTML='<div class="why">'+esc(msg)+'</div>';readAloud(msg);};
 $$('[data-restore]').forEach(b=>b.onclick=()=>{const r=C.restoreFromTrash(projects,store.get('trash',[]),b.dataset.restore);
   projects=r.projects;store.set('projects',projects);store.set('trash',r.trash);render();toast('已還原，唔驚刪錯');});
 $$('[data-purge]').forEach(b=>b.onclick=()=>{if(confirm('永久刪除？呢步冇得還原。')){
   store.set('trash',store.get('trash',[]).filter(x=>x.id!==b.dataset.purge));render();}});
 const hr=$('#hRemake'); if(hr)hr.onclick=()=>{
   project=C.remakeTemplate(sampleProject(),{character:$('#remakeChar').value.trim()||undefined,
     scene:$('#remakeScene').value.trim()||undefined,title:'重製版'});
   saveProject();studioTab='script';nav('studio');toast('已用範本重製，角色同場景換好，慢慢改');};
 const hs=$('#hSeries'); if(hs)hs.onclick=()=>{draft=defaultDraft();draft.kind='series';
   const prompt=$('#hPrompt').value.trim(); if(prompt)draft.idea=prompt; wizStep=0;nav('wizard');};
 const hss=$('#hSampleSeries'); if(hss)hss.onclick=()=>{project=sampleSeriesProject();saveProject();
   studioTab='series';nav('studio');toast('範例系列已開啟（原創範例小說分 3 集，可隨意改）');};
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
 $$('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('放入回收站？之後可以還原，唔驚撳錯。')){
   const r=C.moveToTrash(projects,store.get('trash',[]),b.dataset.del);
   projects=r.projects;store.set('projects',projects);store.set('trash',r.trash);render();
   toast('已放入回收站，可隨時還原');}});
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

function sampleSeriesProject(){ const p=defaultDraft(); p.kind='series';p.sample=true;
 p.title='小晴同星星燈（範例系列）';p.idea='小晴喺舊燈塔搵到一盞會記住願望嘅星星燈，要喺三個夜晚幫街坊完成心願';
 p.audience='family';p.style='picture-book';p.duration=60;p.ratio='16:9';
 p.characters=[{name:'小晴',appearance:'短黑髮、圓眼',outfit:'黃色外套',personality:'好奇、善良',locked:'短黑髮＋黃色外套不可變',voice:'廣東話少女聲，溫暖'}];
 p.assets=[{type:'scene',name:'舊燈塔',appearance:'海邊白色舊燈塔、旋轉樓梯',outfit:'',locked:'燈塔外形固定',personality:''},
           {type:'prop',name:'星星燈',appearance:'星形小燈、暖黃光',outfit:'',locked:'星形＋暖黃光不可變',personality:''}];
 const novel=['第一章 星星燈','小晴推開舊燈塔嘅門，見到一盞星星燈。「你係邊個？」佢輕聲問。星星燈閃咗三下，好似喺度答佢。原來盞燈記住咗三個未完成嘅願望。',
 '第二章 婆婆嘅願望','小晴帶住星星燈去搵陳婆婆。婆婆話：「我想再聽一次後生時嗰首歌。」小晴搵遍舊唱片舖，終於喺角落搵到。音樂響起，婆婆笑到眼濕濕。',
 '第三章 最後一個願望','最後一個願望屬於守燈塔嘅伯伯：佢想燈塔再亮一次。小晴同街坊一齊修理燈塔，夜晚星星燈升上塔頂，全個海灣都亮起溫暖嘅光。'].join('\n\n');
 const plan=C.planEpisodes(novel,{episodeDuration:60,method:'chapters'});
 p.series={sourceType:'novel',cadence:'weekly',splitMethod:'chapters',episodeDuration:60,sourceText:novel,
   bible:{logline:p.idea,world:'海邊小鎮，舊燈塔同街坊人情；星星燈只記住真心願望，唔可以許貪心願望。',
     timeline:['第一晚：小晴發現星星燈','第二晚：完成婆婆願望','第三晚：燈塔重亮'],
     foreshadows:[{id:'f1',text:'星星燈閃三下＝三個願望',plantedEp:1,payoffEp:3,status:'planned'}]},
   episodes:plan.episodes};
 p.currentEpisodeId=p.series.episodes[0].id;
 p.scenes=C.episodeScriptSkeleton(p.series.episodes[0],{characters:p.characters});
 p.series.episodes[0].scenes=p.scenes; p.series.episodes[0].status='script';
 return p; }

/* ---------- Wizard: one question at a time ---------- */
const WIZ=[
 {key:'kind',q:'qKind',why:'qKindWhy',type:'choice',options:[
   ['single','🎬 單集短片','一條片講完一個故事'],['series','📚 多集系列／小說分集','一本小說分多集，角色跨集鎖定']]},
 {key:'audience',q:'qAudience',why:'qAudienceWhy',type:'choice',options:[
   ['kids','🧒 小朋友（大人陪同）','大字、少步驟，收起 Key 同發布'],['teen','🧑 青少年','綁卡付費前問家長'],
   ['adult','👤 成年人','完整功能'],['senior','👴 長者','特大字、朗讀、慢節奏'],
   ['sen','🌿 SEN 易讀','低刺激、專注、清楚步驟'],['church','⛪ 教會／青年團契','永不賣廣告']]},
 {key:'purpose',q:'qPurpose',why:'qPurposeWhy',type:'choice',options:[
   ['social','📱 社交短片','直版優先'],['short-drama','🎭 短劇','反轉、對白密'],['story','📖 故事／繪本','溫暖節奏'],
   ['teaching','🎓 教學','清楚講解'],['ad','🛍 產品廣告','快節奏賣點'],['church','⛪ 教會／信仰','莊重溫暖'],
   ['family','🏠 家庭紀念','俾家人睇'],['work','💼 工作匯報','專業簡潔']]},
 {key:'idea',q:'qIdea',why:'qIdeaWhy',type:'idea'},
 ...['setting','protagonist','obstacle','helper','feeling','ending','theme','taboo'].map(k=>
   ({key:'bg_'+k,q:'qBg',why:'qBgWhy',type:'bg',bgKey:k})),
 {key:'seriesSetup',q:'qSeries',why:'qSeriesWhy',type:'series'},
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
function wizSteps(){ return WIZ.filter(st=>st.key!=='seriesSetup'||draft.kind==='series'); }
function renderWizard(){ const el=$('#view-wizard'); if(!draft)draft=defaultDraft();
 const steps=wizSteps();
 if(wizStep>=steps.length){renderPlan(el);return;}
 const step=steps[wizStep]; const pct=Math.round((wizStep)/steps.length*100);
 let body='';
 if(step.type==='choice'){ const cur=wizValue(step);
   body=`<div class="choice-grid" role="group" aria-label="${esc(t(step.q))}">`+step.options.map(o=>
   `<button class="choice" data-opt="${o[0]}" aria-pressed="${cur===o[0]}"><strong>${esc(o[1])}</strong><span class="muted">${esc(o[2])}</span></button>`).join('')+'</div>';
   if(step.key==='audience'&&draft.audience==='teen')body+=`<div class="why">⚠️ ${t('teenNote')}</div>`;
   if(step.key==='route')body+=`<div class="estimate">💰 邊步開始花錢？問卷、劇本、分鏡、關鍵幀、本機樣片全部免費。用付費 Key／外部平台逐鏡出高清嗰步先開始計費，會再明示。</div>`;
 }
 if(step.type==='series'){ const sv=draft.seriesSetup||(draft.seriesSetup={sourceType:'novel',episodeCount:0,cadence:'weekly',splitMethod:'chapters',sourceText:''});
   const sug=C.suggestEpisodes(sv.sourceText,draft.duration);
   const chs=C.detectChapters(sv.sourceText);
   body=`<div class="choice-grid" role="group" aria-label="故事來源">${[
     ['original','✍️ 原創構思','一句構思，系統幫你分集大綱'],['novel','📖 貼上小說／匯入檔案','本機辨識章節同分集'],
     ['outlines','🗂 逐集大綱','一行一集，自己寫大綱']].map(o=>
     `<button class="choice" data-src="${o[0]}" aria-pressed="${sv.sourceType===o[0]}"><strong>${o[1]}</strong><span class="muted">${o[2]}</span></button>`).join('')}</div>
   <h3>分多少集？（唔使預設，你揀）</h3>
   <div class="choice-grid">${C.episodeCountOptions(draft.duration).map(o=>
     `<button class="choice" data-ep-count="${o.count}" aria-pressed="${sv.episodeCount===o.count}">
      <strong>${esc(o.zh)}</strong><span class="muted small">適合：${esc(o.fit)}
      ${o.totalMinutes?'<br>總時長約 '+o.totalMinutes+' 分鐘 · 約 '+o.totalShots+' 鏡':''}
      <br>製作量：${esc(o.effort)}</span></button>`).join('')}</div>
   <div class="why">${esc(C.suggestEpisodeCountWithReason(sv.sourceText,draft.duration).reason)}</div>
   <div class="three">
   <label class="field"><span>集數（自訂數字；0＝系統建議）</span><input type="number" id="wEpCount" min="0" max="200" value="${sv.episodeCount}"></label>
   <label class="field"><span>每集時長</span><select id="wEpDur">${[30,60,120,180,300].map(d=>`<option value="${d}" ${draft.duration===d?'selected':''}>${d<60?d+' 秒':(d/60)+' 分鐘'}</option>`).join('')}</select></label>
   <label class="field"><span>更新節奏（可選）</span><select id="wCadence">${[['','唔定'],['daily','每日'],['weekly','每週'],['biweekly','每兩週'],['monthly','每月']].map(o=>`<option value="${o[0]}" ${sv.cadence===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></label></div>
   <label class="field"><span>分集方法</span><select id="wSplit">
     <option value="chapters" ${sv.splitMethod==='chapters'?'selected':''}>按章節分集（辨識第X章／Chapter X）</option>
     <option value="duration" ${sv.splitMethod==='duration'?'selected':''}>按時長平均分集（段落／句子邊界切，唔切斷一句）</option>
     <option value="manual" ${sv.splitMethod==='manual'?'selected':''}>先平均分，之後喺分集表手動合併／拆分／調序</option></select></label>
   ${sv.sourceType==='novel'?`<label class="field"><span>貼上小說原文（只存你部裝置，唔上傳）</span>
     <textarea id="wNovel" placeholder="第一章 ……">${esc(sv.sourceText)}</textarea></label>
     <label class="btn small secondary" style="cursor:pointer">⬆ 匯入 .txt／.md 小說檔
     <input type="file" id="wNovelFile" accept=".txt,.md,text/plain,text/markdown" class="sr"></label>
     <div class="estimate" id="novelStats">📊 原文 ${sug.totalChars} 字 · 辨識到 ${chs.length} 章 · 每集約 ${sug.charsPerEpisode} 字（範圍 ${sug.charsRange[0]}–${sug.charsRange[1]}）· 建議約 ${sug.suggested} 集（範圍 ${sug.range[0]}–${sug.range[1]}）。${esc(sug.assumption)}</div>`
   :sv.sourceType==='outlines'?`<label class="field"><span>逐集大綱（一行一集，可寫「集名：梗概」）</span>
     <textarea id="wNovel" placeholder="第一集：主角出發&#10;第二集：遇上難題">${esc(sv.sourceText)}</textarea></label>`
   :`<div class="why">原創構思：下一步寫一句故事構思，開工時系統會按集數生成每集大綱佔位，之後逐集改。</div>`}
   <div class="why">⚖️ ${t('copyrightNote')}</div>`; }
 if(step.type==='idea'){ body=`<label class="field"><span>片名（可留空，自動用想法開頭）</span>
   <input type="text" id="wTitle" value="${esc(draft.title)}" placeholder="例如：怕水小鴨"></label>
   <label class="field"><span>故事想法（一句話或詳細大綱都得）</span>
   <textarea id="wIdea" placeholder="例如：一隻怕水嘅小鴨，喺朋友陪伴下學識游水">${esc(draft.idea)}</textarea></label>
   <div class="row"><button class="btn small secondary" id="wVoice">🎤 講故事（語音輸入，唔使打字）</button></div>
   <div class="row">${['一隻怕水嘅小鴨學游水','小朋友第一次自己搭巴士去婆婆屋企','少年喺球場跌低再企返起身','一間小店老闆用一碗麵溫暖街坊'].map(s=>`<button class="btn small secondary" data-idea="${esc(s)}">${esc(s)}</button>`).join('')}</div>`; }
 if(step.type==='bg'){ const bg=draft.background||(draft.background=C.emptyBackground());
   const q=C.STORY_BG_QUESTIONS.find(x=>x.key===step.bgKey);
   body=`<h3>${esc(q.zh)}</h3>
   <div class="row"><button class="btn small secondary" id="bgExtract">📖 我已有完整故事／小說，自動抽取俾我確認</button></div>
   ${q.type==='choice'?`<div class="choice-grid">${q.options.map(o=>
     `<button class="choice" data-bg-opt="${o[0]}" aria-pressed="${bg[step.bgKey]===o[0]}">
      <strong>${esc(o[1])}</strong><span class="muted">${esc(o[2])}</span></button>`).join('')}</div>`
   :`<label class="field"><span>你嘅答案（可跳過）</span>
     <textarea id="bgText" placeholder="寫一句就得，或者撳範例／語音">${esc(bg[step.bgKey]||'')}</textarea></label>
     <div class="row"><button class="btn small secondary" id="bgVoice">🎤 語音輸入</button>
     ${(q.examples||[]).map(ex=>`<button class="btn small secondary" data-bg-example="${esc(ex)}">${esc(ex)}</button>`).join('')}</div>`}
   <div class="why">${esc(C.backgroundCard(bg).plain)}${C.backgroundCard(bg).text?'<br>'+esc(C.backgroundCard(bg).text).replace(/\n/g,'<br>'):''}</div>`; }
 if(step.type==='duration'){ const est=C.estimate(draft.duration);
   body=`<div class="choice-grid">${[15,30,60,120,300].map(d=>`<button class="choice" data-dur="${d}" aria-pressed="${draft.duration===d}">
     <strong>${d<60?d+' 秒':(d/60)+' 分鐘'}</strong><span class="muted">約 ${C.estimate(d).shots} 鏡 · ${C.estimate(d).effort}</span></button>`).join('')}
     <div class="choice"><strong>自訂秒數</strong><input type="number" id="wDurCustom" min="5" max="1800" value="${draft.duration}" aria-label="自訂時長秒數"></div></div>
     <div class="estimate" id="durEst">${draft.kind==='series'?'📚 每集':''}⏱ ${draft.duration} 秒 ≈ <strong>${est.shots} 鏡</strong>、${est.clips} 段外部片段、製作量「${est.effort}」。${esc(est.note)}</div>`; }
 if(step.type==='format'){ const plan=C.platformPlan(draft.platforms);
   body=`<h3>打算放邊個平台？（可多選，系統自動定尺寸）</h3>
   <div class="choice-grid">${C.PLATFORM_PRESETS.map(pl=>
    `<button class="choice" data-platform="${pl.id}" aria-pressed="${(draft.platforms||[]).includes(pl.id)}">
     <strong>${pl.icon} ${esc(pl.zh)}</strong><span class="muted small">畫面 ${pl.width}×${pl.height}
     · 字幕${esc(pl.subtitleSize)}<br>${esc(pl.durationHint)}</span></button>`).join('')}</div>
   <div class="why">${esc(plan.plain)}<br>${plan.durationHints.map(esc).join('；')}</div>
   <p class="muted small">唔使識比例術語：揀平台就定好尺寸、安全區、字幕大小同封面尺寸。多選會自動出多尺寸版本。</p>
   <div class="choice-grid">${Object.keys(C.FORMATS).map(r=>`<button class="choice" data-ratio="${r}" aria-pressed="${draft.ratio===r}">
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
  <div class="row" style="justify-content:space-between"><span class="badge">${t('wizStep',{a:wizStep+1,b:steps.length})}</span>
  <button class="btn small secondary" id="wRead">🔊 ${t('readAloud')}</button></div>
  <div class="progress" aria-hidden="true"><i style="width:${pct}%"></i></div>
  <h2 class="wiz-q">${t(step.q)}</h2>
  <details><summary>${t('wizWhy')}</summary><div class="why">${t(step.why)}</div></details>
  ${body}
  <div class="row" style="margin-top:16px"><button class="btn warm" id="wRecommend">🤖 唔識揀？幫我揀推薦</button>
   <button class="btn secondary" id="wHelp">❓ 唔明？</button></div>
  <div id="wHelpBox" class="small" aria-live="polite"></div>
  ${step.key==='route'&&draft.route==='paid'?'<div class="why" style="font-size:1.15em"><strong>⚠️ 花錢警告：付費路線會用你自己帳戶嘅錢。唔想花錢，揀「先免費本機樣片」一樣做到。</strong></div>':''}
  <div class="row" style="margin-top:20px;justify-content:space-between">
   <button class="btn secondary" id="wBack" ${wizStep===0?'disabled':''}>← ${t('wizBack')}</button>
   <button class="btn secondary" id="wSkip">${t('wizSkip')}</button>
   <button class="btn" id="wNext">${wizStep===steps.length-1?t('wizSummary'):t('wizNext')} →</button></div></div>`;
 const collect=()=>{ if(step.type==='series'){const sv=draft.seriesSetup;
     sv.episodeCount=Number($('#wEpCount').value)||0; draft.duration=Number($('#wEpDur').value)||60;
     sv.cadence=$('#wCadence').value; sv.splitMethod=$('#wSplit').value;
     const nv=$('#wNovel'); if(nv)sv.sourceText=nv.value;}
   if(step.type==='bg'){const bt=$('#bgText');if(bt)draft.background[step.bgKey]=bt.value.trim();}
   if(step.type==='idea'){draft.title=$('#wTitle').value.trim();draft.idea=$('#wIdea').value.trim();}
   if(step.type==='duration'){const v=Number($('#wDurCustom').value);if(v>=5)draft.duration=v;}
   if(step.type==='format'){draft.resolution=$('#wRes').value;draft.fps=Number($('#wFps').value);draft.output=$('#wOut').value;}
   if(step.type==='characters'){draft.characters[0]={name:$('#wChName').value.trim()||'主角',personality:$('#wChPer').value.trim(),
     appearance:$('#wChLook').value.trim(),outfit:$('#wChOutfit').value.trim(),locked:$('#wChLocked').value.trim(),
     refImage:(draft.characters[0]||{}).refImage||''};} };
 $$('#view-wizard [data-src]').forEach(b=>b.onclick=()=>{collect();draft.seriesSetup.sourceType=b.dataset.src;render();});
 $$('#view-wizard [data-ep-count]').forEach(b=>b.onclick=()=>{collect();
   draft.seriesSetup.episodeCount=Number(b.dataset.epCount);render();
   toast(Number(b.dataset.epCount)?'已揀 '+b.dataset.epCount+' 集，之後隨時加減，系統自動重排':'好，系統會按原文建議集數');});
 const nf=$('#wNovelFile'); if(nf)nf.onchange=()=>{const f=nf.files[0];if(!f)return;
   f.text().then(txt=>{draft.seriesSetup.sourceText=txt;render();
     toast('小說已匯入本機：'+C.countChars(txt)+' 字，辨識 '+C.detectChapters(txt).length+' 章（唔上傳）');});};
 const nvEl=$('#wNovel'); if(nvEl)nvEl.oninput=()=>{draft.seriesSetup.sourceText=nvEl.value;
   const st=$('#novelStats'); if(st){const sug=C.suggestEpisodes(nvEl.value,draft.duration);
     st.textContent='📊 原文 '+sug.totalChars+' 字 · 辨識到 '+C.detectChapters(nvEl.value).length+
     ' 章 · 每集約 '+sug.charsPerEpisode+' 字 · 建議約 '+sug.suggested+' 集。'+sug.assumption;}};
 $$('#view-wizard [data-bg-opt]').forEach(b=>b.onclick=()=>{collect();
   draft.background[step.bgKey]=b.dataset.bgOpt;render();});
 $$('#view-wizard [data-bg-example]').forEach(b=>b.onclick=()=>{$('#bgText').value=b.dataset.bgExample;});
 const bex=$('#bgExtract'); if(bex)bex.onclick=()=>{collect();
   const src=(draft.idea||'')+'\n'+((draft.seriesSetup&&draft.seriesSetup.sourceText)||'');
   if(src.trim().length<10){toast('先喺故事想法貼入完整故事，或者之後貼小說再抽取');return;}
   const r=C.extractStoryBackground(src);
   draft.background=Object.assign(C.emptyBackground(),draft.background,r.background);
   render();toast(r.plain+'（抽到 '+r.found+' 項）');};
 const bv=$('#bgVoice'); if(bv)bv.onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
   if(!SR){toast('呢部裝置唔支援語音輸入，可以撳範例');return;}
   const rec=new SR();rec.lang='yue-Hant-HK';
   rec.onresult=e=>{$('#bgText').value=e.results[0][0].transcript;};
   rec.onerror=()=>toast('聽唔清楚，再講一次');rec.start();toast('講啦，我聽緊…');};
 $$('#view-wizard [data-opt]').forEach(b=>b.onclick=()=>{draft[step.key]=b.dataset.opt;
   if(step.key==='audience'){draft.church=b.dataset.opt==='church';
     if(b.dataset.opt==='senior'){settings.font='xl';saveSettings();}
     if(b.dataset.opt==='sen'){settings.focus=true;settings.reduceMotion=true;saveSettings();}}
   render();});
 $$('#view-wizard [data-idea]').forEach(b=>b.onclick=()=>{$('#wIdea').value=b.dataset.idea;});
 const wv=$('#wVoice'); if(wv)wv.onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
   if(!SR){toast('呢部裝置唔支援語音輸入，可以撳範例故事一撳套用');return;}
   const rec=new SR();rec.lang='yue-Hant-HK';rec.interimResults=false;
   rec.onresult=e=>{$('#wIdea').value=e.results[0][0].transcript;toast('聽到喇，已填入故事想法');};
   rec.onerror=()=>toast('聽唔清楚，再講一次或者撳範例');rec.start();toast('講啦，我聽緊…');};
 $$('#view-wizard [data-dur]').forEach(b=>b.onclick=()=>{draft.duration=Number(b.dataset.dur);render();});
 const dc=$('#wDurCustom'); if(dc)dc.oninput=()=>{const v=Number(dc.value);if(v>=5){draft.duration=v;
   const est=C.estimate(v);$('#durEst').innerHTML=`⏱ ${v} 秒 ≈ <strong>${est.shots} 鏡</strong>、${est.clips} 段外部片段、製作量「${est.effort}」。${esc(est.note)}`;}};
 $$('#view-wizard [data-ratio]').forEach(b=>b.onclick=()=>{collect();draft.ratio=b.dataset.ratio;render();});
 $$('#view-wizard [data-platform]').forEach(b=>b.onclick=()=>{collect();
   draft.platforms=draft.platforms||[]; const id=b.dataset.platform;
   draft.platforms=draft.platforms.includes(id)?draft.platforms.filter(x=>x!==id):[...draft.platforms,id];
   const plan=C.platformPlan(draft.platforms); draft.ratio=plan.primaryRatio;
   draft.resolution=plan.versions[0].height>=1080?'1080p':'720p'; render();
   toast(plan.plain);});
 $$('#view-wizard [data-style]').forEach(b=>b.onclick=()=>{draft.style=b.dataset.style;render();});
 const ref=$('#wChRef'); if(ref)ref.onchange=()=>{const f=ref.files[0];if(!f)return;
   const r=new FileReader();r.onload=()=>{draft.characters[0].refImage=r.result;toast('參考圖只存呢部裝置');};r.readAsDataURL(f);};
 $('#wRead').onclick=()=>readAloud(t(step.q)+'。'+t(step.why));
 $('#wHelp').onclick=()=>{const msg=t(step.q)+'。'+t(step.why)+' 唔識揀就撳「幫我揀推薦」，系統會幫你決定並講理由，之後隨時改得。';
   $('#wHelpBox').innerHTML='<div class="why">'+esc(msg)+'</div>';readAloud(msg);};
 $('#wRecommend').onclick=()=>{collect();const rec=C.recommendChoice(step.key,draft);
   if(step.key==='duration'&&rec.value)draft.duration=rec.value;
   else if(step.key==='format'&&rec.value)draft.ratio=rec.value;
   else if(step.key==='style'&&rec.value)draft.style=rec.value;
   else if(rec.value!=null&&step.type==='choice')draft[step.key]=rec.value;
   else if(step.type==='bg'){const map={setting:'bgSetting',feeling:'bgFeeling',ending:'bgEnding'};
     const r2=C.recommendChoice(map[step.bgKey]||'',draft);
     if(r2.value)draft.background[step.bgKey]=r2.value;
     else {const q=C.STORY_BG_QUESTIONS.find(x=>x.key===step.bgKey);
       if(q&&q.examples)draft.background[step.bgKey]=q.examples[0];}
     toast('已幫你諗好，可改可跳過');render();return;}
   else if(step.type==='idea'&&!draft.idea)draft.idea='一隻怕水嘅小鴨，喺朋友陪伴下學識游水';
   toast('已幫你揀好：'+rec.reason);render();};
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
  ['AI 路線',draft.route],
  ['🎭 故事背景卡',esc(C.backgroundCard(draft.background).text||'未填（可之後補）').replace(/\n/g,'<br>')]];
 if(draft.kind==='series'){ const sv=draft.seriesSetup||{};
   const sug=C.suggestEpisodes(sv.sourceText||'',draft.duration);
   rows.splice(2,0,['📚 系列安排',`來源：${sv.sourceType||'original'} · 集數：${sv.episodeCount||('系統建議約 '+(sug.suggested||6))} · 每集 ${draft.duration} 秒 · 節奏：${sv.cadence||'唔定'} · 分集：${sv.splitMethod||'chapters'}${sv.sourceText?' · 原文 '+sug.totalChars+' 字／'+C.detectChapters(sv.sourceText).length+' 章':''}`]); }
 el.innerHTML=`<div class="card"><span class="badge">${t('wizSummary')}</span>
 <h2>${t('planTitle')}</h2><p class="muted">${t('planBody')}</p>
 <table class="plan">${rows.map(r=>`<tr><th>${esc(r[0])}</th><td>${r[1]}</td></tr>`).join('')}</table>
 <div class="row" style="margin-top:18px"><button class="btn secondary" id="planBack">← ${t('wizBack')}</button>
 <button class="btn secondary" id="planRead">🔊 ${t('readAloud')}</button>
 <button class="btn warm" id="planStart">🎬 ${t('wizStart')}</button></div></div>`;
 $('#planBack').onclick=()=>{wizStep=wizSteps().length-1;render();};
 $('#planRead').onclick=()=>readAloud(rows.map(r=>r[0]).join('、'));
 $('#planStart').onclick=()=>{ draft.title=$('#planTitle').value.trim()||draft.title;
   project=JSON.parse(JSON.stringify(draft));
   project.assets=project.assets||[];
   if(project.kind==='series'){ buildSeriesFromDraft(project);
     saveProject(); studioTab='series'; nav('studio');
     toast('系列已建立：'+project.series.episodes.length+' 集分集表完成，逐集開製作'); return; }
   const sc=C.generateScript(project); project.title=sc.title; project.scenes=sc.scenes;
   saveProject(); studioTab='script'; nav('studio');
   toast('已開工：劇本同分鏡草稿已生成，全部可改'); };
function buildSeriesFromDraft(p){ const sv=p.seriesSetup||{sourceType:'original',episodeCount:0,splitMethod:'chapters',sourceText:''};
 let episodes=[];
 if(sv.sourceType==='novel'&&(sv.sourceText||'').trim()){
   episodes=C.planEpisodes(sv.sourceText,{episodeDuration:p.duration,
     episodeCount:sv.episodeCount,method:sv.splitMethod==='manual'?'duration':sv.splitMethod}).episodes;
 } else if(sv.sourceType==='outlines'&&(sv.sourceText||'').trim()){
   const lines=sv.sourceText.split(/\n+/).map(x=>x.trim()).filter(Boolean);
   episodes=C.makeEpisodes(lines,{episodeDuration:p.duration});
   lines.forEach((l,i)=>{const m=l.match(/^([^：:]{1,30})[：:]\s*(.+)$/);
     if(m){episodes[i].title=m[1];episodes[i].synopsis=m[2];}});
 } else { const n=sv.episodeCount>0?sv.episodeCount:6;
   episodes=C.makeEpisodes(Array.from({length:n},(_,i)=>
     '第 '+(i+1)+' 集大綱：圍繞「'+(p.idea||p.title||'主線故事')+'」推進，'+
     (i===0?'建立世界同主角目標。':i===n-1?'高潮同結局收束，回收伏筆。':'加深衝突，結尾留懸念。')),
     {episodeDuration:p.duration});
 }
 if(!episodes.length)episodes=C.makeEpisodes([p.idea||'第一集'],{episodeDuration:p.duration});
 p.series={sourceType:sv.sourceType,cadence:sv.cadence||'',splitMethod:sv.splitMethod||'chapters',
   episodeDuration:p.duration,sourceText:sv.sourceText||'',
   bible:C.applyBackgroundToBible({logline:p.idea||'',world:'',timeline:[],foreshadows:[]},p.background),episodes};
 p.title=p.title||(p.idea||'未命名系列').slice(0,24);
 p.currentEpisodeId=episodes[0].id;
 p.scenes=C.episodeScriptSkeleton(episodes[0],{characters:p.characters});
 episodes[0].scenes=p.scenes; episodes[0].status='script';
 delete p.seriesSetup; }
}

/* ---------- Studio ---------- */
function ensureProject(){ if(!project){ if(projects.length)project=JSON.parse(JSON.stringify(projects[0]));
  else {project=sampleProject();} } if(!project.scenes||!project.scenes.length){
  const sc=C.generateScript(project);project.scenes=sc.scenes;} if(!project.assets)project.assets=[]; }
function allAssets(){ ensureProject();
 return [...(project.characters||[]).map(c=>Object.assign({type:'character'},c)),...project.assets]; }

function specialGuideHtml(id){ const g=C.SPECIAL_GUIDES[id]; if(!g)return '';
 const done=store.get('guide-'+id,[]);
 return `<details class="why"><summary>🧭 逐步引導：${esc(g.zh)}（逐項打勾，唔使一次睇晒）</summary>
 ${g.steps.map((st,i)=>`<label style="display:block;margin:6px 0">
  <input type="checkbox" data-guide-check="${id}:${i}" ${done.includes(i)?'checked':''}>
  第 ${i+1} 步：${esc(st)}</label>`).join('')}</details>`;}
function bindSpecialGuides(){ $$('[data-guide-check]').forEach(cb=>cb.onchange=()=>{
 const [id,i]=cb.dataset.guideCheck.split(':'); const done=new Set(store.get('guide-'+id,[]));
 cb.checked?done.add(Number(i)):done.delete(Number(i));
 store.set('guide-'+id,[...done]); toast(cb.checked?'✓ 完成一步，做得好':'已取消打勾');});}
function guideBarHtml(p){
 if(store.get('guideOn',true)===false)
  return `<div class="why">🧭 逐步引導已關閉。<button class="btn small secondary" id="guideOnBtn">重新開啟引導</button></div>`;
 const g=C.guideProgress(p);
 const saved=store.get('guideStep',null);
 const cur=(saved!=null&&g.steps[saved])?g.steps[saved]:g.current;
 return `<div class="card" style="border:2px solid var(--accent)">
  <div class="row" style="justify-content:space-between"><strong>🧭 一步一步嚟（${esc(g.plain)}）</strong>
  <button class="btn small secondary" id="guideOffBtn">關閉引導</button></div>
  <div class="row" aria-label="進度地圖">${g.steps.map(st=>
   `<button class="btn small ${st.id===cur.id?'':'secondary'}" data-guide-step="${st.index}">
    ${st.done?'✅':(st.index+1)} ${esc(st.zh)}</button>`).join('')}</div>
  <h3 style="font-size:1.3em;margin:10px 0 4px">而家做：${esc(cur.now)}</h3>
  <p class="muted">點解要做：${esc(cur.why)}<br>撳邊度：${esc(cur.press)}<br>範例：${esc(cur.example)}</p>
  <div class="row"><button class="btn warm" id="guideGo">跟住我做 → 去呢一步</button>
  <button class="btn secondary" id="guideHelp">❓ 唔明？</button>
  <button class="btn secondary" id="guideSkip">跳過呢步</button>
  <button class="btn secondary" id="guideBack">← 返上一步</button></div>
  <div id="guideHelpBox" class="small" aria-live="polite"></div>
  <p class="small muted">完成檢查：${g.doneCount}/${g.total} 步已自動打勾。中途離開唔怕，返嚟會接續去到邊步。</p></div>`;}
function bindGuideBar(p){
 const on=$('#guideOnBtn'); if(on)on.onclick=()=>{store.set('guideOn',true);render();};
 const off=$('#guideOffBtn'); if(off)off.onclick=()=>{store.set('guideOn',false);render();toast('引導已關閉，隨時可重開');};
 const g=C.guideProgress(p); const saved=store.get('guideStep',null);
 const cur=(saved!=null&&g.steps[saved])?g.steps[saved]:g.current;
 $$('[data-guide-step]').forEach(b=>b.onclick=()=>{store.set('guideStep',Number(b.dataset.guideStep));render();});
 const go=$('#guideGo'); if(go)go.onclick=()=>{studioTab=cur.tab;store.set('guideStep',cur.index);render();
   toast('跟住我做：'+cur.press);};
 const sk=$('#guideSkip'); if(sk)sk.onclick=()=>{store.set('guideStep',Math.min(g.total-1,cur.index+1));render();};
 const bk=$('#guideBack'); if(bk)bk.onclick=()=>{store.set('guideStep',Math.max(0,cur.index-1));render();};
 const hp=$('#guideHelp'); if(hp)hp.onclick=()=>{const msg='而家做：'+cur.now+'。點解：'+cur.why+'。撳邊度：'+cur.press+'。範例：'+cur.example+'。卡住唔怕，撳「跟住我做」就去啱畫面。';
   $('#guideHelpBox').innerHTML='<div class="why">'+esc(msg)+'</div>';readAloud(msg);};}

function renderStudio(){ ensureProject(); const el=$('#view-studio'); const p=project;
 const tabs=[...(p.kind==='series'?[['series',t('tabSeries')],['bible',t('tabBible')]]:[]),
  ['script',t('tabScript')],['rewrite',t('tabRewrite')],['assets',t('tabAssets')],['character',t('tabCharacter')],['consistency',t('tabConsistency')],['comfy',t('tabComfy')],['resources',t('tabResources')],['board',t('tabBoard')],['frames',t('tabFrames')],
  ['animate',t('tabAnimate')],['oneclick',t('tabOneclick')],['mv',t('tabMv')],['voice',t('tabVoice')],['languages',t('tabLanguages')],['create',t('tabCreate')],['edit',t('tabEdit')],['fx',t('tabFx')],['more',t('tabMore')],['audio2',t('tabAudio2')],['publish2',t('tabPublish2')],['life',t('tabLife')],['fun',t('tabFun')],['materials',t('tabMaterials')],['timeline2',t('tabTimeline2')],['export',t('tabExport')],['flow',t('tabFlow')]];
 el.innerHTML=`<div class="card" style="margin-top:0">
  <div class="shot-head"><h2 style="margin:0">${esc(p.title||'未命名動畫')}${p.sample?` <span class="badge warm">${t('sampleTag')}</span>`:''}</h2>
  <span class="badge">${p.kind==='series'?'📚 '+((p.series&&p.series.episodes)||[]).length+' '+t('episodesUnit')+' · ':''}${p.duration}${t('seconds')}${p.kind==='series'?'/集':''} · ${esc(p.ratio)} · ${esc(C.styleById(p.style).zh)} · ${p.scenes.length} ${t('shotsUnit')}</span></div>
  ${p.kind==='series'&&currentEpisode()?`<div class="why">📺 而家製作緊：<strong>${t('episode',{a:currentEpisode().index})}《${esc(currentEpisode().title)}》</strong>（${esc(C.EP_STATUS_ZH[currentEpisode().status]||'')}）· 資產跨集共用 <button class="btn small secondary" id="backSeries">${t('tabSeries')}</button></div>`:''}
  <p class="muted small">${esc(p.idea||'')}</p>
  <div class="row"><label style="flex:1;min-width:220px"><span class="sr">${t('nlTitle')}</span>
   <input type="text" id="nlInput" placeholder="🪄 ${esc(t('nlPlaceholder'))}"></label>
   <button class="btn small" id="nlApply">${t('nlApply')}</button>
   <button class="btn small secondary" id="stSave">${t('save')}</button></div>
  <div id="nlResult" class="small" aria-live="polite"></div></div>
  ${guideBarHtml(p)}
  <div class="tabs" role="tablist" aria-label="製作步驟">${tabs.map(tb=>
   `<button role="tab" data-tab="${tb[0]}" aria-selected="${studioTab===tb[0]}">${tb[1]}</button>`).join('')}</div>
  <div id="tabBody"></div>`;
 bindGuideBar(p); bindSpecialGuides();
 $$('#view-studio [data-tab]').forEach(b=>b.onclick=()=>{studioTab=b.dataset.tab;render();});
 const bs2=$('#backSeries'); if(bs2)bs2.onclick=()=>{studioTab='series';render();};
 $('#stSave').onclick=()=>{saveProject();toast(t('saved'));};
 $('#nlApply').onclick=applyNlEdit;
 $('#nlInput').addEventListener('keydown',e=>{if(e.key==='Enter')applyNlEdit();});
 ({series:tabSeries,bible:tabBible,script:tabScript,rewrite:tabRewrite,assets:tabAssets,character:tabCharacter,consistency:tabConsistency,comfy:tabComfy,resources:tabResources,board:tabBoard,frames:tabFrames,animate:tabAnimate,
   mv:tabMv,oneclick:tabOneClick,voice:tabVoice,languages:tabLanguages,create:tabCreate,edit:tabEdit,fx:tabFx,more:tabMore,audio2:tabAudio2,publish2:tabPublish2,life:tabLife,fun:tabFun,materials:tabMaterials,timeline2:tabTimeline2,export:tabExport,flow:tabFlow}[studioTab]||tabScript)($('#tabBody'));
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


/* ---------- Series: dashboard, episode plan, bible ---------- */
function openEpisode(i){ const ep=project.series.episodes[i]; if(!ep)return;
 syncEpisode(); project.currentEpisodeId=ep.id; project.duration=ep.estDuration||project.duration;
 project.scenes=(ep.scenes&&ep.scenes.length)?JSON.parse(JSON.stringify(ep.scenes))
   :C.episodeScriptSkeleton(ep,{characters:project.characters});
 ep.scenes=project.scenes; if(ep.status==='todo')ep.status='script';
 saveProject(); studioTab='script'; render();
 toast('已開啟第 '+ep.index+' 集《'+ep.title+'》，劇本／分鏡／樣片流程同單集一樣，資產跨集共用'); }
function tabSeries(el){ const p=project; if(p.kind!=='series'||!p.series){
   el.innerHTML='<div class="card"><p>呢個係單集項目。</p></div>'; return; }
 const st=C.seriesStats(p.series); const issues=C.continuityCheck(p.series,p.characters);
 el.innerHTML=`<div class="card"><h2>📚 ${t('seriesDashboard')}</h2>
 ${specialGuideHtml('novel-series')}
 <div class="row"><span>集數隨時加減（自動重排，唔使重做）：</span>
 <button class="btn small secondary" id="epMinus">－ 減一集</button>
 <strong>${p.series.episodes.length} 集</strong>
 <button class="btn small secondary" id="epPlus">＋ 加一集</button></div>
 <div class="grid">
  <div class="why" style="margin:0"><strong>${st.total} ${t('episodesUnit')}</strong><br><span class="muted small">總集數${p.series.cadence?' · 節奏 '+esc(p.series.cadence):''}</span></div>
  <div class="why" style="margin:0"><strong>${st.progress}%</strong><br><span class="muted small">完成 ${st.done}/${st.total} 集</span></div>
  <div class="why" style="margin:0"><strong>${Math.round(st.totalDuration/60*10)/10} 分鐘</strong><br><span class="muted small">全系列總時長 · 約 ${st.totalShots} 鏡</span></div>
  <div class="why" style="margin:0"><strong>${C.EP_STATUS.map(x=>C.EP_STATUS_ZH[x]+' '+st.byStatus[x]).join(' · ')}</strong><br><span class="muted small">逐集狀態一覽</span></div>
 </div>
 <div class="progress" aria-hidden="true"><i style="width:${st.progress}%"></i></div>
 <h3>🔍 ${t('continuity')}</h3>
 <div class="timeline">${issues.map(x=>`<div>${x.level==='ok'?'✅':x.level==='warn'?'⚠️':'ℹ️'} ${esc(x.msg)}</div>`).join('')}</div>
 <h3>⬇ ${t('seriesExport')}</h3>
 <div class="row">
  <button class="btn small" id="seScripts">全系列劇本包 .md</button>
  <button class="btn small secondary" id="seCsv">分集表 CSV</button>
  <button class="btn small secondary" id="seJson">系列項目 JSON（剔除 Key）</button>
  <button class="btn small secondary" id="sePrompts">逐集提示詞包 .txt</button>
  <label class="btn small secondary" style="cursor:pointer">匯入系列 JSON 還原
  <input type="file" id="seImport" accept="application/json" class="sr"></label></div>
 <details><summary>📖 重新分集（貼上／匯入小說，本機處理）</summary>
  <p class="small muted">⚖️ ${t('copyrightNote')}</p>
  <label class="field"><span>小說原文（只存本機）</span><textarea id="reNovel">${esc(p.series.sourceText||'')}</textarea></label>
  <div class="three">
  <label class="field"><span>分集方法</span><select id="reMethod">
   <option value="chapters">按章節分集</option><option value="duration">按時長平均分（唔切斷句）</option></select></label>
  <label class="field"><span>集數（0＝建議）</span><input type="number" id="reCount" min="0" max="200" value="0"></label>
  <label class="field"><span>匯入 .txt／.md</span><input type="file" id="reFile" accept=".txt,.md,text/plain"></label></div>
  <div class="estimate" id="reStats"></div>
  <button class="btn small" id="rePlan">重新分集（會取代現有分集表）</button></details>
 </div>
 <div class="card"><h2>🗂 ${t('episodePlan')}</h2>
 <p class="muted small">可拖拉或用 ↑↓ 調序；合併／拆分即時本機執行；逐集開製作入返劇本→分鏡→樣片流程。</p>
 <div class="row"><button class="btn small" id="epAdd">＋ 加一集</button></div>
 ${p.series.episodes.map((ep,i)=>`<div class="shot" draggable="true" data-ep-card="${i}">
  <div class="shot-head"><strong>⠿ ${t('episode',{a:ep.index})}《${esc(ep.title)}》</strong>
  <span class="badge ${ep.status==='done'?'good':ep.status==='todo'?'':'warm'}">${esc(C.EP_STATUS_ZH[ep.status]||ep.status)} · 約 ${ep.estShots} 鏡 · ${ep.estDuration}${t('seconds')}</span></div>
  <p class="small muted">原文章節：${esc((ep.sourceRange||{}).label||'')}（${(ep.sourceRange||{}).charCount||0} 字）</p>
  <div class="two">
  <label class="field"><span>集名</span><input type="text" data-ep-title="${i}" value="${esc(ep.title)}"></label>
  <label class="field"><span>製作狀態</span><select data-ep-status="${i}">${C.EP_STATUS.map(x=>
    `<option value="${x}" ${ep.status===x?'selected':''}>${C.EP_STATUS_ZH[x]}</option>`).join('')}</select></label></div>
  <label class="field"><span>梗概</span><textarea data-ep-syn="${i}">${esc(ep.synopsis||'')}</textarea></label>
  <div class="two">
  <label class="field"><span>開場鈎子</span><input type="text" data-ep-hook="${i}" value="${esc(ep.hook||'')}"></label>
  <label class="field"><span>結尾懸念 cliffhanger</span><input type="text" data-ep-cliff="${i}" value="${esc(ep.cliffhanger||'')}"></label>
  <label class="field"><span>上集回顧一句</span><input type="text" data-ep-recap="${i}" value="${esc(ep.recap||'')}"></label>
  <label class="field"><span>下集預告一句</span><input type="text" data-ep-next="${i}" value="${esc(ep.nextPreview||'')}"></label></div>
  <div class="row">
   <button class="btn small" data-ep-open="${i}">🎬 ${t('openEpisode')}</button>
   <button class="btn small secondary" data-ep-up="${i}" aria-label="上移">↑</button>
   <button class="btn small secondary" data-ep-down="${i}" aria-label="下移">↓</button>
   <button class="btn small secondary" data-ep-merge="${i}" ${i>=p.series.episodes.length-1?'disabled':''}>合併下一集</button>
   <button class="btn small secondary" data-ep-split="${i}">拆分呢集</button>
   <button class="btn small danger" data-ep-del="${i}">${t('delete')}</button>
  </div></div>`).join('')}
 </div>${adSlot()}`;
 bindAd();
 const eps=()=>project.series.episodes;
 const bindEp=(attr,field)=>$$('#tabBody ['+attr+']').forEach(inp=>inp.onchange=()=>{
   eps()[Number(inp.getAttribute(attr))][field]=inp.value;saveProject();});
 bindEp('data-ep-title','title');bindEp('data-ep-syn','synopsis');bindEp('data-ep-hook','hook');
 bindEp('data-ep-cliff','cliffhanger');bindEp('data-ep-recap','recap');bindEp('data-ep-next','nextPreview');
 $$('#tabBody [data-ep-status]').forEach(sel=>sel.onchange=()=>{
   eps()[Number(sel.dataset.epStatus)].status=sel.value;saveProject();render();});
 $$('#tabBody [data-ep-open]').forEach(b=>b.onclick=()=>openEpisode(Number(b.dataset.epOpen)));
 $$('#tabBody [data-ep-up]').forEach(b=>b.onclick=()=>{project.series.episodes=C.moveEpisode(eps(),Number(b.dataset.epUp),-1);saveProject();render();});
 $$('#tabBody [data-ep-down]').forEach(b=>b.onclick=()=>{project.series.episodes=C.moveEpisode(eps(),Number(b.dataset.epDown),1);saveProject();render();});
 $$('#tabBody [data-ep-merge]').forEach(b=>b.onclick=()=>{project.series.episodes=C.mergeEpisodes(eps(),Number(b.dataset.epMerge));saveProject();render();toast('已合併');});
 $$('#tabBody [data-ep-split]').forEach(b=>b.onclick=()=>{const before=eps().length;
   project.series.episodes=C.splitEpisode(eps(),Number(b.dataset.epSplit));saveProject();render();
   toast(eps().length>before?'已拆分':'呢集原文太短，拆唔到');});
 $$('#tabBody [data-ep-del]').forEach(b=>b.onclick=()=>{if(eps().length<=1){toast('至少保留一集');return;}
   if(confirm('刪除呢集？')){eps().splice(Number(b.dataset.epDel),1);
     project.series.episodes=C.moveEpisode(eps(),0,0);saveProject();render();}});
 $$('#tabBody [data-ep-card]').forEach(card=>{
   card.addEventListener('dragstart',e=>e.dataTransfer.setData('text/plain',card.dataset.epCard));
   card.addEventListener('dragover',e=>e.preventDefault());
   card.addEventListener('drop',e=>{e.preventDefault();
     const from=Number(e.dataTransfer.getData('text/plain')),to=Number(card.dataset.epCard);
     if(from===to||isNaN(from))return; const arr=eps(); const [mv]=arr.splice(from,1); arr.splice(to,0,mv);
     project.series.episodes=C.moveEpisode(arr,0,0);saveProject();render();});});
 const resizeEps=n=>{const r=C.resizeEpisodes(eps(),n);project.series.episodes=r.episodes;
   saveProject();render();toast(r.plain);};
 const epP=$('#epPlus'); if(epP)epP.onclick=()=>resizeEps(eps().length+1);
 const epM=$('#epMinus'); if(epM)epM.onclick=()=>{if(eps().length<=1){toast('至少保留一集');return;}
   if(confirm('減一集會移除最後一集，分集表自動重排。確定？'))resizeEps(eps().length-1);};
 bindSpecialGuides();
 $('#epAdd').onclick=()=>{const n=eps().length+1;
   eps().push(C.makeEpisodes(['第 '+n+' 集大綱：新一集故事。'],{episodeDuration:p.duration})[0]);
   project.series.episodes=C.moveEpisode(eps(),0,0);saveProject();render();};
 const fname=(p.title||'anistage-series');
 $('#seScripts').onclick=()=>downloadText(fname+'-series-scripts.md',C.buildSeriesScriptPack(p),'text/markdown;charset=utf-8');
 $('#seCsv').onclick=()=>downloadText(fname+'-episodes.csv',C.buildSeriesCsv(p.series),'text/csv;charset=utf-8');
 $('#seJson').onclick=()=>{store.set('lastBackup',Date.now());
   downloadText(fname+'-series.json',C.exportSeriesJson(p),'application/json');};
 $('#sePrompts').onclick=()=>downloadText(fname+'-series-prompts.txt',C.buildSeriesPromptPack(p,allAssets()));
 const sei=$('#seImport'); if(sei)sei.onchange=()=>{const f=sei.files[0];if(!f)return;
   f.text().then(txt=>{try{const j=JSON.parse(txt);
     if(!j.series||!j.series.episodes)throw new Error('唔係系列 JSON');
     j.id='p'+Date.now(); project=Object.assign(defaultDraft(),C.stripSecrets(j));
     project.currentEpisodeId=project.series.episodes[0].id;
     project.scenes=project.series.episodes[0].scenes||[];
     saveProject();studioTab='series';render();toast('系列已還原（Key 已剔除）');
   }catch(e){toast(t('error')+': '+e.message);}});};
 const reStats=()=>{const txt=$('#reNovel').value;const sug=C.suggestEpisodes(txt,p.duration);
   $('#reStats').textContent='📊 原文 '+sug.totalChars+' 字 · 辨識 '+C.detectChapters(txt).length+
   ' 章 · 每集約 '+sug.charsPerEpisode+' 字 · 建議約 '+sug.suggested+' 集。'+sug.assumption;};
 reStats(); $('#reNovel').oninput=reStats;
 const rf=$('#reFile'); if(rf)rf.onchange=()=>{const f=rf.files[0];if(!f)return;
   f.text().then(txt=>{$('#reNovel').value=txt;reStats();toast('已匯入本機，唔上傳');});};
 $('#rePlan').onclick=()=>{const txt=$('#reNovel').value.trim();
   if(!txt){toast('先貼上或匯入小說原文');return;}
   if(!confirm('重新分集會取代現有分集表同逐集劇本，確定？'))return;
   const plan=C.planEpisodes(txt,{episodeDuration:p.duration,
     episodeCount:Number($('#reCount').value)||0,method:$('#reMethod').value});
   p.series.episodes=plan.episodes; p.series.sourceText=txt; p.series.splitMethod=$('#reMethod').value;
   p.currentEpisodeId=plan.episodes[0].id;
   p.scenes=C.episodeScriptSkeleton(plan.episodes[0],{characters:p.characters});
   plan.episodes[0].scenes=p.scenes; plan.episodes[0].status='script';
   saveProject();render();toast('已重新分做 '+plan.episodes.length+' 集');};
}
function tabBible(el){ const p=project; if(p.kind!=='series'||!p.series){
   el.innerHTML='<div class="card"><p>呢個係單集項目。</p></div>'; return; }
 const b=p.series.bible||(p.series.bible={logline:'',world:'',timeline:[],foreshadows:[]});
 el.innerHTML=`<div class="card"><h2>📖 ${t('tabBible')} Series Bible</h2>
 <p class="muted small">全劇共用設定：改角色外貌／服裝／聲線前，系統會提示影響邊幾集；資產庫 @引用跨集鎖定。</p>
 <label class="field"><span>全劇梗概</span><textarea id="bbLogline">${esc(b.logline||'')}</textarea></label>
 <label class="field"><span>世界觀</span><textarea id="bbWorld" placeholder="時代、地點、規則、禁忌…">${esc(b.world||'')}</textarea></label>
 <label class="field"><span>時間線（一行一件事）</span><textarea id="bbTimeline">${esc((b.timeline||[]).join('\n'))}</textarea></label>
 <h3>👤 角色表（跨集鎖定）</h3>
 ${(p.characters||[]).map(c=>{const aff=C.affectedEpisodes(p.series,c.name);
   return `<div class="shot"><strong>@${esc(c.name)}</strong>
   <span class="badge">${aff.length?'出現於第 '+aff.join('、')+' 集':'未喺分集出現'}</span>
   <p class="small muted">外貌：${esc(c.appearance||'—')} · 服裝：${esc(c.outfit||'—')} · 聲線：${esc(c.voice||'未設定')} · 🔒 ${esc(c.locked||'—')}</p></div>`;}).join('')}
 <div class="row"><button class="btn small secondary" id="bbAssets">去資產庫改角色／場景／道具</button></div>
 <h3>🏞 場景／道具</h3>
 <p class="small">${(p.assets||[]).map(a=>'@'+esc(a.name)).join('、')||'未有，去資產庫加。'}</p>
 <h3>🧵 ${t('foreshadow')}</h3>
 ${(b.foreshadows||[]).map((f,i)=>`<div class="shot"><div class="two">
   <label class="field"><span>伏筆內容</span><input type="text" data-f-text="${i}" value="${esc(f.text||'')}"></label>
   <label class="field"><span>狀態</span><select data-f-status="${i}">${[['planned','已規劃'],['planted','已埋下'],['paid','已回收']].map(o=>
     `<option value="${o[0]}" ${f.status===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></label>
   <label class="field"><span>埋下集數</span><input type="number" min="1" data-f-planted="${i}" value="${f.plantedEp||''}"></label>
   <label class="field"><span>回收集數</span><input type="number" min="1" data-f-payoff="${i}" value="${f.payoffEp||''}"></label></div>
   <button class="btn small danger" data-f-del="${i}">${t('delete')}</button></div>`).join('')}
 <div class="row"><button class="btn small" id="fAdd">＋ 加伏筆</button>
 <button class="btn small secondary" id="bbSave">${t('save')}</button></div>
 <div class="timeline" style="margin-top:14px">${C.continuityCheck(p.series,p.characters)
   .map(x=>`<div>${x.level==='ok'?'✅':x.level==='warn'?'⚠️':'ℹ️'} ${esc(x.msg)}</div>`).join('')}</div>
 </div>`;
 const saveBible=()=>{b.logline=$('#bbLogline').value;b.world=$('#bbWorld').value;
   b.timeline=$('#bbTimeline').value.split(/\n+/).map(x=>x.trim()).filter(Boolean);
   saveProject();};
 $('#bbSave').onclick=()=>{saveBible();render();toast(t('saved'));};
 $('#bbAssets').onclick=()=>{saveBible();studioTab='assets';render();};
 const bindF=(attr,field,num)=>$$('#tabBody ['+attr+']').forEach(inp=>inp.onchange=()=>{
   b.foreshadows[Number(inp.getAttribute(attr))][field]=num?Number(inp.value)||null:inp.value;saveProject();});
 bindF('data-f-text','text');bindF('data-f-status','status');
 bindF('data-f-planted','plantedEp',true);bindF('data-f-payoff','payoffEp',true);
 $$('#tabBody [data-f-del]').forEach(btn=>btn.onclick=()=>{
   b.foreshadows.splice(Number(btn.dataset.fDel),1);saveProject();render();});
 $('#fAdd').onclick=()=>{saveBible();b.foreshadows.push({id:'f'+Date.now(),text:'新伏筆',plantedEp:1,payoffEp:null,status:'planned'});
   saveProject();render();};
}


/* ---------- Script rewrite centre (single + per-episode) ---------- */
function rewriteContext(){ const ep=(project.kind==='series')?currentEpisode():null;
 return {ep,foreshadows:ep&&project.series.bible?(project.series.bible.foreshadows||[]):[],
   label:ep?('第 '+ep.index+' 集《'+ep.title+'》'):'單集劇本'}; }
function backupScript(label){ project.scriptHistory=C.pushScriptVersion(
  project.scriptHistory||[],project.scenes,label); }
function tabRewrite(el){ const p=project; const ctx=rewriteContext();
 const rs=rewriteState; const est=C.estimateScriptDuration(p.scenes);
 el.innerHTML=`<div class="card"><h2>✍️ ${t('rewriteTitle')}</h2>${specialGuideHtml('rewrite')}
 <p class="muted">${t('rewriteNote')}</p>
 <div class="why">📺 而家改寫緊：<strong>${esc(ctx.label)}</strong> · ${p.scenes.length} 場 ·
 估計時長 ${est.estDuration} 秒（分鏡 ${est.planned} 秒／對白朗讀約 ${est.spokenSec} 秒）· 約 ${est.estShots} 鏡<br>
 <span class="small muted">${esc(est.note)}</span></div>
 <h3>改寫模式</h3>
 <div class="choice-grid" role="group" aria-label="改寫模式">${C.REWRITE_MODES.map(m=>
  `<button class="choice" data-rw-mode="${m.id}" aria-pressed="${rs.mode===m.id}">
   <strong>${esc(m.zh)}</strong><span class="muted small">${m.ai?'需要 AI（自己 Key／本地 Agent）':'本機規則可用，AI 可加強'}</span></button>`).join('')}</div>
 <div class="two">
 <label class="field"><span>目標時長秒數（縮短／擴寫參考）</span>
 <input type="number" id="rwTarget" min="5" max="1800" value="${rs.targetDuration}"></label>
 <div class="field"><span>鎖定選項（改寫唔准郁）</span>
 <div class="switch-row">
 ${[['plot','保留劇情走向'],['characters','角色名／性格'],['foreshadow','伏筆'],['verbatim','經文／原句鎖定段']].map(o=>
  `<label><input type="checkbox" data-rw-lock="${o[0]}" ${rs.locks[o[0]]?'checked':''}> ${o[1]}</label>`).join('')}
 </div></div></div>
 <p class="small muted">逐段鎖定：喺下面每場勾「🔒 鎖定呢段」，經文或原句就一字不改。</p>
 <div class="timeline">${p.scenes.map((sc,i)=>`<div>
  <label class="row" style="justify-content:space-between"><span><strong>第 ${sc.index} 場</strong> · ${esc((sc.dialogue||sc.action||'').slice(0,60))}</span>
  <span><input type="checkbox" data-rw-seglock="${i}" ${sc.locked?'checked':''} style="width:22px;height:22px"> 🔒 鎖定呢段</span></label></div>`).join('')}</div>
 <div class="row">
  <button class="btn" id="rwLocal">🧩 本機改寫（免費，唔使 Key）</button>
  <button class="btn secondary" id="rwAI">✨ AI 改寫（自己 Key／本地 Agent）</button>
 </div>
 <p class="small muted">⚖️ ${t('rewriteCopyright')} AI 改寫傳送前預覽，失敗保留原文；本地 Agent 優先（私隱）。</p>
 <div id="rwResult">${rs.proposals?rewriteDiffHtml():''}</div>
 <h3>🕘 版本歷史（改寫前自動備份）</h3>
 ${(p.scriptHistory||[]).length?(p.scriptHistory||[]).map(v=>`<div class="shot">
   <div class="shot-head"><strong>${esc(v.label)}</strong>
   <span class="badge">${esc(v.at.slice(0,16).replace('T',' '))} · ${v.scenes.length} 場</span></div>
   <button class="btn small secondary" data-rw-restore="${v.id}">回復呢個版本</button></div>`).join('')
  :'<p class="muted small">未有備份版本；第一次改寫前會自動備份。</p>'}
 </div>${adSlot()}`;
 bindAd();
 $$('#tabBody [data-rw-mode]').forEach(b=>b.onclick=()=>{rs.mode=b.dataset.rwMode;render();});
 $$('#tabBody [data-rw-lock]').forEach(c=>c.onchange=()=>{rs.locks[c.dataset.rwLock]=c.checked;});
 $$('#tabBody [data-rw-seglock]').forEach(c=>c.onchange=()=>{
   project.scenes[Number(c.dataset.rwSeglock)].locked=c.checked;saveProject();
   toast(c.checked?'呢段已鎖定，改寫唔會郁':'已解除鎖定');});
 $('#rwTarget').onchange=e=>{rs.targetDuration=Number(e.target.value)||60;};
 const collectLocks=()=>{rs.targetDuration=Number($('#rwTarget').value)||60;};
 $('#rwLocal').onclick=()=>{collectLocks();backupScript('改寫前自動備份（'+rs.mode+'）');
   const r=C.rewriteSegmentsLocal(project.scenes,rs.mode,
     {locks:rs.locks,targetDuration:rs.targetDuration,characters:project.characters,
      foreshadows:ctx.foreshadows,variant:rs.variant});
   rs.proposals=r.proposals;rs.warnings=r.warnings;rs.estBefore=r.estBefore;rs.estAfter=r.estAfter;
   rs.decisions={};saveProject();render();
   toast('本機改寫完成，逐段對照接受／拒絕先套用');};
 $('#rwAI').onclick=()=>{collectLocks();const slot=keyForRole('writer');
   if(!slot){toast('未設定編劇 Agent：去 AI Key 中心加本地 Agent（私隱優先）或免費 Key，或者用本機改寫');
     nav('keys');return;}
   const isLocal=/localhost|127\.0\.0\.1|192\.168\.|10\./.test(slot.base||'');
   const payload=C.buildRewritePrompt(project.scenes,rs.mode,
     {locks:rs.locks,targetDuration:rs.targetDuration,characters:project.characters,
      foreshadows:ctx.foreshadows});
   confirmSend((isLocal?'🔒 本地 Agent：內容唔離開你部機／屋企網絡。\n':'⚠️ 雲端 Agent：以下劇本會傳去你揀嘅供應商，請確認你有權使用。\n')+payload,
   async()=>{backupScript('AI 改寫前自動備份（'+rs.mode+'）');toast(t('loading'));
     try{const out=await aiChat(slot,'你係香港動畫編劇改寫助手，嚴格遵守鎖定要求，逐段輸出 JSON。',payload);
       rs.proposals=C.parseRewriteResponse(out,project.scenes);
       rs.warnings=C.checkRewriteLocks(project.scenes,rs.proposals,rs.locks,project.characters,ctx.foreshadows);
       rs.estBefore=C.estimateScriptDuration(project.scenes);
       rs.estAfter=C.estimateScriptDuration(rs.proposals.map(x=>x.after));
       rs.decisions={};logUsage({provider:slot.provider,task:'劇本改寫',ok:true,estCost:slot.unitPrice||0});
       saveProject();render();toast('AI 改寫完成，逐段確認先套用');}
     catch(e){logUsage({provider:slot.provider,task:'劇本改寫',ok:false,estCost:0});
       toast(t('error')+': '+e.message+'（已保留原文同備份）');}});};
 bindRewriteDiff();
 $$('#tabBody [data-rw-restore]').forEach(b=>b.onclick=()=>{
   const scenes=C.restoreScriptVersion(project.scriptHistory,b.dataset.rwRestore);
   if(!scenes){toast('搵唔到呢個版本');return;}
   backupScript('回復版本前自動備份');
   project.scenes=scenes;rs.proposals=null;saveProject();render();
   toast('已回復版本，分鏡同步更新');});
}
function rewriteDiffHtml(){ const rs=rewriteState;
 return `<h3>🔍 逐段對照（原文 vs 改寫版）</h3>
 ${rs.estBefore?`<div class="estimate">⏱ 改寫前估計 ${rs.estBefore.estDuration} 秒／約 ${rs.estBefore.estShots} 鏡
 → 改寫後（全部接受）估計 ${rs.estAfter.estDuration} 秒／約 ${rs.estAfter.estShots} 鏡。
 套用後分鏡秒數同提示詞即時同步。</div>`:''}
 ${(rs.warnings||[]).map(w=>`<div class="why">⚠️ ${esc(w)}</div>`).join('')}
 ${rs.proposals.map(pr=>{const d=C.diffSegment(pr.before,pr.after);
   const decision=rs.decisions[pr.id]||'pending';
   return `<div class="shot"><div class="shot-head">
   <strong>第 ${pr.index} 段${pr.isNew?'（續寫新增）':''}</strong>
   <span class="badge ${decision==='accept'?'good':decision==='reject'?'':'warm'}">
   ${decision==='accept'?'✅ 已接受':decision==='reject'?'↩️ 已拒絕':d.changed?'待確認':'無改動'}</span></div>
   <p class="small muted">${esc(pr.note||'')}</p>
   <div class="two">
    <div><strong>原文</strong>${pr.before?`<pre class="prompt">動作：${esc(pr.before.action||'')}
對白：${esc(pr.before.dialogue||'（無）')}
秒數：${pr.before.seconds}</pre>`:'<pre class="prompt">（新增段落）</pre>'}</div>
    <div><strong>改寫版</strong><pre class="prompt">動作：${esc(pr.after.action||'')}
對白：${esc(pr.after.dialogue||'（無）')}
秒數：${pr.after.seconds}</pre></div>
   </div>
   <div class="row">
    <button class="btn small" data-rw-accept="${pr.id}">✅ 接受呢段</button>
    <button class="btn small secondary" data-rw-reject="${pr.id}">↩️ 拒絕呢段</button>
    <button class="btn small secondary" data-rw-redo="${pr.index-1}">🔁 再改一次</button>
   </div></div>`;}).join('')}
 <div class="row">
  <button class="btn small secondary" id="rwAcceptAll">全部接受（逐段已對照）</button>
  <button class="btn small secondary" id="rwRejectAll">全部拒絕</button>
  <button class="btn warm" id="rwApply">套用已接受段落</button>
 </div>`; }
function bindRewriteDiff(){ const rs=rewriteState; if(!rs.proposals)return;
 $$('#tabBody [data-rw-accept]').forEach(b=>b.onclick=()=>{rs.decisions[b.dataset.rwAccept]='accept';render();});
 $$('#tabBody [data-rw-reject]').forEach(b=>b.onclick=()=>{rs.decisions[b.dataset.rwReject]='reject';render();});
 $$('#tabBody [data-rw-redo]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.rwRedo);
   rs.variant=(rs.variant||0)+1;
   const scene=project.scenes[i]||rs.proposals[i].before;
   if(!scene){toast('續寫段請拒絕後再生成');return;}
   const r=C.rewriteSegmentsLocal([scene],rs.mode,{locks:rs.locks,
     targetDuration:rs.targetDuration,characters:project.characters,
     foreshadows:rewriteContext().foreshadows,variant:rs.variant});
   const np=r.proposals[0]; np.id=rs.proposals[i].id; np.index=rs.proposals[i].index;
   rs.proposals[i]=np; delete rs.decisions[np.id]; render();toast('呢段已再改一次');});
 const aa=$('#rwAcceptAll'); if(aa)aa.onclick=()=>{rs.proposals.forEach(pr=>rs.decisions[pr.id]='accept');render();};
 const ra=$('#rwRejectAll'); if(ra)ra.onclick=()=>{rs.proposals.forEach(pr=>rs.decisions[pr.id]='reject');render();};
 const ap=$('#rwApply'); if(ap)ap.onclick=()=>{
   const accepted=rs.proposals.filter(pr=>rs.decisions[pr.id]==='accept').length;
   if(!accepted){toast('未接受任何段落，唔會覆蓋原文');return;}
   backupScript('套用改寫前自動備份');
   project.scenes=C.applyRewriteDecisions(project.scenes,rs.proposals,rs.decisions);
   const est=C.estimateScriptDuration(project.scenes);
   project.duration=Math.max(5,Math.round(est.planned));
   rs.proposals=null;rs.decisions={};saveProject();studioTab='board';render();
   toast('已套用 '+accepted+' 段，分鏡同提示詞已同步；估計 '+est.estDuration+' 秒／約 '+est.estShots+' 鏡');};
}


/* ---------- Multi-language versions ---------- */
function langScopeKey(p){ const ep=(p.kind==='series'&&p.series)?
  (p.series.episodes||[]).find(e=>e.id===p.currentEpisodeId):null;
 return ep?ep.id:'single'; }
function ensureLanguages(){ if(!project.languages)
  project.languages={main:'yue-HK',versions:{}};
 return project.languages; }
function langEpData(code,create){ const langs=ensureLanguages();
 const scope=langScopeKey(project);
 if(!langs.versions[code]){ if(!create)return null;
   langs.versions[code]={code,episodes:{}}; }
 const ver=langs.versions[code];
 if(!ver.episodes[scope]){ if(!create)return null;
   const ep=currentEpisode();
   ver.episodes[scope]={title:ep?ep.title:(project.title||''),coverTitle:project.title||'',
     publishCopy:'',lines:C.deriveLanguageLines(project.scenes,code),
     qc:{listened:false,sync:false,locale:false},done:false,voiceName:''}; }
 return ver.episodes[scope]; }
function speakLine(text,code,voiceName){ try{ speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(text);
 const voices=speechSynthesis.getVoices();
 const matched=C.voicesForLang(voices.map(v=>({name:v.name,lang:v.lang})),code);
 const chosen=voices.find(v=>v.name===voiceName)||
   voices.find(v=>matched.some(m=>m.name===v.name));
 if(chosen)u.voice=chosen; u.lang=C.langPreset(code).ttsLang; u.rate=0.95;
 speechSynthesis.speak(u);
 if(!chosen)toast('⚠️ 呢部裝置本機冇 '+code+' 聲線，已用預設聲試聽；正式配音請外接自己 Key／本地 TTS，唔好信檔名標示語言');
 }catch(e){toast(t('error'));} }
function tabLanguages(el){ const p=project; const langs=ensureLanguages();
 const ep=currentEpisode(); const scopeLabel=ep?('第 '+ep.index+' 集《'+ep.title+'》'):'單集';
 const codes=Object.keys(langs.versions);
 const voices=('speechSynthesis' in window)?speechSynthesis.getVoices():[];
 el.innerHTML=`<div class="card"><h2>🌍 ${t('languagesTitle')}</h2>${specialGuideHtml('languages')}
 <p class="muted">${t('languagesNote')}</p>
 <div class="why">🎬 而家處理緊：<strong>${esc(scopeLabel)}</strong> · 畫面／分鏡共用，唔使重做。
 本地化改寫唔係直譯：逐版調整用字口音，逐句對照主版，未翻譯同過長句會標記。</div>
 <div class="two">
 <label class="field"><span>主語言</span><select id="langMain">
 ${C.LANG_VERSIONS.map(l=>`<option value="${l.code}" ${langs.main===l.code?'selected':''}>${esc(l.zh)} ${l.code}</option>`).join('')}
 </select></label>
 <div class="field"><span>加語言版本</span><div class="row">
 ${C.LANG_VERSIONS.map(l=>`<button class="btn small ${langs.versions[l.code]?'secondary':''}" data-lang-add="${l.code}">
  ${langs.versions[l.code]?'✓ ':''}${esc(l.zh)}</button>`).join('')}</div></div></div>
 <div class="row"><input type="text" id="langCustomCode" placeholder="自訂語言代碼，例如 ja-JP" style="flex:1;min-width:180px">
 <button class="btn small secondary" id="langCustomAdd">加自訂語言（進階）</button>
 <button class="btn small" id="langBatch">📦 全系列按語言批量匯出包 ZIP</button></div>
 <p class="small muted">匯出命名：EP01_yue-HK.mp4、EP01_zh-CN-subtitles.srt、EP01_zh-TW-cover.png、EP01_en-publish.txt。
 語言 QC 要逐版聽清語言啱唔啱、字幕同步、用字地區化，打勾先可以標完成——唔信檔名標示。</p>
 ${codes.length?codes.map(code=>langVersionHtml(code,voices)).join('')
  :'<p class="muted">未有語言版本，撳上面加廣東話／普通話／台灣繁體／英文版。</p>'}
 </div>${adSlot()}`;
 bindAd();
 $('#langMain').onchange=e=>{langs.main=e.target.value;saveProject();render();};
 $$('#tabBody [data-lang-add]').forEach(b=>b.onclick=()=>{
   langEpData(b.dataset.langAdd,true);saveProject();render();
   toast('已衍生 '+b.dataset.langAdd+' 版（本機本地化，英文／自訂要 AI 或手動翻譯）');});
 $('#langCustomAdd').onclick=()=>{const code=$('#langCustomCode').value.trim();
   if(!/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(code)){toast('語言代碼格式例如 ja-JP、ko-KR');return;}
   langEpData(code,true);saveProject();render();};
 $('#langBatch').onclick=()=>exportLanguageBatch();
 codes.forEach(code=>bindLangVersion(code));
}
function langVersionHtml(code,voices){ const data=langEpData(code,false);
 if(!data)return ''; const preset=C.langPreset(code);
 const check=C.checkLanguageLines(data.lines,code);
 const matched=C.voicesForLang(voices.map(v=>({name:v.name,lang:v.lang})),code);
 const ep=currentEpisode();
 return `<div class="shot"><div class="shot-head">
 <strong>🌐 ${esc(preset.zh)} ${esc(code)}</strong>
 <span class="badge ${data.done?'good':check.ready?'warm':''}">${data.done?'✅ QC 完成':check.ready?'待 QC 打勾':'未翻譯 '+check.untranslated+' 句 · 警告 '+check.warnings}</span></div>
 <div class="three">
 <label class="field"><span>集名（呢版）</span><input type="text" data-lv-title="${code}" value="${esc(data.title||'')}"></label>
 <label class="field"><span>封面標題</span><input type="text" data-lv-cover="${code}" value="${esc(data.coverTitle||'')}"></label>
 <label class="field"><span>TTS 聲線（本機按語言篩選）</span><select data-lv-voice="${code}">
  <option value="">自動${matched.length?'（本機有 '+matched.length+' 把啱語言聲線）':'（⚠️ 本機無啱語言聲線，要外接）'}</option>
  ${matched.map(v=>`<option value="${esc(v.name)}" ${data.voiceName===v.name?'selected':''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')}
 </select></label></div>
 <label class="field"><span>發布文案（呢版）</span><textarea data-lv-publish="${code}" placeholder="標題、描述、標籤…">${esc(data.publishCopy||'')}</textarea></label>
 <p class="small muted">${matched.length?'🔊 本機有啱語言聲線，可逐句試聽。':'⚠️ 誠實標示：呢部裝置本機無 '+esc(code)+' 聲線，正式配音要用自己 Key／本地 TTS 交接，唔好扮有。'}
 對口型只做交接提示（附對白音檔俾支援口型平台），本平台唔扮做到對口型。</p>
 ${check.issues.length?`<div class="timeline">${check.issues.map(x=>`<div>⚠️ ${esc(x.msg)}</div>`).join('')}</div>`:''}
 <div class="row">
  <button class="btn small" data-lv-derive="${code}">🧩 本機本地化衍生</button>
  <button class="btn small secondary" data-lv-ai="${code}">✨ AI 本地化改寫</button>
  <button class="btn small secondary" data-lv-srt="${code}">⬇ SRT</button>
  <button class="btn small secondary" data-lv-vtt="${code}">⬇ VTT</button>
  <button class="btn small secondary" data-lv-bi="${code}">⬇ 雙語字幕（主+呢版）</button>
  <button class="btn small secondary" data-lv-burn="${code}">🎬 燒入字幕樣片（呢版）</button>
  <button class="btn small secondary" data-lv-pack="${code}">📦 呢版成包 ZIP</button>
 </div>
 <details ${check.untranslated?'open':''}><summary>逐句對照主版（${data.lines.length} 句）</summary>
 ${data.lines.map((line,i)=>{const li=check.issues.filter(x=>x.index===line.index);
   return `<div class="shot" style="margin:10px 0">
   <div class="shot-head"><strong>第 ${line.index} 句</strong>
   ${line.untranslated?'<span class="badge warm">未翻譯</span>':''}
   ${li.map(x=>'<span class="badge warm">'+esc(x.type)+'</span>').join('')}</div>
   <p class="small muted">主版：${esc(line.sourceDialogue||'（無對白）')}</p>
   <div class="two">
   <label class="field"><span>對白／旁白（${esc(code)}）</span>
   <input type="text" data-lv-dia="${code}:${i}" value="${esc(line.dialogue||'')}"></label>
   <label class="field"><span>字幕（建議 ≤${preset.subtitleMax} 字）</span>
   <input type="text" data-lv-sub="${code}:${i}" value="${esc(line.subtitle||'')}"></label></div>
   <button class="btn small secondary" data-lv-speak="${code}:${i}">🔊 逐句試聽</button>
   </div>`;}).join('')}
 </details>
 <h4>✅ 語言 QC 清單（打勾先標完成）</h4>
 <div class="switch-row">
 ${[['listened','逐句聽清，語言真係啱（唔信檔名）'],['sync','字幕同旁白同步'],['locale','用字地區化啱當地習慣']].map(o=>
  `<label><input type="checkbox" data-lv-qc="${code}:${o[0]}" ${data.qc[o[0]]?'checked':''}> ${o[1]}</label>`).join('')}
 </div>
 <button class="btn small" data-lv-done="${code}" ${C.languageQcComplete(data.qc)?'':'disabled'}>
 ${data.done?'✅ 已標完成':'標記呢版完成（QC 齊先撳得）'}</button>
 <span class="small muted">檔案名預覽：${esc(C.exportFileName(ep?ep.index:null,code,'video','mp4'))}</span>
 </div>`; }
function bindLangVersion(code){ const data=langEpData(code,false); if(!data)return;
 const ep=currentEpisode(); const base=C.exportFileName(ep?ep.index:null,code,'video','mp4').replace(/\.mp4$/,'');
 const on=(attr,fn)=>$$('#tabBody ['+attr+'="'+code+'"]').forEach(el=>fn(el));
 on('data-lv-title',el=>el.onchange=()=>{data.title=el.value;saveProject();});
 on('data-lv-cover',el=>el.onchange=()=>{data.coverTitle=el.value;saveProject();});
 on('data-lv-publish',el=>el.onchange=()=>{data.publishCopy=el.value;saveProject();});
 on('data-lv-voice',el=>el.onchange=()=>{data.voiceName=el.value;saveProject();});
 $$('#tabBody [data-lv-dia^="'+code+':"]').forEach(inp=>inp.onchange=()=>{
   const i=Number(inp.dataset.lvDia.split(':')[1]);data.lines[i].dialogue=inp.value;
   data.lines[i].untranslated=!inp.value.trim()&&!!data.lines[i].sourceDialogue.trim();
   saveProject();render();});
 $$('#tabBody [data-lv-sub^="'+code+':"]').forEach(inp=>inp.onchange=()=>{
   const i=Number(inp.dataset.lvSub.split(':')[1]);data.lines[i].subtitle=inp.value;saveProject();});
 $$('#tabBody [data-lv-speak^="'+code+':"]').forEach(b=>b.onclick=()=>{
   const i=Number(b.dataset.lvSpeak.split(':')[1]);
   speakLine(data.lines[i].dialogue||data.lines[i].subtitle,code,data.voiceName);});
 $$('#tabBody [data-lv-qc^="'+code+':"]').forEach(c=>c.onchange=()=>{
   data.qc[c.dataset.lvQc.split(':')[1]]=c.checked;
   if(!C.languageQcComplete(data.qc))data.done=false;saveProject();render();});
 on('data-lv-done',el=>el.onclick=()=>{if(!C.languageQcComplete(data.qc)){toast('QC 未打齊勾，唔可以標完成');return;}
   data.done=true;saveProject();render();toast(code+' 版 QC 完成');});
 on('data-lv-derive',el=>el.onclick=()=>{
   data.lines=C.deriveLanguageLines(project.scenes,code);saveProject();render();
   toast(code+' 已本機本地化衍生，未翻譯句已標記');});
 on('data-lv-srt',el=>el.onclick=()=>downloadText(base+'-subtitles.srt',C.buildSrtFromLines(data.lines,code)));
 on('data-lv-vtt',el=>el.onclick=()=>downloadText(base+'-subtitles.vtt',C.buildVttFromLines(data.lines,code),'text/vtt;charset=utf-8'));
 on('data-lv-bi',el=>el.onclick=()=>{const langs=ensureLanguages();
   const mainData=langEpData(langs.main,true);
   downloadText(base+'-bilingual.srt',C.buildBilingualSrt(mainData.lines,data.lines,langs.main,code));});
 on('data-lv-burn',el=>el.onclick=()=>{project.burnLang=code;saveProject();studioTab='animate';render();
   toast('樣片字幕已切換做 '+code+' 版燒入，渲染下載即係呢版（檔名建議 '+base+'.mp4）');});
 on('data-lv-pack',el=>el.onclick=()=>exportLanguagePack(code));
 on('data-lv-ai',el=>el.onclick=()=>{const slot=keyForRole('writer');
   if(!slot){toast('未設定編劇 Agent：去 AI Key 中心加本地 Agent 或免費 Key，或者手動翻譯逐句填');
     nav('keys');return;}
   const payload=C.buildLocalizePrompt(project.scenes,code,{});
   confirmSend(payload,async()=>{toast(t('loading'));
     try{const out=await aiChat(slot,'你係影視本地化譯者，唔直譯，用當地自然用字，逐句輸出 JSON。',payload);
       data.lines=C.parseLocalizeResponse(out,data.lines);
       logUsage({provider:slot.provider,task:'本地化 '+code,ok:true,estCost:slot.unitPrice||0});
       saveProject();render();toast(code+' AI 本地化完成，請逐句對照同 QC');}
     catch(e){toast(t('error')+': '+e.message+'（已保留原版）');}});});
}
function languagePackFiles(code,ep,epData,scenes){
 const idx=ep?ep.index:null; const enc=new TextEncoder();
 const base=C.exportFileName(idx,code,'video','mp4').replace(/\.mp4$/,'');
 const script=[(epData.title||''),'',...epData.lines.map(l=>l.index+'. '+(l.dialogue||'（未翻譯）'))].join('\n');
 return [
  {name:base+'-script.txt',data:enc.encode(script)},
  {name:base+'-subtitles.srt',data:enc.encode(C.buildSrtFromLines(epData.lines,code))},
  {name:base+'-subtitles.vtt',data:enc.encode(C.buildVttFromLines(epData.lines,code))},
  {name:base+'-cover.txt',data:enc.encode('封面標題：'+(epData.coverTitle||'')+'\n集名：'+(epData.title||''))},
  {name:base+'-publish.txt',data:enc.encode(epData.publishCopy||'')},
  {name:base+'-README.txt',data:enc.encode('影片檔請用燒入字幕樣片渲染後改名做 '+base+'.mp4\n'+
    '語言 QC：聽清語言、字幕同步、用字地區化，唔好信檔名標示。\nQC 狀態：'+(epData.done?'完成':'未完成'))}
 ]; }
function exportLanguagePack(code){ const ep=currentEpisode(); const data=langEpData(code,false);
 if(!data)return; const files=languagePackFiles(code,ep,data,project.scenes);
 const base=C.exportFileName(ep?ep.index:null,code,'video','mp4').replace(/\.mp4$/,'');
 download(base+'-pack.zip',zipStore(files)); toast(code+' 成包已下載'); }
function exportLanguageBatch(){ const langs=ensureLanguages(); const codes=Object.keys(langs.versions);
 if(!codes.length){toast('先加語言版本');return;}
 const enc=new TextEncoder(); const files=[];
 const eps=project.kind==='series'&&project.series?project.series.episodes:[null];
 eps.forEach(ep=>{ codes.forEach(code=>{ const ver=langs.versions[code];
   const scope=ep?ep.id:'single'; let data=ver.episodes&&ver.episodes[scope];
   if(!data){ const scenes=ep?(ep.scenes&&ep.scenes.length?ep.scenes:
       C.episodeScriptSkeleton(ep,{characters:project.characters})):project.scenes;
     data={title:ep?ep.title:project.title,coverTitle:project.title,publishCopy:'',
       lines:C.deriveLanguageLines(scenes,code),qc:{},done:false};
     ver.episodes=ver.episodes||{}; ver.episodes[scope]=data; }
   files.push(...languagePackFiles(code,ep,data,null)); }); });
 files.push({name:'MANIFEST.txt',data:enc.encode(C.languagePackManifest(project).join('\n'))});
 saveProject();
 download((project.title||'anistage')+'-all-languages.zip',zipStore(files));
 toast('全系列按語言批量包已下載（'+files.length+' 檔，影片逐版渲染後按 MANIFEST 改名）'); }


/* ---------- Character design centre ---------- */
function tabCharacter(el){ const p=project;
el.innerHTML=`<div class="card"><h2>👤 ${t('tabCharacter')}設計中心</h2>
<p class="muted small">角色規格先確認、後生成：填齊規格先出 turnaround／表情表提示詞，唔好邊生成邊改樣。
同資產庫、系列聖經打通；改設計會提示影響邊幾集。</p>
${(p.characters||[]).map(c=>{const idc=C.identityCard(c);return `<div class="why">🪪 <strong>角色身份卡</strong>：${esc(idc.packText)} ${idc.ready?'✅ 已齊，逐鏡自動帶入':'⚠️ 未齊：加參考圖同錨點先鎖得穩'}</div>`;}).join('')}
<div class="row"><button class="btn small" id="chAdd">${t('addCharacter')}</button>
<button class="btn small secondary" id="chExportAll">⬇ 全部角色設計匯出包</button></div>
${(p.characters||[]).map((c,i)=>{const spec=C.characterSpecScore(c);
const sil=C.silhouetteCheck(c); const safety=C.childSafetyCheck(c,p.audience);
const aff=p.kind==='series'&&p.series?C.affectedEpisodes(p.series,c.name):[];
const pack=C.characterPromptPack(c,p.style);
return `<div class="shot"><div class="shot-head">
<strong>@${esc(c.name)}</strong>
<span class="badge ${spec.score>=80?'good':'warm'}">規格完整度 ${spec.score}%</span>
<span class="badge">剪影辨識 ${sil.score} · ${esc(sil.level)}</span>
${aff.length?`<span class="badge">出現於第 ${aff.join('、')} 集</span>`:''}</div>
${spec.missing.length?`<p class="small muted">未填：${esc(spec.missing.join('、'))}</p>`:''}
${sil.tips.map(x=>`<div class="why">✂️ 剪影建議：${esc(x)}</div>`).join('')}
${safety.map(x=>`<div class="why">🧒 ${esc(x)}</div>`).join('')}
${c.refImage?`<img class="frame-img" src="${c.refImage}" alt="${esc(c.name)} 參考圖" style="max-width:220px">`:''}
<div class="three">
${[['name','名稱'],['age','年齡'],['body','身形'],['hairStyle','髮型'],['hairColor','髮色'],
['eyeColor','瞳色'],['signature','標誌特徵'],['palette','配色板（主色／副色）'],
['silhouette','剪影特徵']].map(f=>
`<label class="field"><span>${f[1]}</span><input type="text" data-ch="${i}:${f[0]}" value="${esc(c[f[0]]||'')}"></label>`).join('')}
</div>
<div class="two">
<label class="field"><span>外貌</span><input type="text" data-ch="${i}:appearance" value="${esc(c.appearance||'')}"></label>
<label class="field"><span>性格</span><input type="text" data-ch="${i}:personality" value="${esc(c.personality||'')}"></label>
<label class="field"><span>服裝</span><input type="text" data-ch="${i}:outfit" value="${esc(c.outfit||'')}"></label>
<label class="field"><span>服裝層次（內／中／外／配件）</span><input type="text" data-ch="${i}:outfitLayers" value="${esc(c.outfitLayers||'')}"></label>
<label class="field"><span>🔒 鎖定特徵</span><input type="text" data-ch="${i}:locked" value="${esc(c.locked||'')}"></label>
<label class="field"><span>聲線檔案（口音／音色）</span><input type="text" data-ch="${i}:voice" value="${esc(c.voice||'')}" placeholder="廣東話少女聲，溫暖"></label>
<label class="field"><span>語速</span><input type="text" data-ch="${i}:voiceRate" value="${esc(c.voiceRate||'')}" placeholder="正常／偏慢"></label>
<label class="field"><span>口頭禪</span><input type="text" data-ch="${i}:catchphrase" value="${esc(c.catchphrase||'')}"></label>
</div>
<div class="row">
${[['turnaround','三視 Turnaround'],['expressions','表情表'],['poses','動作姿勢表']].map(x=>
`<label class="btn small secondary" style="cursor:pointer">${x[1]}參考圖槽
<input type="file" accept="image/*" class="sr" data-ch-ref="${i}:${x[0]}"></label>`).join('')}
<button class="btn small" data-ch-pack="${i}">⬇ 角色設計包（提示詞）</button>
</div>
<p class="small muted">參考圖槽：${['turnaround','expressions','poses'].map(k=>
k+' '+(c[k+'Ref']?'✓ 已有':'未有')).join(' · ')}；服裝變體提示詞喺設計包入面（日常／冒險／節日／年齡變化）。</p>
<details><summary>生成提示詞預覽（規格確認後先生成）</summary>
<pre class="prompt">Turnaround EN: ${esc(pack.turnaround.en)}
表情表：${esc(pack.expressions.zh)}
姿勢表：${esc(pack.poses.zh)}</pre></details>
</div>`;}).join('')}
<h3>🕸 角色關係圖</h3>
<div class="timeline">${(p.relationships||[]).length?(p.relationships||[]).map((r,i)=>
`<div><strong>@${esc(r.from)}</strong> — ${esc(r.type)} → <strong>@${esc(r.to)}</strong>
<button class="btn small danger" data-rel-del="${i}">${t('delete')}</button></div>`).join('')
:'<p class="muted small">未有關係，喺下面加（朋友／家人／對手／師徒…）。</p>'}</div>
<div class="three">
<label class="field"><span>角色 A</span><select id="relFrom">${(p.characters||[]).map(c=>`<option>${esc(c.name)}</option>`).join('')}</select></label>
<label class="field"><span>關係</span><input type="text" id="relType" placeholder="朋友"></label>
<label class="field"><span>角色 B</span><select id="relTo">${(p.characters||[]).map(c=>`<option>${esc(c.name)}</option>`).join('')}</select></label>
</div>
<button class="btn small" id="relAdd">＋ 加關係</button>
<p class="small muted">逐鏡一致性清單（髮型／服裝／配色／標誌物）喺分鏡安排頁逐鏡打勾；改角色設計後記得返去檢查受影響集數。</p>
</div>`;
$$('#tabBody [data-ch]').forEach(inp=>inp.onchange=()=>{
const [i,field]=inp.dataset.ch.split(':'); const c=project.characters[Number(i)];
const oldName=c.name; c[field]=inp.value; saveProject();
let msg='角色設計已更新，資產庫同提示詞同步';
if(project.kind==='series'&&project.series){
const aff=[...new Set([...C.affectedEpisodes(project.series,oldName),
...C.affectedEpisodes(project.series,c.name)])].sort((a,b)=>a-b);
if(aff.length)msg='⚠️ 改咗 @'+c.name+' 設計，影響第 '+aff.join('、')+' 集，逐集檢查一致性';}
toast(msg); render();});
$$('#tabBody [data-ch-ref]').forEach(inp=>inp.onchange=()=>{
const [i,kind]=inp.dataset.chRef.split(':'); const f=inp.files[0]; if(!f)return;
const r=new FileReader(); r.onload=()=>{project.characters[Number(i)][kind+'Ref']=r.result;
saveProject();render();toast('參考圖已存本機');}; r.readAsDataURL(f);});
$$('#tabBody [data-ch-pack]').forEach(b=>b.onclick=()=>{
const c=project.characters[Number(b.dataset.chPack)];
downloadText(c.name+'-character-design-pack.txt',characterDesignPackText(c));});
$('#chAdd').onclick=()=>{project.characters.push({name:'新角色'+(project.characters.length+1),
appearance:'',outfit:'',personality:'',locked:''});saveProject();render();};
$('#chExportAll').onclick=()=>downloadText((p.title||'anistage')+'-all-characters.txt',
(p.characters||[]).map(characterDesignPackText).join('\n\n=====\n\n'));
$$('#tabBody [data-rel-del]').forEach(b=>b.onclick=()=>{
project.relationships.splice(Number(b.dataset.relDel),1);saveProject();render();});
const relAdd=$('#relAdd'); if(relAdd)relAdd.onclick=()=>{
project.relationships=project.relationships||[];
project.relationships.push({from:$('#relFrom').value,type:$('#relType').value.trim()||'朋友',
to:$('#relTo').value});saveProject();render();};
}
function characterDesignPackText(c){ const pack=C.characterPromptPack(c,project.style);
const spec=C.characterSpecScore(c); const sil=C.silhouetteCheck(c);
return ['角色設計包：@'+c.name,'規格完整度 '+spec.score+'%（未填：'+spec.missing.join('、')+'）',
'剪影辨識 '+sil.score+' '+sil.level,
'年齡 '+(c.age||'')+' 身形 '+(c.body||'')+' 髮型 '+(c.hairStyle||'')+' 髮色 '+(c.hairColor||'')+
' 瞳色 '+(c.eyeColor||'')+' 標誌 '+(c.signature||''),
'服裝 '+(c.outfit||'')+' 層次 '+(c.outfitLayers||'')+' 配色 '+(c.palette||''),
'聲線 '+(c.voice||'')+' 語速 '+(c.voiceRate||'')+' 口頭禪 '+(c.catchphrase||''),
'','',pack.turnaround.en,pack.turnaround.zh,
'','',pack.expressions.en,pack.expressions.zh,
'','',pack.poses.en,pack.poses.zh,
'','',
'日常：'+pack.outfits.daily.en,'冒險：'+pack.outfits.battle.en,
'節日：'+pack.outfits.festival.en,'年齡變化：'+pack.outfits.ageChange.en,
'','俾唔同模型用：Vidu／Kling／即夢上載三視圖做角色參考，提示詞寫清邊張係邊個角色；本地 ComfyUI 用 IPAdapter 參考。',
'兒童角色安全：年齡合適服裝、唔性感化，唔好公開真兒童相片。'].join('\n');}


/* ---------- Consistency guard ---------- */
function tabConsistency(el){ const p=project;
 const bible=p.styleBible; const recipe=bible?bible.recipe:C.defaultStyleRecipe(p);
 const dash=C.consistencyDashboard(p);
 const eps=p.kind==='series'&&p.series?p.series.episodes:[{index:1,scenes:p.scenes}];
 const golden=C.selectGoldenReferences(eps);
 const queue=C.retakeQueue(p.scenes,p.characters,bible);
 el.innerHTML=`<div class="card"><h2>🛡 ${t('tabConsistency')}系統</h2>
 <div class="why">誠實講：生成模型唔保證 100% 唔漂移。呢度做<strong>預防</strong>（畫風凍結＋身份錨點＋參考圖）→
 <strong>偵測</strong>（逐鏡 QC 評分）→<strong>重拍閉環</strong>（低分自動入佇列＋修正提示詞），唔承諾零漂移。</div>
 <h3>🎨 畫風聖經 ${bible?'（已凍結 v'+bible.version+'）':'（未凍結）'}</h3>
 <div class="three">
 ${[['line','線條'],['shading','上色'],['proportions','比例'],['lighting','光影'],
    ['palette','配色'],['seed','種子 Seed'],['model','建議模型'],['modelVersion','模型版本']]
   .map(f=>`<label class="field"><span>${f[1]}</span>
   <input type="text" id="sb-${f[0]}" value="${esc(recipe[f[0]]==null?'':recipe[f[0]])}"></label>`).join('')}
 <label class="field"><span>負面提示詞</span><input type="text" id="sb-negative" value="${esc(recipe.negative||'')}"></label>
 </div>
 <div class="row"><button class="btn" id="sbFreeze">${bible?'🔒 開新版本凍結（提示影響集數）':'🔒 確認凍結畫風聖經'}</button>
 ${bible?'<span class="badge good">每鏡提示詞自動注入凍結配方，唔俾逐鏡手改走樣</span>':''}</div>
 ${bible?`<pre class="prompt">${esc(C.styleRecipeText(bible))}</pre>`:''}
 <h3>⚓ 角色身份錨點（每角色 3–5 個不可變）</h3>
 ${(p.characters||[]).map(c=>`<div class="shot"><strong>@${esc(c.name)}</strong>
  <div class="row" style="margin-top:8px">${C.characterAnchors(c).map(a=>
   `<span class="badge warm">⚓ ${esc(a)}</span>`).join('')||'<span class="muted small">未有錨點，去角色設計頁填髮型／瞳色／標誌／配色／剪影</span>'}</div>
  <p class="small muted">逐鏡提示詞自動帶錨點＋參考圖包（輸出頁下載）。全系列建議同一模型同一版本生成。</p></div>`).join('')}
 <div class="three">
 <label class="field"><span>而家用緊模型</span><input type="text" id="modelPrev" value="${esc(recipe.model||'')}" placeholder="Kling"></label>
 <label class="field"><span>想轉去模型</span><input type="text" id="modelNew" placeholder="Vidu"></label>
 <label class="field"><span>新版本</span><input type="text" id="modelNewVer" placeholder="版本"></label></div>
 <button class="btn small secondary" id="modelCheck">檢查轉模型風險</button>
 <div id="modelWarn" class="small" aria-live="polite"></div>
 <h3>🏆 黃金參考集（第一集定版基準）</h3>
 <p class="small muted">之後每集關鍵幀同基準並排對照：左基準、右今集同類鏡，逐項 QC 先出影片。</p>
 <div class="frame-grid">${golden.map(g=>`<div class="shot" style="margin:0">
   ${g.frame?`<img class="frame-img" src="${g.frame}" alt="${esc(g.label)}">`
     :'<div class="why" style="text-align:center">第一集關鍵幀未生成<br><span class="small muted">去關鍵幀頁生成後自動做基準</span></div>'}
   <p><strong>${esc(g.label)}</strong><br><span class="small muted">${esc((g.action||'').slice(0,70))}</span></p></div>`).join('')}</div>
 <h3>📊 全系列一致性儀表板</h3>
 <div class="timeline">${dash.perEpisode.map(e=>`<div>第 ${e.episode} 集《${esc(e.title||'')}》：
  平均分 <strong>${e.avg==null?'未評分':e.avg}</strong>（已評 ${e.scored} 鏡，重拍 ${e.retakes} 鏡）</div>`).join('')}
 ${dash.worstItem?`<div>⚠️ 最易走樣項目：<strong>${esc(dash.worstItem.zh)}</strong>（輕微 ${dash.worstItem.minor} 次、重拍 ${dash.worstItem.retake} 次）</div>`:''}
 <div>${esc(dash.honestNote)}</div></div>
 <h3>🔍 逐鏡漂移 QC（今集／單集）</h3>
 ${p.scenes.map((sc,i)=>{const qc=C.scoreShotQC(sc.driftQc);return `<div class="shot">
  <div class="shot-head"><strong>鏡 ${sc.index}</strong>
  <span class="badge ${qc.needsRetake?'warm':qc.score!=null?'good':''}">${qc.score==null?'未評分':qc.score+' 分 · '+esc(qc.label)}</span></div>
  ${sc.frame?`<img class="frame-img" src="${sc.frame}" alt="鏡 ${sc.index}" style="max-width:320px">`:''}
  <div class="three">${C.QC_ITEMS.map(([key,zh])=>`<label class="field"><span>${zh}</span>
   <select data-qc="${i}:${key}"><option value="">未評</option>
   ${[['pass','合格'],['minor','輕微偏差'],['retake','重拍']].map(o=>
    `<option value="${o[0]}" ${sc.driftQc&&sc.driftQc[key]===o[0]?'selected':''}>${o[1]}</option>`).join('')}
   </select></label>`).join('')}</div></div>`;}).join('')}
 <h3>🔁 重拍佇列（低分自動入）</h3>
 ${queue.length?queue.map(q=>`<div class="shot"><strong>鏡 ${q.index} · ${q.score} 分</strong>
  <p class="small">${esc(q.advice)}</p><pre class="prompt">${esc(q.fixPrompt)}</pre></div>`).join('')
  :'<p class="muted">暫時冇低分鏡頭入佇列。逐鏡評分後自動更新。</p>'}
 <h3>🎯 生成策略建議</h3>
 <div class="timeline">${C.GENERATION_STRATEGY.map(x=>`<div>${esc(x)}</div>`).join('')}</div>
 </div>`;
 $('#sbFreeze').onclick=()=>{ const r={};
   ['line','shading','proportions','lighting','palette','seed','model','modelVersion','negative']
     .forEach(k=>{r[k]=$('#sb-'+k).value;});
   const affected=p.kind==='series'&&p.series?p.series.episodes.length:1;
   if(bible&&!confirm('開新畫風版本會影響全系列 '+affected+' 集嘅提示詞，舊版會保留喺歷史。確定？'))return;
   p.styleBible=C.freezeStyleBible(p,r); saveProject(); render();
   toast('畫風聖經已凍結 v'+p.styleBible.version+'，每鏡提示詞自動注入'); };
 $('#modelCheck').onclick=()=>{ const r=C.checkModelSwitch(
   $('#modelPrev').value.trim(),$('#modelNew').value.trim(),
   recipe.modelVersion,$('#modelNewVer').value.trim());
   $('#modelWarn').innerHTML='<div class="why">'+esc(r.msg)+
     (r.testShot?'<br>'+esc(r.testShot):'')+'</div>'; };
 $$('#tabBody [data-qc]').forEach(sel=>sel.onchange=()=>{
   const [i,key]=sel.dataset.qc.split(':'); const sc=project.scenes[Number(i)];
   sc.driftQc=sc.driftQc||{}; if(sel.value)sc.driftQc[key]=sel.value; else delete sc.driftQc[key];
   saveProject(); render(); });
}


/* ---------- ComfyUI centre (user's own service) ---------- */
function comfyBase(){ return (comfyState.base||'http://localhost:8188').replace(/\/$/,''); }
async function comfyFetch(path,opts){
  const res=await fetch(comfyBase()+path,opts||{});
  if(!res.ok)throw new Error('HTTP '+res.status);
  return res; }
function tabComfy(el){ const p=project; const cs=comfyState;
 const queue=C.retakeQueue(p.scenes,p.characters,p.styleBible);
 el.innerHTML=`<div class="card"><h2>🧩 ${t('tabComfy')}</h2>
 <div class="why">誠實架構：網站唔可以內嵌 ComfyUI 本體。呢度連接<strong>你自己部機嘅 ComfyUI 服務</strong>
 （localhost:8188 或同一 Wi-Fi 電腦），生成喺你部機做，唔上傳去第三方。真連線要你部機實測。</div>

 ${specialGuideHtml('comfyui')}
 <h3>😊 傻瓜模式：你講要求，系統處理好</h3>
 <p class="small muted">全程唔使見節點圖，唔使識 CFG／sampler。系統自動揀配方、填參數、按你部機能力調尺寸${settings.mode==='pro'?'（進階模式先顯示技術細節）':''}。</p>
 <div class="grid">${C.COMFY_PRESETS.map(pr=>`<div class="why" style="margin:0">
  <strong>${esc(pr.zh)}</strong><br><span class="small">${esc(pr.desc)}</span>
  <div class="row" style="margin-top:8px"><button class="btn small" data-comfy-preset="${pr.workflowId}">一撳用呢個</button></div></div>`).join('')}</div>
 <label class="field"><span>或者用自己說話講要求</span>
 <textarea id="comfyRequest" placeholder="例如：呢鏡角色要同上一集一樣，行路動作"></textarea></label>
 <div class="row"><button class="btn" id="comfyAsk">✨ 系統幫我揀好晒</button>
 <button class="btn small secondary" id="comfyHealth">🩺 一鍵體檢</button></div>
 <div id="comfyEasyResult" class="small" aria-live="polite">${cs.easy?'<div class="why">'+esc(cs.easy)+'</div>':''}</div>
 <details><summary>未裝 ComfyUI？一鍵安裝助手（要你自己撳一次）</summary>
 <div class="why">誠實講：瀏覽器唔可以代你安裝軟件。下載助手腳本後你自己撳一次就得；
 腳本內容公開可檢視，只做下載官方 ComfyUI＋用啟動參數開，唔會靜默執行。</div>
 <div class="row"><button class="btn small secondary" id="comfyInstallWin">⬇ Windows 安裝助手 .bat</button>
 <button class="btn small secondary" id="comfyInstallMac">⬇ macOS 安裝助手 .command</button></div>
 <p class="small muted">官方下載：github.com/comfyanonymous/ComfyUI。模型放邊：主模型 models/checkpoints、
 角色一致 models/ipadapter、姿勢 models/controlnet、畫風 models/loras、超解像 models/upscale_models。</p></details>
 <div class="why">冇顯示卡／搞唔掂唔使卡死：${esc(C.comfyCloudFallbackAdvice(cs.stats?cs.stats.vramFreeGB:null).plain)}
 <div class="row" style="margin-top:8px"><button class="btn small secondary" id="comfyCloudRoute">轉免費雲端 Key 路線</button></div></div>
 <h3>🔌 連接中心</h3>
 <div class="two">
 <label class="field"><span>ComfyUI 位址</span>
 <input type="text" id="comfyBase" value="${esc(cs.base)}" placeholder="http://localhost:8188"></label>
 <label class="field"><span>預設工作流</span><select id="comfyWorkflow">
 ${C.COMFY_WORKFLOWS.map(w=>`<option value="${w.id}" ${cs.workflowId===w.id?'selected':''}>${esc(w.zh)}</option>`).join('')}
 </select></label></div>
 <div class="row"><button class="btn" id="comfyTest">測試連線 /system_stats</button>
 <button class="btn small secondary" id="comfyQueueBtn">查佇列狀態</button></div>
 <div id="comfyStatus" class="small" aria-live="polite">${cs.status?'<div class="why">'+esc(cs.status)+'</div>':''}
 ${cs.stats&&cs.stats.ok?`<div class="estimate">✅ 已連接：GPU ${esc(cs.stats.gpuName)} ·
 VRAM 空閒 ${cs.stats.vramFreeGB==null?'未報告':cs.stats.vramFreeGB+' GB'} · ${esc(cs.stats.os)}</div>`:''}</div>
 <details><summary>安裝引導（逐步）</summary><div class="timeline">
 <div>1. 去 ComfyUI 官方 GitHub／官網下載安裝（唔好用來歷不明整合包）。</div>
 <div>2. 啟動時加 CORS 參數，瀏覽器先連到：<span class="kbd">python main.py --enable-cors-header</span>
 （Windows 整合包改啟動 bat 加同樣參數）。</div>
 <div>3. 模型自己下載放入 ComfyUI models 資料夾；本平台唔捆綁模型檔，授權逐個查。</div>
 <div>4. 手機用：ComfyUI 電腦同手機同一 Wi-Fi，位址填電腦內部 IP，例如 http://192.168.1.10:8188，
 啟動要加 <span class="kbd">--listen</span> 先畀局域網連。</div>
 <div>⚠️ 安全：只連你自己填嘅位址；<strong>唔好將 ComfyUI 暴露去互聯網、唔好亂開端口畀外人</strong>；
 防火牆只准屋企網絡。工作流 JSON 匯入前會檢查可疑節點／外部連線。</div>
 </div></details>
 <h3>🗂 工作流模板庫（API 格式 JSON）</h3>
 <div class="grid">${C.COMFY_WORKFLOWS.map(w=>`<div class="why" style="margin:0">
  <strong>${esc(w.zh)}</strong><br><span class="small">${settings.mode==='pro'?'節點：'+esc(w.nodes.join('、'))+'<br>':''}
  模型：${esc(w.models.join('；'))}<br>VRAM：${esc(w.vram)}<br>授權：${esc(w.license)}</span>
  <div class="row" style="margin-top:8px">
  <button class="btn small secondary" data-comfy-dl="${w.id}">⬇ 匯出模板 JSON</button>
  <button class="btn small" data-comfy-use="${w.id}">用呢個工作流</button></div></div>`).join('')}</div>
 <details><summary>匯入工作流 JSON（先安全檢查）</summary>
 <textarea id="comfyImport" placeholder="貼上 ComfyUI API 格式工作流 JSON"></textarea>
 <button class="btn small secondary" id="comfyInspect">檢查可疑節點／外部連線</button>
 <div id="comfyInspectResult" class="small"></div></details>
 <h3>🎬 逐鏡送出生成（自動填提示詞／錨點／種子）</h3>
 <p class="small muted">凍結配方（seed／LoRA 權重／IP-Adapter 權重）自動填入；參考圖會上載到你自己 ComfyUI（/upload/image）。
 連唔到誠實報錯，保留交接包匯出。</p>
 <div class="row"><button class="btn small" id="comfyBatch">📦 批量送出今集全部鏡頭</button>
 ${queue.length?`<button class="btn small warm" id="comfyRetake">🔁 QC 低分 ${queue.length} 鏡一鍵 ComfyUI 重拍</button>`:''}</div>
 ${p.scenes.map((sc,i)=>`<div class="shot"><div class="shot-head">
  <strong>鏡 ${sc.index} · ${esc(sc.shotSize)} · ${sc.seconds}s</strong>
  <span class="badge">${sc.frame?'已有關鍵幀':'未有關鍵幀'}</span></div>
  <p class="small muted">${esc((sc.action||'').slice(0,90))}</p>
  <div class="row"><button class="btn small" data-comfy-send="${i}">送去 ComfyUI ${esc(C.costButtonLabel('local'))}</button>
  <button class="btn small secondary" data-comfy-export="${i}">匯出呢鏡工作流 JSON</button></div></div>`).join('')}
 <h3>📋 生成佇列</h3>
 <div id="comfyJobs">${comfyJobsHtml()}</div>
 </div>`;
 const saveBase=()=>{cs.base=$('#comfyBase').value.trim()||'http://localhost:8188';
   cs.workflowId=$('#comfyWorkflow').value;};
 $('#comfyBase').onchange=saveBase; $('#comfyWorkflow').onchange=saveBase;
 $('#comfyTest').onclick=async()=>{saveBase();cs.status='連接中…';render();
   try{const res=await comfyFetch('/system_stats');const j=await res.json();
     cs.stats=C.parseComfySystemStats(j);
     cs.status=cs.stats.ok?'✅ 連線成功':'回覆格式唔啱';}
   catch(e){cs.stats=null;cs.status='❌ '+C.comfyConnectionError(e,comfyBase());}
   render();};
 $('#comfyQueueBtn').onclick=async()=>{saveBase();
   try{const res=await comfyFetch('/queue');const j=await res.json();
     cs.status='佇列：運行中 '+((j.queue_running||[]).length)+' · 等候 '+((j.queue_pending||[]).length);}
   catch(e){cs.status='❌ '+C.comfyConnectionError(e,comfyBase());}
   render();};
 $$('#tabBody [data-comfy-dl]').forEach(b=>b.onclick=()=>{
   const tpl=C.comfyWorkflowTemplate(b.dataset.comfyDl);
   downloadText('comfy-'+tpl.id+'-workflow.json',
     JSON.stringify(C.fillComfyWorkflow(tpl,
       C.comfyParamsFromProject(p,p.scenes[0]||{index:1},allAssets())),null,2),
     'application/json');});
 $$('#tabBody [data-comfy-use]').forEach(b=>b.onclick=()=>{
   cs.workflowId=b.dataset.comfyUse;render();toast('已揀工作流');});
 $('#comfyInspect').onclick=()=>{const r=C.inspectComfyWorkflow($('#comfyImport').value);
   $('#comfyInspectResult').innerHTML='<div class="why">'+
     (r.ok?'✅ 未發現可疑字眼，節點：'+esc(r.nodes.join('、')):
       '⚠️ '+r.warnings.map(esc).join('<br>'))+'<br>'+esc(r.note)+'</div>';};
 $$('#tabBody [data-comfy-send]').forEach(b=>b.onclick=()=>{saveBase();
   comfySubmitShot(Number(b.dataset.comfySend));});
 $$('#tabBody [data-comfy-export]').forEach(b=>b.onclick=()=>{saveBase();
   const sc=p.scenes[Number(b.dataset.comfyExport)];
   const tpl=C.comfyWorkflowTemplate(cs.workflowId);
   downloadText('comfy-shot'+sc.index+'-'+tpl.id+'.json',
     JSON.stringify(C.fillComfyWorkflow(tpl,
       C.comfyParamsFromProject(p,sc,allAssets())),null,2),'application/json');});
 $('#comfyBatch').onclick=async()=>{saveBase();
   for(let i=0;i<p.scenes.length;i++)await comfySubmitShot(i,true);
   toast('今集批量已逐鏡送出／排隊，睇佇列狀態');};
 const rt=$('#comfyRetake'); if(rt)rt.onclick=async()=>{saveBase();
   for(const q of queue)await comfySubmitShot(q.index-1,true);
   toast('QC 低分鏡已送 ComfyUI 重拍');};

 $$('#tabBody [data-comfy-preset]').forEach(b=>b.onclick=()=>{saveBase();
   cs.workflowId=b.dataset.comfyPreset;
   const ap=C.comfyAutoParams(cs.stats?cs.stats.vramFreeGB:null,cs.workflowId);
   cs.easy='✅ 已揀好配方，參數全部預設好。'+ap.plain+'而家撳下面任何一鏡「送去 ComfyUI 生成」就得。';
   render();});
 $('#comfyAsk').onclick=()=>{saveBase();
   const req=$('#comfyRequest').value.trim();
   const hasRef=(p.characters||[]).some(c=>c.refImage)||(p.assets||[]).some(a=>a.refImage);
   const pick=C.comfyPickWorkflow(req,{hasReference:hasRef});
   cs.workflowId=pick.workflowId;
   const ap=C.comfyAutoParams(cs.stats?cs.stats.vramFreeGB:null,pick.workflowId);
   cs.easy='✨ '+pick.reason+' '+ap.plain+(ap.cloudFallback?' 亦可轉免費雲端 Key 路線。':'');
   render();};
 $('#comfyHealth').onclick=async()=>{saveBase();cs.easy='🩺 體檢中…';render();
   let stats=null,availableNodes=[];
   try{const res=await comfyFetch('/system_stats');stats=C.parseComfySystemStats(await res.json());cs.stats=stats;}catch(e){}
   try{const res=await comfyFetch('/object_info');availableNodes=Object.keys(await res.json());}catch(e){}
   const h=C.comfyHealthCheck({stats,availableNodes,requiredWorkflows:[cs.workflowId,'keyframe']});
   cs.easy=(h.ok?'✅ ':'⚠️ ')+h.plain+'\n'+h.items.map(i=>(i.ok?'✅ ':'❌ ')+i.plain).join('\n');
   render();};
 const dlInstaller=platform=>{const sc=C.comfyInstallerScript(platform);
   downloadText(sc.filename,sc.content,'text/plain;charset=utf-8');
   toast('已下載安裝助手：內容可先檢視，要你自己撳一次執行');};
 $('#comfyInstallWin').onclick=()=>dlInstaller('windows');
 $('#comfyInstallMac').onclick=()=>dlInstaller('mac');
 $('#comfyCloudRoute').onclick=()=>{toast('去「Key 中心」揀免費雲端路線，唔使搞 ComfyUI');
   nav('keys');};
 bindComfyJobs();
}

function tabResources(el){
 el.innerHTML=`<div class="card"><h2>🌐 ${t('tabResources')}</h2>
 <div class="why">GitHub 有好多適合用嘅開源資源。原則：<strong>連接用戶自己安裝，唔捆綁程式碼入我哋網站</strong>，
 避 GPL／AGPL 傳染；借鑑模式唔抄碼。每個資源標用途、授權、VRAM、安裝難度同對應功能。</div>
 ${C.OSS_CATEGORIES.map(cat=>`<h3>${esc(cat)}</h3><div class="grid">
  ${C.ossByCategory(cat).map(r=>`<div class="why" style="margin:0">
   <strong>${esc(r.name)}</strong> <span class="badge">${esc(r.difficulty)}</span>
   <br><span class="small">${esc(r.use)}<br>授權：${esc(r.license)}<br>VRAM：${esc(r.vram)}
   <br>對應：${esc(r.mapsTo)}<br>${esc(r.integration)}
   ${r.warning?'<br><strong>'+esc(r.warning)+'</strong>':''}</span>
   <div class="row" style="margin-top:8px"><a class="btn small secondary" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">官方連結 ↗</a></div>
  </div>`).join('')}</div>`).join('')}
 <p class="small muted">授權同 VRAM 以官方項目最新說明為準；商用前逐個查清，尤其警示類。</p></div>`;
}
function comfyJobsHtml(){ const jobs=comfyState.queue.jobs||[];
 if(!jobs.length)return '<p class="muted small">未有生成工作。</p>';
 return jobs.map(j=>`<div class="shot"><div class="shot-head">
  <strong>鏡 ${j.shotIndex} · ${esc(j.workflowId)}</strong>
  <span class="badge ${j.status==='done'?'good':j.status==='failed'?'warm':''}">${esc(C.comfyPlainStatus(j.status))}</span></div>
  ${j.error?'<p class="small">❌ '+esc(C.comfyTranslateError(j.error).plain)+' <strong>'+esc(C.comfyTranslateError(j.error).fixLabel)+'</strong>'+(settings.mode==='pro'?'<br><span class="muted">原文：'+esc(j.error)+'</span>':'')+'</p>':''}
  <div class="row">
  ${j.status==='failed'?`<button class="btn small" data-comfy-retry="${j.id}">重試</button>`:''}
  ${['queued','running'].includes(j.status)?`<button class="btn small secondary" data-comfy-cancel="${j.id}">取消</button>`:''}
  </div></div>`).join(''); }
function bindComfyJobs(){
 $$('#tabBody [data-comfy-retry]').forEach(b=>b.onclick=()=>{
   comfyState.queue=C.comfyQueueReducer(comfyState.queue,{type:'retry',id:b.dataset.comfyRetry});
   const job=comfyState.queue.jobs.find(j=>j.id===b.dataset.comfyRetry);
   render(); if(job)comfySubmitShot(job.shotIndex-1,true,job.id);});
 $$('#tabBody [data-comfy-cancel]').forEach(b=>b.onclick=async()=>{
   comfyState.queue=C.comfyQueueReducer(comfyState.queue,{type:'cancel',id:b.dataset.comfyCancel});
   try{await comfyFetch('/interrupt',{method:'POST'});}catch(e){}
   render();toast('已取消（ComfyUI 運行中工作已送 interrupt）');});
}
async function comfyUploadReference(){
 const ch=(project.characters||[]).find(c=>c.refImage)||
   (project.assets||[]).find(a=>a.refImage);
 if(!ch||!ch.refImage||!ch.refImage.startsWith('data:'))return null;
 try{const blob=await (await fetch(ch.refImage)).blob();
   const fd=new FormData();fd.append('image',blob,'anistage-reference.png');
   fd.append('overwrite','true');
   const res=await comfyFetch('/upload/image',{method:'POST',body:fd});
   const j=await res.json();return j.name||'anistage-reference.png';}
 catch(e){return null;} }
async function comfySubmitShot(i,batch,existingId){
 const sc=project.scenes[i]; if(!sc)return;
 const jobId=existingId||('job'+Date.now()+'-'+i);
 if(!existingId)comfyState.queue=C.comfyQueueReducer(comfyState.queue,
   {type:'enqueue',id:jobId,shotIndex:sc.index,workflowId:comfyState.workflowId});
 if(!batch)render();
 try{
   const refName=await comfyUploadReference();
   const params=C.comfyParamsFromProject(project,sc,allAssets());
   if(refName)params.reference_image=refName;
   const tpl=C.comfyWorkflowTemplate(comfyState.workflowId);
   const workflow=C.fillComfyWorkflow(tpl,params);
   delete workflow._note;
   const res=await comfyFetch('/prompt',{method:'POST',
     headers:{'Content-Type':'application/json'},
     body:JSON.stringify({prompt:workflow,client_id:'anistage-studio'})});
   const j=await res.json(); const promptId=j.prompt_id;
   if(!promptId)throw new Error('ComfyUI 冇回傳 prompt_id，可能節點／模型缺失');
   comfyState.queue=C.comfyQueueReducer(comfyState.queue,
     {type:'submitted',id:jobId,promptId});
   if(!batch)render();
   // poll history
   for(let t=0;t<90;t++){ await new Promise(r=>setTimeout(r,2000));
     const job=comfyState.queue.jobs.find(x=>x.id===jobId);
     if(!job||job.status==='cancelled')return;
     const hres=await comfyFetch('/history/'+promptId); const hj=await hres.json();
     const entry=hj[promptId]; if(!entry)continue;
     const outputs=entry.outputs||{}; let img=null;
     Object.values(outputs).forEach(o=>{ if(o.images&&o.images[0])img=o.images[0]; });
     if(img){ const url=comfyBase()+'/view?filename='+encodeURIComponent(img.filename)+
        '&subfolder='+encodeURIComponent(img.subfolder||'')+'&type='+(img.type||'output');
       sc.frame=url; sc.frameSource='ComfyUI 本地生成';
       comfyState.queue=C.comfyQueueReducer(comfyState.queue,
         {type:'done',id:jobId,image:url});
       saveProject(); render(); toast('鏡 '+sc.index+' ComfyUI 生成完成，已入關鍵幀庫'); return; }
     if(entry.status&&entry.status.status_str==='error')
       throw new Error('ComfyUI 執行出錯，睇 ComfyUI 主控台訊息');
   }
   throw new Error('等候逾時（3 分鐘），工作可能仲喺佇列，去 ComfyUI 睇狀態');
 }catch(e){
   comfyState.queue=C.comfyQueueReducer(comfyState.queue,
     {type:'failed',id:jobId,error:C.comfyConnectionError(e,comfyBase())});
   render(); if(!batch)toast('ComfyUI 生成失敗，已保留交接包匯出路線');
 }
}

function tabScript(el){ const p=project;
 const epNow=(p.kind==='series')?currentEpisode():null;
 el.innerHTML=`<div class="card"><h2>${t('scriptTitle')}</h2>
 ${epNow?`<div class="why">📺 ${t('episode',{a:epNow.index})}《${esc(epNow.title)}》· 原文章節：${esc((epNow.sourceRange||{}).label||'')}
  <div class="row" style="margin-top:10px">
  <button class="btn small" id="epSkeleton">🧩 本機由原文拆場景骨架</button>
  <button class="btn small secondary" id="epAIAdapt">✨ 用自己 Key／本地 Agent 改編呢集</button>
  <button class="btn small secondary" id="epDone">✅ 標記呢集完成</button></div>
  <p class="small muted">⚖️ ${t('copyrightNote')}</p>
  <details><summary>呢集原文範圍（只存本機）</summary><pre class="prompt">${esc((epNow.sourceText||'').slice(0,4000))}</pre></details></div>`:''}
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
 const epSk=$('#epSkeleton'); if(epSk)epSk.onclick=()=>{const ep=currentEpisode();
   project.scenes=C.episodeScriptSkeleton(ep,{characters:project.characters});
   ep.status='script';saveProject();render();toast('已由原文拆出 '+project.scenes.length+' 場劇本骨架（本機免費）');};
 const epDone=$('#epDone'); if(epDone)epDone.onclick=()=>{currentEpisode().status='done';
   saveProject();toast('呢集已標記完成，去系列總覽睇進度');};
 const epAI=$('#epAIAdapt'); if(epAI)epAI.onclick=()=>{const ep=currentEpisode();
   const slot=keyForRole('writer');
   if(!slot){toast('未設定編劇 Agent：去 AI Key 中心加本地 Agent（私隱優先）或免費 Key，或者用本機骨架');
     nav('keys');return;}
   const isLocal=/localhost|127\.0\.0\.1|192\.168\.|10\./.test(slot.base||'');
   const payload='系列：'+project.title+'\n系列聖經梗概：'+((project.series.bible||{}).logline||'')+
     '\n世界觀：'+((project.series.bible||{}).world||'')+
     '\n角色（跨集鎖定）：'+JSON.stringify(project.characters)+
     '\n第 '+ep.index+' 集《'+ep.title+'》梗概：'+ep.synopsis+
     '\n開場鈎子：'+ep.hook+'\n結尾懸念：'+ep.cliffhanger+
     '\n本集原文（用戶自己有權使用嘅作品）：\n'+(ep.sourceText||'').slice(0,6000);
   confirmSend((isLocal?'🔒 本地 Agent：內容唔離開你部機／屋企網絡。\n':'⚠️ 雲端 Agent：以下原文會傳去你揀嘅供應商，請確認你有權使用呢段文字。\n')+payload,
   async()=>{toast(t('loading'));
     try{const out=await aiChat(slot,'你係香港動畫編劇，將小說改編成動畫劇本：保留角色一致性同伏筆，廣東話對白、繁體字幕。輸出 JSON：{scenes:[{index,action,dialogue,subtitle}]}，只輸出 JSON。',payload);
       const m=out.match(/\{[\s\S]*\}/); if(!m)throw new Error('AI 回覆唔係 JSON');
       const j=JSON.parse(m[0]);
       if(!(j.scenes||[]).length)throw new Error('AI 冇回傳場景');
       const parts=C.splitShots(ep.estDuration||project.duration,j.scenes.length);
       project.scenes=j.scenes.map((ns,i)=>({id:'s'+(i+1),index:i+1,seconds:parts[i].seconds,start:parts[i].start,
         beat:'AI 改編',shotSize:'中景',camera:'固定',cameraEn:'static',speed:'normal',
         action:ns.action||'',dialogue:ns.dialogue||'',subtitle:ns.subtitle||ns.dialogue||'',
         sfx:'',assetRefs:[],lipSync:!!ns.dialogue,versions:[]}));
       ep.status='script';logUsage({provider:slot.provider,task:'小說改編第'+ep.index+'集',ok:true,estCost:slot.unitPrice||0});
       saveProject();render();toast('AI 改編完成，已入分鏡流程');}
     catch(e){logUsage({provider:slot.provider,task:'小說改編',ok:false,estCost:0});
       toast(t('error')+': '+e.message+'（已保留本機骨架）');}});};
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
 ${isChar?`<label class="field"><span>聲線（跨集鎖定）</span><input type="text" data-a-voice="${i}" data-char="1" value="${esc(a.voice||'')}" placeholder="廣東話少女聲，溫暖"></label>`:''}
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
 const bind=(attr,field)=>$$('#tabBody ['+attr+']').forEach(inp=>inp.onchange=()=>{
   const obj=target(inp); const oldName=obj.name; obj[field]=inp.value; saveProject();
   let msg='資產已更新，所有鏡頭提示詞即時同步';
   if(project.kind==='series'&&project.series){
     const aff=[...new Set([...C.affectedEpisodes(project.series,oldName),
       ...C.affectedEpisodes(project.series,obj.name)])].sort((a,b)=>a-b);
     if(aff.length)msg='⚠️ 改咗 @'+obj.name+'，影響第 '+aff.join('、')+' 集，記得逐集檢查一致性';}
   toast(msg);});
 bind('data-a-name','name');bind('data-a-look','appearance');bind('data-a-outfit','outfit');
 bind('data-a-per','personality');bind('data-a-locked','locked');bind('data-a-voice','voice');
 $$('#tabBody [data-a-ref]').forEach(inp=>inp.onchange=()=>{const f=inp.files[0];if(!f)return;
   const r=new FileReader();r.onload=()=>{target(inp).refImage=r.result;saveProject();render();};r.readAsDataURL(f);});
 $$('#tabBody [data-asset-del]').forEach(b=>b.onclick=()=>{project.assets.splice(Number(b.dataset.assetDel),1);saveProject();render();});
 $('#addChar').onclick=()=>{project.characters.push({name:'新角色'+(project.characters.length+1),appearance:'',outfit:'',personality:'',locked:''});saveProject();render();};
 $('#addScene').onclick=()=>{project.assets.push({type:'scene',name:'新場景'+(project.assets.length+1),appearance:'',outfit:'',personality:'',locked:''});saveProject();render();};
 $('#addProp').onclick=()=>{project.assets.push({type:'prop',name:'新道具'+(project.assets.length+1),appearance:'',outfit:'',personality:'',locked:''});saveProject();render();};
}

function tabBoard(el){ const p=project; const total=C.totalSeconds(p.scenes);
 const ok=Math.abs(total-p.duration)<0.15;
 const rhythm=C.rhythmData(p.scenes); const cont=C.continuityRules(p.scenes);
 const sugg=C.storyboardSuggestions(p.scenes); const colors=C.colorScript(p.scenes);
 const maxEmo=10;
 el.innerHTML=`<div class="card"><h2>🎞 ${t('boardTitle')}設計中心</h2><p class="muted">${t('boardNote')}</p>
 <div class="row" role="group" aria-label="分鏡檢視">
 ${[['grid','🖼 格仔圖板'],['list','📋 列表'],['timeline','⏱ 時間軸']].map(v=>
  `<button class="btn small ${boardView===v[0]?'':'secondary'}" data-board-view="${v[0]}" aria-pressed="${boardView===v[0]}">${v[1]}</button>`).join('')}
 <button class="btn small secondary" id="bdPrint">🖨 分鏡表列印版／PDF</button>
 <button class="btn small secondary" id="bdCsv2">⬇ 分鏡 CSV</button>
 <button class="btn small secondary" id="bdPng">🖼 圖板 PNG</button></div>
 <h3>🎨 Color Script 全集色彩節奏</h3>
 <div class="row" style="gap:4px" aria-label="色彩節奏">${colors.map(c=>
  `<span title="鏡 ${c.index} ${esc(c.tone)} ${esc(c.lighting)}" style="flex:1;min-width:26px;height:34px;border-radius:8px;background:${c.color};display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:.8em">${c.index}</span>`).join('')}</div>
 <h3>📈 節奏圖（逐鏡時長／情緒強度）</h3>
 <div aria-label="節奏圖">${rhythm.points.map(pt=>`<div class="row" style="gap:8px;margin:3px 0">
   <span style="width:52px" class="small">鏡 ${pt.index}</span>
   <span style="flex:1;background:var(--surface2);border-radius:8px;height:20px;position:relative">
   <span style="position:absolute;left:0;top:0;height:20px;border-radius:8px;background:var(--accent);width:${pt.emotion/maxEmo*100}%"></span></span>
   <span class="small muted">${pt.seconds}s · 情緒 ${pt.emotion}/10</span></div>`).join('')}</div>
 <p class="small muted">平均情緒 ${rhythm.avgEmotion}/10 · 總長 ${rhythm.total} 秒。animatic 逐鏡計時喺下面每鏡秒數微調（0.5 秒步進）。</p>
 ${rhythm.flags.map(f=>`<div class="why">⚠️ ${esc(f.msg)}</div>`).join('')}
 <h3>🔍 連續性規則檢查</h3>
 <div class="timeline">${cont.map(x=>`<div>${x.type==='ok'?'✅':'⚠️'} ${esc(x.msg)}</div>`).join('')}</div>
 ${sugg.length?`<h3>💡 分鏡安排建議</h3>${sugg.map((sg,i)=>`<div class="shot">
   <strong>${esc(sg.title)}</strong><span class="muted small">（插入第 ${sg.insertAfter} 鏡之後）${esc(sg.reason)}</span>
   <button class="btn small" data-bd-sugg="${i}">加入呢鏡</button></div>`).join('')}`:''}

 <h3>🎥 運鏡預設卡（唔識運鏡都得，一撳套用）</h3>
 <p class="small muted">揀邊一鏡，再撳運鏡卡（可疊加最多 4 個，按次序執行），系統自動寫好描述。機身質感：現代／35mm 菲林／8mm／DV。</p>
 <div class="row"><span id="bdCamStack" class="small">已揀運鏡：未揀（撳下面卡加入）</span>
 <button class="btn small warm" id="bdCamApply">套用運鏡到呢一鏡</button>
 <button class="btn small secondary" id="bdCamClear">清除</button></div>
 <h4>🧩 槽位輸入（唔使寫長文，填格就得）</h4>
 <div class="two">
 <label class="field"><span>角色</span><input type="text" id="slotChar" placeholder="小晴，黃色外套"></label>
 <label class="field"><span>場景</span><input type="text" id="slotScene" placeholder="海邊舊燈塔，黃昏"></label>
 <label class="field"><span>道具</span><input type="text" id="slotProp" placeholder="星星燈"></label>
 <label class="field"><span>動作／氣氛</span><input type="text" id="slotAction" placeholder="行前，溫暖"></label></div>
 <div class="row"><button class="btn small secondary" id="slotApply">砌好描述套用到呢一鏡</button></div>
 <div class="row"><label class="field" style="flex:1"><span>套用到邊一鏡</span>
 <select id="bdCamShot">${p.scenes.map((sc,i)=>`<option value="${i}">鏡 ${sc.index} · ${esc((sc.action||'').slice(0,24))}</option>`).join('')}</select></label>
 <label class="field" style="flex:1"><span>機身質感</span>
 <select id="bdCamBody">${C.CAMERA_BODY_PRESETS.map(b=>`<option value="${b.id}">${esc(b.zh)}（${esc(b.use)}）</option>`).join('')}</select></label></div>
 <div class="choice-grid">${C.CAMERA_PRESETS.map(pr=>`<button class="choice" data-cam-preset="${pr.id}">
  <strong>${pr.icon} ${esc(pr.zh)}</strong><span class="muted small">揀呢個會點：${esc(pr.use)}</span></button>`).join('')}</div>
 ${boardView==='grid'?`<div class="frame-grid" style="margin:16px 0">${p.scenes.map((sc,i)=>`
   <div class="shot" style="margin:0" draggable="true" data-bd-card="${i}">
   <div style="position:relative">${sc.frame?`<img class="frame-img" src="${sc.frame}" alt="鏡 ${sc.index}">`:'<div class="why" style="text-align:center">未生成關鍵幀</div>'}
   ${(()=>{const v=C.platformPlan(p.platforms).versions[0];return `<div aria-label="平台安全區" title="安全區：重要畫面放框內，避開平台按鈕"
     style="position:absolute;top:${v.safe.top}%;bottom:${v.safe.bottom}%;left:${v.safe.left}%;right:${v.safe.right}%;
     border:2px dashed #ffb020;border-radius:8px;pointer-events:none"></div>`;})()}</div>
   <p class="small muted">🟨 虛線框＝平台安全區 · ${esc(C.safeMarginAdvice(sc,C.platformPlan(p.platforms))[0])}</p>
   <p><strong>鏡 ${sc.index}</strong> · ${esc(sc.shotSize)} · ${esc(sc.camera)} · ${sc.seconds}s<br>
   <span class="small muted">${esc((sc.action||'').slice(0,60))}</span></p>
   <div class="row"><button class="btn small secondary" data-up="${i}">↑</button>
   <button class="btn small secondary" data-down="${i}">↓</button></div></div>`).join('')}</div>`:''}
 ${boardView==='timeline'?`<div class="timeline" style="margin:16px 0">${p.scenes.map(sc=>
   `<div><strong>${sc.start}s–${Math.round((sc.start+sc.seconds)*10)/10}s · 鏡 ${sc.index}</strong>
   ${esc(sc.shotSize)} ${esc(sc.camera)} · 情緒 ${C.sceneEmotion(sc)}/10<br>
   <span class="small muted">${esc(sc.action||'')}</span></div>`).join('')}</div>`:''}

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
  <label class="field"><span>景別</span><select data-b-size="${i}">${C.SHOT_SIZES.map(x=>`<option ${s.shotSize===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <label class="field"><span>運鏡</span><select data-b-cam="${i}">${['固定','推近','快速推近','拉遠','橫移','跟拍','環繞','升降'].map(x=>`<option ${s.camera===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <label class="field"><span>速度</span><select data-b-speed="${i}">${[['slow','慢'],['normal','正常'],['fast','快']].map(x=>`<option value="${x[0]}" ${s.speed===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></label>
  <label class="field"><span>資產引用（@名稱，空格分隔）</span><input type="text" data-b-refs="${i}" value="${esc((s.assetRefs||[]).join(' '))}" placeholder="@池塘 @救生圈"></label>
  <label class="field"><span>對口型</span><select data-b-lip="${i}"><option value="">唔需要</option><option value="1" ${s.lipSync?'selected':''}>需要（外部平台交接）</option></select></label></div>
  <div class="three">
  <label class="field"><span>預設動作標籤</span><select data-b-acttag="${i}">${['','行路','揮手','講嘢','跑','跳','坐低','指向前方','擁抱'].map(x=>`<option ${s.actionTag===x?'selected':''}>${x||'（自訂）'}</option>`).join('')}</select></label>
  <label class="field"><span>表情標籤</span><select data-b-expr="${i}">${['','開心','驚訝','傷心','嬲','諗緊嘢','堅定','害羞'].map(x=>`<option ${s.expression===x?'selected':''}>${x||'（無）'}</option>`).join('')}</select></label>
  <label class="field"><span>嘴形（lip-sync 表）</span><select data-b-mouth="${i}">${['','A 張口','E 咧嘴','I 微笑齒','O 圓口','U 嘟嘴','閉口'].map(x=>`<option ${s.mouth===x?'selected':''}>${x||'（無）'}</option>`).join('')}</select></label></div>
  <div class="three">
  <label class="field"><span>機位角度</span><select data-b-angle="${i}">${C.CAMERA_ANGLES.map(x=>`<option ${s.angle===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <label class="field"><span>焦段感</span><select data-b-focal="${i}">${C.FOCAL_FEELS.map(x=>`<option ${s.focal===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <label class="field"><span>構圖法則</span><select data-b-comp="${i}">${C.COMPOSITIONS.map(x=>`<option ${s.composition===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <label class="field"><span>光線</span><select data-b-light="${i}">${C.LIGHTINGS.map(x=>`<option ${s.lighting===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <label class="field"><span>色調 color script</span><select data-b-tone="${i}">${Object.keys(C.COLOR_TONES).map(x=>`<option value="${x}" ${s.colorTone===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <label class="field"><span>情緒強度 1–10</span><input type="number" min="1" max="10" data-b-emo="${i}" value="${C.sceneEmotion(s)}"></label>
  <label class="field"><span>角色左右方向（180°軸線）</span><select data-b-dir="${i}">
   ${[['','未標'],['left','向左'],['right','向右'],['center','中心']].map(x=>`<option value="${x[0]}" ${s.screenDirection===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></label>
  <label class="field"><span>視線方向</span><select data-b-eye="${i}">
   ${[['','未標'],['left','望左'],['right','望右'],['camera','望鏡頭']].map(x=>`<option value="${x[0]}" ${s.eyeline===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></label>
  <label class="field"><span>運鏡速度曲線</span><select data-b-curve="${i}">
   ${['勻速','慢入快出','快入慢出','停頓再推','呼吸感微動'].map(x=>`<option ${s.speedCurve===x?'selected':''}>${x}</option>`).join('')}</select></label></div>
  <div class="two">
  <label class="field"><span>道具狀態</span><input type="text" data-b-prop="${i}" value="${esc(s.propState||'')}" placeholder="例如：星星燈喺小晴手上"></label>
  <label class="field"><span>服裝銜接</span><input type="text" data-b-costume="${i}" value="${esc(s.costumeNote||'')}" placeholder="例如：黃色外套"></label></div>
  <div class="switch-row"><span class="small"><strong>一致性清單：</strong></span>
  ${C.consistencyChecklist(s).items.map(it=>`<label><input type="checkbox" data-b-cons="${i}:${it.key}" ${it.done?'checked':''}> ${it.zh}</label>`).join('')}
  </div>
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
 bind('data-b-angle',(i,v)=>project.scenes[i].angle=v);
 bind('data-b-focal',(i,v)=>project.scenes[i].focal=v);
 bind('data-b-comp',(i,v)=>project.scenes[i].composition=v);
 bind('data-b-light',(i,v)=>project.scenes[i].lighting=v);
 bind('data-b-tone',(i,v)=>project.scenes[i].colorTone=v);
 bind('data-b-emo',(i,v)=>project.scenes[i].emotion=Math.max(1,Math.min(10,Number(v)||5)));
 bind('data-b-dir',(i,v)=>project.scenes[i].screenDirection=v);
 bind('data-b-eye',(i,v)=>project.scenes[i].eyeline=v);
 bind('data-b-curve',(i,v)=>project.scenes[i].speedCurve=v);
 bind('data-b-prop',(i,v)=>project.scenes[i].propState=v);
 bind('data-b-costume',(i,v)=>project.scenes[i].costumeNote=v);
 $$('#tabBody [data-b-cons]').forEach(c=>c.onchange=()=>{const [i,key]=c.dataset.bCons.split(':');
   const sc=project.scenes[Number(i)];sc.consistency=sc.consistency||{};
   sc.consistency[key]=c.checked;saveProject();});
 $$('#tabBody [data-board-view]').forEach(b=>b.onclick=()=>{boardView=b.dataset.boardView;render();});
 $$('#tabBody [data-bd-sugg]').forEach(b=>b.onclick=()=>{
   project.scenes=C.applyStoryboardSuggestion(project.scenes,sugg[Number(b.dataset.bdSugg)]);
   saveProject();render();toast('建議鏡已加入，可再改');});
 $$('#tabBody [data-bd-card]').forEach(card=>{
   card.addEventListener('dragstart',e=>e.dataTransfer.setData('text/plain',card.dataset.bdCard));
   card.addEventListener('dragover',e=>e.preventDefault());
   card.addEventListener('drop',e=>{e.preventDefault();
     const from=Number(e.dataTransfer.getData('text/plain')),to=Number(card.dataset.bdCard);
     if(isNaN(from)||from===to)return;const arr=project.scenes;const [mv]=arr.splice(from,1);
     arr.splice(to,0,mv);let tt=0;arr.forEach((x,k)=>{x.index=k+1;x.start=Math.round(tt*10)/10;tt+=Number(x.seconds||0);});
     saveProject();render();});});
 const bdPrint=$('#bdPrint'); if(bdPrint)bdPrint.onclick=()=>{
   downloadText((p.title||'anistage')+'-storyboard-print.html',storyboardPrintHtml(p),'text/html;charset=utf-8');
   toast('分鏡表列印版已下載，開嚟列印或存 PDF');};
 const bdCsv2=$('#bdCsv2'); if(bdCsv2)bdCsv2.onclick=()=>
   downloadText((p.title||'anistage')+'-storyboard.csv',C.buildCsv(p.scenes,p,allAssets()),'text/csv;charset=utf-8');
 const bdPng=$('#bdPng'); if(bdPng)bdPng.onclick=()=>downloadBoardPng(p);
 $$('#tabBody [data-up]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.up);if(i>0){
   [project.scenes[i-1],project.scenes[i]]=[project.scenes[i],project.scenes[i-1]];retime();saveProject();render();}});
 $$('#tabBody [data-down]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.down);
   if(i<project.scenes.length-1){[project.scenes[i+1],project.scenes[i]]=[project.scenes[i],project.scenes[i+1]];retime();saveProject();render();}});
 $$('#tabBody [data-delshot]').forEach(b=>b.onclick=()=>{if(project.scenes.length<=1){toast('至少保留一鏡');return;}
   project.scenes.splice(Number(b.dataset.delshot),1);retime();saveProject();render();});
  let camStack=[];
 const showStack=()=>{const el2=$('#bdCamStack'); if(el2)el2.textContent='已揀運鏡（按次序）：'+
   (camStack.length?camStack.map(id=>(C.CAMERA_PRESETS.find(x=>x.id===id)||{}).zh).join(' → '):'未揀（撳下面卡加入）');};
 $$('#tabBody [data-cam-preset]').forEach(b=>b.onclick=()=>{
   if(camStack.length>=4){toast('最多疊加 4 個運鏡');return;}
   camStack.push(b.dataset.camPreset);showStack();});
 const ca=$('#bdCamApply'); if(ca)ca.onclick=()=>{const i=Number($('#bdCamShot').value)||0;
   p.scenes[i]=C.applyCameraStack(p.scenes[i],camStack,$('#bdCamBody').value);
   saveProject();render();toast('已套用運鏡：'+p.scenes[i].camera);};
 const cc=$('#bdCamClear'); if(cc)cc.onclick=()=>{camStack=[];showStack();};
 const sa=$('#slotApply'); if(sa)sa.onclick=()=>{const i=Number($('#bdCamShot').value)||0;
   const built=C.buildSlotPrompt({character:$('#slotChar').value.trim(),scene:$('#slotScene').value.trim(),
     prop:$('#slotProp').value.trim(),action:$('#slotAction').value.trim()});
   if(built.zh)p.scenes[i].action=built.zh;
   saveProject();render();toast(built.plain);};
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
function storyboardPrintHtml(p){ const colors=C.colorScript(p.scenes);
 return `<!DOCTYPE html><html lang="zh-Hant-HK"><head><meta charset="utf-8">
 <title>${esc(p.title||'')} 分鏡表</title><style>
 body{font-family:sans-serif;max-width:1000px;margin:28px auto;padding:0 18px;line-height:1.65;color:#1b1f4b}
 table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:8px;text-align:left;vertical-align:top}
 .strip{display:flex;gap:3px}.strip span{flex:1;height:26px;border-radius:6px;color:#fff;text-align:center;font-weight:700}
 @media print{button{display:none}}</style></head><body>
 <h1>${esc(p.title||'未命名')} — 分鏡表</h1>
 <p>${p.duration} 秒 · ${esc(p.ratio)} · ${esc(C.styleById(p.style).zh)} · ${p.scenes.length} 鏡</p>
 <div class="strip">${colors.map(c=>`<span style="background:${c.color}">${c.index}</span>`).join('')}</div>
 <table><tr><th>鏡</th><th>秒數</th><th>景別／機位／構圖</th><th>光線色調</th><th>動作</th><th>對白</th><th>資產</th></tr>
 ${p.scenes.map((s,i)=>`<tr><td>${s.index}</td><td>${s.seconds}</td>
 <td>${esc(s.shotSize)}／${esc(s.angle||'平視')}／${esc(s.composition||'三分法')}<br>${esc(s.camera)} ${esc(s.speedCurve||'')}</td>
 <td>${esc(s.lighting||'')} ${esc(colors[i].tone)}</td><td>${esc(s.action||'')}</td>
 <td>${esc(s.dialogue||'')}</td><td>${esc((s.assetRefs||[]).join(' '))}</td></tr>`).join('')}
 </table><p><small>逐幀工坊 AniStage Studio 匯出 · 列印或存 PDF</small></p>
 <button onclick="window.print()">列印 / 存 PDF</button></body></html>`; }
function downloadBoardPng(p){ const cols=4,cellW=320,cellH=240;
 const rows=Math.ceil(p.scenes.length/cols);
 const cv=document.createElement('canvas');cv.width=cols*cellW;cv.height=rows*cellH+60;
 const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
 ctx.fillStyle='#1b1f4b';ctx.font='bold 26px sans-serif';
 ctx.fillText((p.title||'分鏡圖板')+' — 分鏡圖板',18,38);
 p.scenes.forEach((s,i)=>{const x=(i%cols)*cellW+10,y=60+Math.floor(i/cols)*cellH+10;
   ctx.save();ctx.translate(x,y);
   drawFrame(ctx,cellW-20,cellH-70,p,s,0);ctx.restore();
   ctx.fillStyle='#1b1f4b';ctx.font='bold 17px sans-serif';
   ctx.fillText('鏡 '+s.index+' '+s.shotSize+' '+s.camera+' '+s.seconds+'s',x+4,y+cellH-42);
   ctx.font='14px sans-serif';ctx.fillText((s.action||'').slice(0,26),x+4,y+cellH-20);});
 cv.toBlob(b=>{download((p.title||'anistage')+'-storyboard-board.png',b);
   toast('分鏡圖板 PNG 已下載');},'image/png'); }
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
 let sub=(scene.subtitle||scene.dialogue||'').trim();
 if(p.burnLang&&p.languages&&p.languages.versions&&p.languages.versions[p.burnLang]){
   const scope=langScopeKey(p); const ver=p.languages.versions[p.burnLang];
   const epData=ver.episodes&&ver.episodes[scope];
   const line=epData&&epData.lines&&epData.lines.find(l=>l.sceneId===scene.id);
   if(line&&(line.subtitle||line.dialogue))sub=(line.subtitle||line.dialogue).trim();
   else if(line)sub=''; }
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
/* ---------- 音樂 MV 模式 ---------- */
let mvAudio={url:'',name:'',ctx:null,source:null};
function ensureMv(p){ if(!p.mv)p.mv={fileName:'',duration:0,bpm:0,lyricMode:'paste',
 lyrics:'',cues:[],plan:[],energies:[],analysis:'',step:1}; return p.mv; }
function tabMv(el){ const p=project; const mv=ensureMv(p); preloadFrames(p);
 const {w,h}=stageSize(p);
 el.innerHTML=`<div class="card"><h2>🎵 ${t('mvTitle')}</h2><p class="muted">${t('mvNote')}</p>
 <div class="why" style="font-size:1.05em"><strong>⚖️ ${esc(t('mvCopyright'))}</strong>
 <ul>${C.MV_COPYRIGHT_RULES.map(r=>'<li>'+esc(r)+'</li>').join('')}</ul>
 <p class="small">冇自己音樂？可以去免費授權音樂庫揀，逐首睇授權：<br>
 ${C.MV_FREE_MUSIC_SOURCES.map(s=>'<a href="'+s.url+'" target="_blank" rel="noopener">'+esc(s.name)+'</a>（'+esc(s.note)+'）').join(' · ')}</p></div>
 <ol class="small">${C.mvGuideSteps().map(s=>'<li>'+esc(s)+'</li>').join('')}</ol>
 <h3>第 1 步：上載你嘅音樂</h3>
 <label class="field"><span>揀音樂檔（mp3／wav／m4a，只喺你部裝置，唔上傳）</span>
 <input type="file" id="mvFile" accept="audio/*,.mp3,.wav,.m4a"></label>
 <p class="small" id="mvFileInfo">${mv.fileName?'已揀：'+esc(mv.fileName)+'（'+Math.round(mv.duration)+' 秒）——重新開頁要再揀一次檔案，音樂唔會存入項目。':'未揀音樂都得，可以先填歌詞同故事，之後先上載。'}</p>
 ${mvAudio.url?'<audio id="mvPlayer" controls src="'+mvAudio.url+'" style="width:100%"></audio>':''}
 <h3>第 2 步：歌詞點安排？</h3>
 <div class="row" role="group" aria-label="歌詞安排">
 ${[['paste','✍️ 貼上／自己寫歌詞'],['instrumental','🎹 純音樂，冇歌詞']].map(m=>
  '<button class="btn small '+(mv.lyricMode===m[0]?'':'secondary')+'" data-mvlyric="'+m[0]+'">'+m[1]+'</button>').join('')}</div>
 ${mv.lyricMode!=='instrumental'?`<label class="field"><span>歌詞（一句一行；可以加 [主歌] [副歌] [橋段] 分段）</span>
 <textarea id="mvLyrics" placeholder="[主歌]&#10;清晨嘅光照入窗邊&#10;[副歌]&#10;我哋一齊飛向明天">${esc(mv.lyrics)}</textarea></label>`:''}
 <h3>第 3 步：故事背景、主角、畫風、平台</h3>
 <div class="two">
 <label class="field"><span>故事發生喺邊度？</span><input type="text" id="mvSetting" value="${esc((p.background&&p.background.settingText)||'')}" placeholder="例如：現代香港海邊小鎮"></label>
 <label class="field"><span>主角係邊個？（身份卡鎖定，每鏡同一個樣）</span><input type="text" id="mvHero" value="${esc((p.characters[0]||{}).name||'')}" placeholder="例如：小晴"></label>
 <label class="field"><span>畫風</span><select id="mvStyle">${C.STYLES.map(s=>'<option value="'+s.id+'"'+(p.style===s.id?' selected':'')+'>'+esc(s.zh)+'</option>').join('')}</select></label>
 <label class="field"><span>放邊個平台？（自動定畫面尺寸）</span><select id="mvPlatform">
 ${C.PLATFORM_PRESETS.map(x=>'<option value="'+x.id+'">'+esc(x.zh)+'（'+x.width+'×'+x.height+'）</option>').join('')}</select></label></div>
 <h3>第 4 步：聽節奏（本機分析，誠實估算）</h3>
 <div class="row"><button class="btn" id="mvAnalyze">🎧 分析節奏</button>
 <label>速度（每分鐘幾多拍，可改）<input type="number" id="mvBpm" min="0" max="240" value="${mv.bpm||''}" style="width:90px"></label></div>
 <p class="small" id="mvAnalysis">${esc(mv.analysis||'上載音樂後撳分析：系統喺你部裝置估速度同邊段最響，唔上傳，估算唔啱可以自己改。')}</p>
 ${mv.plan.length?'<table class="plan"><tr><th>段落</th><th>時間</th><th>強弱</th><th>鏡頭</th></tr>'+
  mv.plan.map(s=>'<tr><td>'+esc(s.zh)+'</td><td>'+s.start+'–'+s.end+' 秒</td><td>'+esc(s.energy)+'</td><td>'+esc(s.shotSize)+' · '+esc(s.camera)+'</td></tr>').join('')+'</table>':''}
 <h3>第 5 步：自動分鏡＋歌詞字幕</h3>
 <div class="row"><button class="btn warm" id="mvStoryboard">🎬 按段落自動分鏡</button>
 <button class="btn secondary" id="mvSrt">⬇ 歌詞字幕檔</button>
 <button class="btn secondary" id="mvCsv">⬇ MV 分鏡表</button></div>
 <p class="small muted">副歌鏡頭切得快啲、畫面最精彩；前奏尾奏慢啲。歌詞逐句做字幕，下面逐句改時間。</p>
 ${mv.cues.length?'<div class="timeline">'+mv.cues.map((c,i)=>
  '<div><strong>'+esc(c.text)+'</strong> <span class="badge">'+esc(c.section)+'</span><br>'+
  '開始 <input type="number" step="0.1" min="0" value="'+c.start+'" data-cue-start="'+i+'" style="width:80px"> 秒 '+
  '完結 <input type="number" step="0.1" min="0" value="'+c.end+'" data-cue-end="'+i+'" style="width:80px"> 秒</div>').join('')+'</div>':''}
 <h3>第 6 步：連音樂睇樣片同輸出</h3>
 <canvas class="stage" id="mvStage" width="${w}" height="${h}" aria-label="MV 樣片預覽"></canvas>
 <div class="row" style="margin-top:12px"><button class="btn" id="mvPlay">▶ 連音樂播放樣片</button>
 <button class="btn warm" id="mvRender">⬇ 輸出 MV（連音樂）</button></div>
 <p class="muted small">輸出會即時播放全首歌一次錄低，格式按你瀏覽器支援（MP4 或 WebM）明示；請唔好切走分頁。未上載音樂就輸出唔到連音樂版，可以先去「動畫樣片」頁出無聲樣片。</p>
 <div id="mvStatus" class="small" aria-live="polite"></div></div>
 ${adSlot()}`;
 bindAd();
 const cv=$('#mvStage'),ctx=cv.getContext('2d'); drawStageAt(ctx,w,h,p,0);
 const collect=()=>{ const lt=$('#mvLyrics'); if(lt)mv.lyrics=lt.value;
  p.background=p.background||{}; p.background.settingText=$('#mvSetting').value.trim();
  const hero=$('#mvHero').value.trim();
  if(hero){ if(!p.characters.length)p.characters=[{name:hero,appearance:'',outfit:'',personality:'',locked:''}];
   else p.characters[0].name=hero; }
  p.style=$('#mvStyle').value;
  const plan=C.platformPlan([$('#mvPlatform').value]); p.ratio=plan.primaryRatio;
  p.platforms=[$('#mvPlatform').value];
  mv.bpm=Number($('#mvBpm').value)||0; };
 $$('[data-mvlyric]').forEach(b=>b.onclick=()=>{collect();mv.lyricMode=b.dataset.mvlyric;
  saveProject();render();});
 $('#mvFile').onchange=async e=>{ const f=e.target.files[0]; if(!f)return;
  if(mvAudio.url)URL.revokeObjectURL(mvAudio.url);
  mvAudio={url:URL.createObjectURL(f),name:f.name,ctx:null,source:null};
  mv.fileName=f.name; mv.step=2;
  try{ const buf=await f.arrayBuffer();
   const AC=window.AudioContext||window.webkitAudioContext;
   const ac=new AC(); const audio=await ac.decodeAudioData(buf.slice(0));
   mv.duration=Math.round(audio.duration*10)/10; p.duration=Math.round(audio.duration);
   const ch=audio.getChannelData(0); const win=Math.floor(audio.sampleRate/2);
   const energies=[]; const onsets=[]; let prev=0;
   for(let i=0;i<ch.length;i+=win){ let sum=0; const end=Math.min(ch.length,i+win);
    for(let j=i;j<end;j+=16)sum+=ch[j]*ch[j];
    const rms=Math.sqrt(sum/Math.max(1,(end-i)/16)); energies.push(Math.round(rms*1000)/1000);
    if(rms>prev*1.6&&rms>.05)onsets.push(i/audio.sampleRate); prev=rms; }
   mv.energies=energies.slice(0,1200);
   const bpmEst=C.estimateBpmFromOnsets(onsets); if(bpmEst.bpm)mv.bpm=bpmEst.bpm;
   mv.analysis=C.energyProfile(mv.energies).plain+' '+bpmEst.plain;
   mv.plan=C.mvSectionPlan(mv.duration,mv.energies);
   ac.close&&ac.close();
  }catch(err){ mv.analysis='呢個檔案讀唔到（可能格式唔支援）。試 mp3／wav／m4a，或者先填歌詞故事，之後再上載。'; }
  saveProject(); render();
  toast('音樂已喺本機讀好，唔會上傳'); };
 $('#mvAnalyze').onclick=()=>{ collect();
  if(!mv.duration){toast('先上載音樂，先分析到節奏');return;}
  mv.plan=C.mvSectionPlan(mv.duration,mv.energies);
  if(!mv.analysis)mv.analysis=C.energyProfile(mv.energies).plain;
  saveProject();render(); };
 $('#mvStoryboard').onclick=()=>{ collect();
  const dur=mv.duration||p.duration||60;
  const lines=mv.lyricMode==='instrumental'?[]:C.parseLyrics(mv.lyrics);
  const out=C.mvStoryboard({duration:dur,bpm:mv.bpm,energies:mv.energies,
   lyricLines:lines,character:p.characters[0],
   background:{settingText:(p.background&&p.background.settingText)||'故事世界'}});
  p.scenes=out.scenes; p.duration=Math.round(dur); p.purpose='music-mv';
  mv.plan=out.plan; mv.cues=out.cues; mv.step=6;
  saveProject(); render(); toast(out.plain); };
 $$('[data-cue-start],[data-cue-end]').forEach(inp=>inp.onchange=()=>{
  const i=Number(inp.dataset.cueStart!=null?inp.dataset.cueStart:inp.dataset.cueEnd);
  const st=Number(document.querySelector('[data-cue-start="'+i+'"]').value);
  const en=Number(document.querySelector('[data-cue-end="'+i+'"]').value);
  mv.cues=C.adjustLyricCue(mv.cues,i,st,en);
  p.scenes.forEach(s=>{const c=mv.cues.find(x=>s.start>=x.start&&s.start<x.end);
   s.subtitle=c?c.text:''; s.dialogue=s.subtitle;});
  saveProject(); toast('字幕時間已改'); });
 $('#mvSrt').onclick=()=>{ collect();
  const lines=mv.lyricMode==='instrumental'?[]:C.parseLyrics(mv.lyrics);
  const cues=mv.cues.length?mv.cues:C.lyricCues(lines,mv.duration||p.duration||60);
  downloadText((p.title||'anistage')+'-lyrics.srt',C.buildMvSrt(cues)); };
 $('#mvCsv').onclick=()=>downloadText((p.title||'anistage')+'-mv-storyboard.csv',
  C.buildCsv(p.scenes,p,allAssets()),'text/csv;charset=utf-8');
 let raf=null;
 const playWithMusic=(destStream,onDone)=>{ const playerEl=$('#mvPlayer');
  if(!playerEl||!mvAudio.url){toast('先上載音樂，先連到音樂播放');return false;}
  playerEl.currentTime=0;
  if(destStream){ try{ mvAudio.ctx=mvAudio.ctx||new (window.AudioContext||window.webkitAudioContext)();
    if(!mvAudio.source){ mvAudio.source=mvAudio.ctx.createMediaElementSource(playerEl);
     mvAudio.source.connect(mvAudio.ctx.destination); }
    mvAudio.source.connect(destStream); }catch(e){} }
  playerEl.play();
  const tick=()=>{ drawStageAt(ctx,w,h,p,playerEl.currentTime);
   const c=mv.cues.find(x=>playerEl.currentTime>=x.start&&playerEl.currentTime<x.end);
   $('#mvStatus').textContent='播放中 '+playerEl.currentTime.toFixed(1)+' 秒'+(c?' · 🎤 '+c.text:'');
   if(!playerEl.ended&&!playerEl.paused)raf=requestAnimationFrame(tick);
   else if(onDone)onDone(); };
  raf=requestAnimationFrame(tick); return true; };
 $('#mvPlay').onclick=()=>playWithMusic(null,null);
 $('#mvRender').onclick=()=>{ collect();
  if(!mvAudio.url){toast('先上載音樂，先輸出到連音樂 MV');return;}
  if(!window.MediaRecorder||!cv.captureStream){toast('呢個瀏覽器唔支援錄影輸出，請改用 Chrome／Edge，或匯出分鏡包');return;}
  const stream=cv.captureStream(p.fps||24); let audioDest=null;
  try{ mvAudio.ctx=mvAudio.ctx||new (window.AudioContext||window.webkitAudioContext)();
   audioDest=mvAudio.ctx.createMediaStreamDestination();
   audioDest.stream.getAudioTracks().forEach(tr=>stream.addTrack(tr)); }catch(e){}
  const mime=['video/mp4;codecs=avc1,mp4a','video/mp4','video/webm;codecs=vp9,opus','video/webm']
   .find(m=>{try{return MediaRecorder.isTypeSupported(m);}catch(e){return false;}});
  if(!mime){toast('瀏覽器唔支援可用影片格式，請匯出分鏡包接力');return;}
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6000000});
  const chunks=[]; rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  rec.onstop=()=>{const ext=mime.includes('mp4')?'mp4':'webm';
   download((p.title||'anistage')+'-MV.'+ext,new Blob(chunks,{type:mime}));
   toast('MV 已下載（'+ext.toUpperCase()+' 連音樂，瀏覽器支援格式）');};
  rec.start(250); $('#mvStatus').textContent='輸出中…即時播放全首歌，請唔好切走分頁';
  if(!playWithMusic(audioDest,()=>setTimeout(()=>{try{rec.stop();}catch(e){}},400))){
   try{rec.stop();}catch(e){} } };
}


function tabCreate(el){ const p=project; let photoUrl='';
 el.innerHTML=`<div class="card"><h2>🪄 ${t('createTitle')}</h2><p class="muted">${t('createNote')}</p>
 <h3>📷 相片變動畫</h3><p class="small">${esc(C.photoMotionPlan('zoom-in').consent)}</p>
 <label class="field"><span>上載相（只喺你部裝置）</span><input type="file" id="crPhoto" accept="image/*"></label>
 <div id="crPhotoBox"></div>
 <label class="field"><span>想邊度郁？</span><select id="crMotion">${C.PHOTO_MOTIONS.map(m=>'<option value="'+m[0]+'">'+m[1]+'——'+m[2]+'</option>').join('')}</select></label>
 <div class="row"><button class="btn" id="crPhotoApply">套用到第一鏡關鍵幀</button>
 <button class="btn secondary" id="crPhotoHandoff">⬇ 圖生影片交接包</button></div>
 <h3>🎙 自己錄旁白</h3><p class="small">安靜地方錄，手機離口約一隻手掌。錄完按字幕句長自動對齊時間，可再改。錄音只存本機。</p>
 <div class="row"><button class="btn" id="crRec">● 開始錄音</button><button class="btn secondary" id="crRecStop" disabled>■ 停止</button></div>
 <div id="crRecBox" class="small"></div>
 <h3>🎂 生日節日賀卡動畫</h3>
 <div class="two"><label class="field"><span>節日</span><select id="crFest">${C.FESTIVALS.map(f=>'<option value="'+f[0]+'">'+f[1]+'</option>').join('')}</select></label>
 <label class="field"><span>送俾邊個（填名）</span><input type="text" id="crName" placeholder="例如：婆婆"></label></div>
 <label class="field"><span>祝福語</span><input type="text" id="crMsg" placeholder="祝你身體健康，日日開心！"></label>
 <button class="btn warm" id="crGreeting">🎁 一撳出賀卡動畫（WhatsApp 尺寸）</button>
 <h3>💬 漫畫模式</h3><p class="small">將而家分鏡變漫畫格連對白泡，匯出 ZIP（SVG 格，唔使 Key）。</p>
 <button class="btn" id="crComic">⬇ 匯出漫畫 ZIP</button>
 <h3>🎬 影片 API 直連（自己 Key，花錢警告）</h3>
 <div class="why">${esc(C.videoApiRequest('fal',{seconds:5},'').costWarning)}<br>${esc(C.videoApiRequest('fal',{seconds:5},'').fallback)}</div>
 <div class="two"><label class="field"><span>供應商</span><select id="crApiProvider">${C.VIDEO_API_PROVIDERS.map(v=>'<option value="'+v.id+'">'+v.zh+'——'+v.note+'</option>').join('')}</select></label>
 <label class="field"><span>你嘅 Key（只用呢次，唔儲存）</span><input type="password" id="crApiKey" autocomplete="off"></label></div>
 <button class="btn" id="crApiSend">預覽後送出第一鏡生成</button>
 <div id="crApiStatus" class="small" aria-live="polite"></div></div>${adSlot()}`;
 bindAd();
 $('#crPhoto').onchange=e=>{const f=e.target.files[0];if(!f)return;
  photoUrl=URL.createObjectURL(f);
  $('#crPhotoBox').innerHTML='<img src="'+photoUrl+'" alt="你上載嘅相" style="max-width:100%;border-radius:12px">';};
 $('#crPhotoApply').onclick=()=>{ if(!photoUrl){toast('先上載相');return;}
  const plan=C.photoMotionPlan($('#crMotion').value,5);
  if(!p.scenes.length)p.scenes=C.generateScript(p);
  const img=new Image(); img.onload=()=>{ const cv=document.createElement('canvas');
   cv.width=960;cv.height=960*img.height/img.width;
   cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
   p.scenes[0].frame=cv.toDataURL('image/png');
   p.scenes[0].camera=plan.zh; p.scenes[0].action+='（相片動效：'+plan.zh+'）';
   saveProject(); toast(plan.plain); }; img.src=photoUrl; };
 $('#crPhotoHandoff').onclick=()=>{const plan=C.photoMotionPlan($('#crMotion').value,5);
  downloadText((p.title||'anistage')+'-photo-handoff.txt',
   '相片變動畫交接包\n動效：'+plan.zh+'\n'+plan.plain+'\n'+plan.consent+
   '\n本地路線：ComfyUI 圖生影片工作流；雲端：自己 Key 影片 API。');};
 let rec=null,chunks=[];
 $('#crRec').onclick=async()=>{ try{ const stream=await navigator.mediaDevices.getUserMedia({audio:true});
   rec=new MediaRecorder(stream); chunks=[];
   rec.ondataavailable=e=>chunks.push(e.data);
   rec.onstop=()=>{ stream.getTracks().forEach(tr=>tr.stop());
    const url=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType}));
    const lines=p.scenes.map(s=>s.dialogue||s.subtitle).filter(Boolean);
    const cues=C.narrationAlign(lines,C.totalSeconds(p.scenes)||60);
    $('#crRecBox').innerHTML='<audio controls src="'+url+'" style="width:100%"></audio>'+
     cues.map(c=>'<div>'+c.start+'–'+c.end+' 秒：'+esc(c.text)+'</div>').join('')+
     '<p>降噪提示：有風扇聲就閂窗閂扇再錄；太細聲就拎近啲。</p>'; };
   rec.start(); $('#crRec').disabled=true; $('#crRecStop').disabled=false;
  }catch(e){ toast('用唔到咪高峰：請喺瀏覽器允許錄音權限'); } };
 $('#crRecStop').onclick=()=>{ if(rec)rec.stop(); $('#crRec').disabled=false; $('#crRecStop').disabled=true; };
 $('#crGreeting').onclick=()=>{ const g=C.greetingPlan($('#crFest').value,$('#crName').value,$('#crMsg').value);
  p.ratio=g.ratio; p.duration=11; p.title=g.zh+'賀卡';
  p.scenes=g.scenes.map((s,i)=>({index:i+1,beat:s.beat,action:s.action,dialogue:s.subtitle,
   subtitle:s.subtitle,seconds:s.seconds,shotSize:'中景',camera:'緩慢推近',speed:'慢',sfx:'',assetRefs:[],review:'pending'}));
  saveProject(); studioTab='animate'; render(); toast(g.plain); };
 $('#crComic').onclick=()=>{ const pages=C.comicPanels(p.scenes,4); const files=[];
  pages.forEach(pg=>pg.panels.forEach((panel,i)=>files.push({
   name:'page'+pg.page+'-panel'+(i+1)+'.svg',
   data:new TextEncoder().encode(C.comicSvg(panel,800,600))})));
  download((p.title||'anistage')+'-comic.zip',zipStore(files)); };
 $('#crApiSend').onclick=()=>{ const key=$('#crApiKey').value.trim();
  if(!key){toast('先填你自己嘅 Key（唔會儲存）');return;}
  if(!p.scenes.length)p.scenes=C.generateScript(p);
  const scene=p.scenes[0]; const pr=C.shotPrompt(p,scene,allAssets());
  const req=C.videoApiRequest($('#crApiProvider').value,scene,pr.video);
  confirmSend(req.costWarning+'\nPOST '+req.url+'\n'+JSON.stringify(req.body,null,1),async()=>{
   $('#crApiStatus').textContent='送出中…';
   try{ const res=await fetch(req.url,{method:'POST',
     headers:{'Content-Type':'application/json','Authorization':(req.provider==='fal'?'Key ':'Bearer ')+key},
     body:JSON.stringify(req.body)});
    const txt=(await res.text()).slice(0,800);
    $('#crApiStatus').textContent=res.ok?('✅ 已送出，供應商回覆：'+txt):
     ('⚠️ 供應商回覆 '+res.status+'：'+txt+'。'+req.fallback);
   }catch(e){ $('#crApiStatus').textContent='⚠️ 連唔到供應商：'+e.message+'。'+req.fallback; }
  }); };
}


function tabEdit(el){ const p=project;
 el.innerHTML=`<div class="card"><h2>✂️ ${t('editTitle')}</h2><p class="muted">${t('editNote')}</p>
 <details open><summary><strong>🎞 時間軸剪輯（修剪／分割／轉場／變速／卡拉OK字）</strong></summary>
 <div class="timeline">${p.scenes.map((s,i)=>'<div><strong>鏡 '+s.index+'</strong> '+esc(s.beat||'')+
  ' · <input type="number" step="0.5" min="1" value="'+s.seconds+'" data-trim="'+i+'" style="width:70px"> 秒 '+
  '<button class="btn small secondary" data-split="'+i+'">分割</button> '+
  '<select data-speed="'+i+'"><option value="0.5">慢一半</option><option value="1" selected>原速</option><option value="2">快一倍</option></select> '+
  '<select data-trans="'+i+'">'+C.TRANSITIONS.map(tr=>'<option value="'+tr[0]+'"'+(s.transition===tr[0]?' selected':'')+'>'+tr[1]+'</option>').join('')+'</select>'+
  '<br><span class="small muted">'+esc(s.subtitle||s.dialogue||'')+'</span></div>').join('')}</div>
 <button class="btn small" id="edKaraoke">⬇ 逐字卡拉OK字幕</button></details>
 <details><summary><strong>🖼 封面 A/B/C 三款</strong></summary>
 <div class="choice-grid">${C.coverVariants(p.title,p.idea).map(v=>'<div class="choice"><span class="badge">'+v.id+' · '+v.zh+'</span><strong>'+esc(v.title)+'</strong><span class="muted">'+esc(v.sub)+'<br>'+esc(v.layout)+' · '+esc(v.palette)+'</span></div>').join('')}</div>
 <p class="small muted">三款唔同風格，揀一款用，或者逐款試邊款多人㩒。</p></details>
 <details><summary><strong>🧑‍🏫 教學講解白板模式</strong></summary>
 <label class="field"><span>教學主題</span><input type="text" id="edTopic" placeholder="例如：點樣分辨真假新聞"></label>
 <label class="field"><span>重點（一行一點，最多六點）</span><textarea id="edPoints" placeholder="睇來源&#10;查日期&#10;對照其他報道"></textarea></label>
 <button class="btn" id="edWhiteboard">一撳出白板講解分鏡</button></details>
 <details><summary><strong>🛍 產品廣告模式</strong></summary>
 <div class="two"><label class="field"><span>產品名</span><input type="text" id="edProduct"></label>
 <label class="field"><span>價錢 HK$（可留空）</span><input type="number" id="edPrice"></label></div>
 <label class="field"><span>賣點一句</span><input type="text" id="edSelling" placeholder="例如：三秒搞掂，唔使工具"></label>
 <button class="btn" id="edAd">一撳出廣告分鏡（直版）</button>
 <p class="small muted">${esc(C.productAdPlan('x').disclosure)}</p></details>
 <details><summary><strong>🤝 協作分享（連結／檔案）</strong></summary>
 <div class="why">${esc(C.SHARE_WARNING)}</div>
 <div class="row"><button class="btn" id="edShareLink">產生分享連結</button>
 <button class="btn secondary" id="edShareFile">⬇ 項目檔案</button></div>
 <label class="field"><span>貼上對方俾你嘅分享連結／代碼</span><textarea id="edShareIn"></textarea></label>
 <button class="btn secondary" id="edShareOpen">開啟分享項目</button>
 <div id="edShareBox" class="small"></div></details></div>${adSlot()}`;
 bindAd();
 const rerender=()=>{saveProject();render();};
 $$('[data-trim]').forEach(inp=>inp.onchange=()=>{p.scenes=C.timelineTrim(p.scenes,Number(inp.dataset.trim),Number(inp.value));rerender();});
 $$('[data-split]').forEach(b=>b.onclick=()=>{p.scenes=C.timelineSplit(p.scenes,Number(b.dataset.split));rerender();});
 $$('[data-speed]').forEach(sel=>sel.onchange=()=>{p.scenes=C.timelineSpeed(p.scenes,Number(sel.dataset.speed),Number(sel.value));rerender();});
 $$('[data-trans]').forEach(sel=>sel.onchange=()=>{p.scenes[Number(sel.dataset.trans)].transition=sel.value;saveProject();toast('轉場已設定');});
 $('#edKaraoke').onclick=()=>{ let t0=0; const lines=[];
  p.scenes.forEach(s=>{ C.karaokeCues(s.subtitle||s.dialogue||'',t0,t0+s.seconds)
   .forEach(c=>lines.push(c.start+'-'+c.end+' '+c.char)); t0+=s.seconds; });
  downloadText((p.title||'anistage')+'-karaoke.txt',lines.join('\n')); };
 $('#edWhiteboard').onclick=()=>{ const plan=C.whiteboardPlan($('#edTopic').value,
   $('#edPoints').value.split('\n').map(x=>x.trim()).filter(Boolean));
  p.ratio=plan.ratio; p.title=plan.topic;
  p.scenes=plan.scenes.map((s,i)=>({index:i+1,beat:s.beat,action:s.action,dialogue:s.subtitle,
   subtitle:s.subtitle,seconds:s.seconds,shotSize:'中景',camera:'靜止',speed:'慢',sfx:'',assetRefs:[],review:'pending'}));
  saveProject(); studioTab='animate'; render(); toast(plan.plain); };
 $('#edAd').onclick=()=>{ const plan=C.productAdPlan($('#edProduct').value,$('#edSelling').value,$('#edPrice').value);
  p.ratio=plan.ratio; p.title=plan.product+'廣告';
  p.scenes=plan.scenes.map((s,i)=>({index:i+1,beat:s.beat,action:s.action,dialogue:s.subtitle,
   subtitle:s.subtitle,seconds:s.seconds,shotSize:'近景',camera:'推近',speed:'快',sfx:'',assetRefs:[],review:'pending'}));
  saveProject(); studioTab='animate'; render(); toast(plan.disclosure); };
 $('#edShareLink').onclick=()=>{ const code=C.shareEncode(p);
  const link=location.origin+location.pathname+'#share='+code;
  $('#edShareBox').innerHTML='<label class="field"><span>分享連結（連結即權限，唔好公開貼）</span>'+
   '<textarea readonly onclick="this.select()">'+esc(link)+'</textarea></label>'; };
 $('#edShareFile').onclick=()=>downloadText((p.title||'anistage')+'-project.json',
  JSON.stringify(C.stripSecrets(p),null,2),'application/json');
 $('#edShareOpen').onclick=()=>{ const raw=$('#edShareIn').value.trim();
  const code=raw.includes('#share=')?raw.split('#share=')[1]:raw;
  const r=C.shareDecode(code);
  if(!r.ok){toast(r.error);return;}
  project=Object.assign(defaultDraft(),r.project); project.id='p'+Date.now();
  saveProject(); render(); toast('已開啟分享項目（唔含 Key）'); };
}


function tabFx(el){ const p=project;
 el.innerHTML=`<div class="card"><h2>🎨 ${t('fxTitle')}</h2><p class="muted">${t('fxNote')}</p>
 <details open><summary><strong>✏️ 手繪塗鴉變動畫</strong></summary>
 <p class="small">喺下面畫布用手指／滑鼠畫，揀郁法，一撳變第一鏡。</p>
 <canvas id="fxDraw" width="640" height="400" style="width:100%;background:#fff;border:2px solid var(--line);border-radius:12px;touch-action:none"></canvas>
 <div class="row"><label>顏色 <input type="color" id="fxColor" value="#e4572e"></label>
 <select id="fxDoodleStyle"><option value="bounce">上下彈跳</option><option value="wiggle">左右搖擺</option><option value="spin">慢慢轉圈</option><option value="grow">由細變大</option></select>
 <button class="btn small secondary" id="fxClear">清除重畫</button>
 <button class="btn" id="fxDoodleApply">變成動畫一鏡</button></div></details>
 <details><summary><strong>🟩 綠幕去背（本機）</strong></summary>
 <p class="small">上載綠幕相，系統喺本機將綠色變透明，唔上傳。背景唔均勻效果會差啲，可以調寬容度。</p>
 <label class="field"><span>綠幕相</span><input type="file" id="fxGreen" accept="image/*"></label>
 <label>寬容度 <input type="range" id="fxTol" min="30" max="180" value="90"></label>
 <div id="fxGreenBox"></div>
 <button class="btn" id="fxGreenApply">去背後套用到第一鏡</button></details>
 <details><summary><strong>🔍 超解像／補幀</strong></summary>
 ${['upscale','interpolate'].map(k=>{const u=C.upscalePlan(k);
  return '<div class="why"><strong>'+u.zh+'</strong><br>'+esc(u.local)+'<br>'+esc(u.comfy)+'</div>';}).join('')}
 <button class="btn secondary" id="fxUpscalePack">⬇ ComfyUI 交接包</button></details>
 <details><summary><strong>📦 批量出片佇列</strong></summary>
 <div class="row"><button class="btn" id="fxBatchAdd">將而家項目加入佇列</button>
 <button class="btn secondary" id="fxBatchRun">逐個出樣片包</button></div>
 <div id="fxBatchBox" class="small"></div></details>
 <details><summary><strong>⏰ 發佈排程提醒（本機）</strong></summary>
 <p class="small">${esc(C.publishReminder().plain)}</p>
 <div class="two"><label class="field"><span>平台</span><select id="fxPubPlatform">
 <option>YouTube</option><option>Instagram Reels</option><option>TikTok</option><option>小紅書</option><option>Bilibili</option><option>Facebook</option></select></label>
 <label class="field"><span>幾時提醒</span><input type="datetime-local" id="fxPubWhen"></label></div>
 <button class="btn" id="fxPubAdd">加提醒</button>
 <div id="fxPubBox" class="small"></div></details></div>${adSlot()}`;
 bindAd();
 const cv=$('#fxDraw'),ctx=cv.getContext('2d'); ctx.lineWidth=8;ctx.lineCap='round'; /* Apple Pencil: pointer events + pressure */
 let drawing=false,last=null;
 const pos=e=>{const r=cv.getBoundingClientRect();
  return {x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height};};
 cv.addEventListener('pointerdown',e=>{drawing=true;last=pos(e);});
 cv.addEventListener('pointermove',e=>{ if(!drawing)return; const pt=pos(e);
  ctx.strokeStyle=$('#fxColor').value; ctx.lineWidth=e.pointerType==='pen'?4+(e.pressure||.5)*10:8; ctx.beginPath();
  ctx.moveTo(last.x,last.y);ctx.lineTo(pt.x,pt.y);ctx.stroke(); last=pt; });
 ['pointerup','pointerleave'].forEach(ev=>cv.addEventListener(ev,()=>drawing=false));
 $('#fxClear').onclick=()=>ctx.clearRect(0,0,cv.width,cv.height);
 $('#fxDoodleApply').onclick=()=>{ const plan=C.doodlePlan($('#fxDoodleStyle').value);
  if(!p.scenes.length)p.scenes=C.generateScript(p);
  p.scenes[0].frame=cv.toDataURL('image/png');
  p.scenes[0].action='手繪塗鴉'+plan.zh; p.scenes[0].camera=plan.zh;
  saveProject(); studioTab='animate'; render(); toast(plan.plain); };
 let greenImg=null;
 $('#fxGreen').onchange=e=>{const f=e.target.files[0];if(!f)return;
  greenImg=new Image(); greenImg.onload=()=>{
   $('#fxGreenBox').innerHTML='<p class="small">相已讀好，撳下面去背。</p>';};
  greenImg.src=URL.createObjectURL(f);};
 $('#fxGreenApply').onclick=()=>{ if(!greenImg){toast('先上載綠幕相');return;}
  const c2=document.createElement('canvas'); c2.width=greenImg.width;c2.height=greenImg.height;
  const x2=c2.getContext('2d'); x2.drawImage(greenImg,0,0);
  const data=x2.getImageData(0,0,c2.width,c2.height); const tol=Number($('#fxTol').value);
  for(let i=0;i<data.data.length;i+=4){
   data.data[i+3]=C.chromaKeyPixel(data.data[i],data.data[i+1],data.data[i+2],[0,255,0],tol); }
  x2.putImageData(data,0,0);
  if(!p.scenes.length)p.scenes=C.generateScript(p);
  p.scenes[0].frame=c2.toDataURL('image/png'); saveProject();
  $('#fxGreenBox').innerHTML='<img src="'+p.scenes[0].frame+'" alt="去背結果" style="max-width:100%;background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/24px 24px;border-radius:12px">';
  toast('去背完成，已套用到第一鏡'); };
 $('#fxUpscalePack').onclick=()=>downloadText((p.title||'anistage')+'-upscale-handoff.txt',
  C.upscalePlan('upscale').comfy+'\n'+C.upscalePlan('interpolate').comfy+
  '\n逐鏡關鍵幀去「關鍵幀」頁下載，處理完貼返入嚟。');
 let queue=store.get('batchQueue',[]);
 const renderQueue=()=>{ $('#fxBatchBox').innerHTML=queue.length?
   queue.map(j=>'<div>'+esc(j.title)+' · '+esc(j.status)+' · '+j.progress+'%</div>').join('')
   :'佇列係空嘅。'; };
 renderQueue();
 $('#fxBatchAdd').onclick=()=>{ queue=C.batchQueueReducer(queue,{type:'add',title:p.title||p.idea});
  store.set('batchQueue',queue); renderQueue(); };
 $('#fxBatchRun').onclick=()=>{ if(!queue.length){toast('先加入佇列');return;}
  queue.forEach(j=>{ queue=C.batchQueueReducer(queue,{type:'start',id:j.id});
   queue=C.batchQueueReducer(queue,{type:'progress',id:j.id,progress:100}); });
  store.set('batchQueue',queue); renderQueue();
  downloadText((p.title||'anistage')+'-batch-handoff.txt',handoffText(p));
  toast('佇列處理完成，已下載交接包'); };
 const renderReminders=()=>{ const list=store.get('publishReminders',[]);
  const due=C.dueReminders(list,new Date().toISOString());
  $('#fxPubBox').innerHTML=(due.length?'<div class="why">⏰ 到時間喇：'+
   due.map(r=>esc(r.platform)+'《'+esc(r.title)+'》').join('、')+'——記得自己上載。</div>':'')+
   list.map(r=>'<div>'+esc(r.when.replace('T',' '))+' · '+esc(r.platform)+'《'+esc(r.title)+'》</div>').join(''); };
 renderReminders();
 $('#fxPubAdd').onclick=()=>{ const when=$('#fxPubWhen').value;
  if(!when){toast('先揀提醒時間');return;}
  const list=store.get('publishReminders',[]);
  list.push(C.publishReminder($('#fxPubPlatform').value,when,p.title));
  store.set('publishReminders',list); renderReminders();
  toast('提醒已加（本機，唔會自動上載）'); };
}


function tabMore(el){ const p=project;
 el.innerHTML=`<div class="card"><h2>📚 ${t('moreTitle')}</h2><p class="muted">${t('moreNote')}</p>
 <details open><summary><strong>📄 文件變動畫</strong></summary>
 <p class="small">${esc(C.DOC_FORMAT_NOTE)}</p>
 <label class="field"><span>上載 txt／md，或貼文章</span><input type="file" id="moDocFile" accept=".txt,.md,text/plain"></label>
 <label class="field"><span>文章內容</span><textarea id="moDocText" placeholder="貼上文章，系統本機拆成一鏡一鏡"></textarea></label>
 <button class="btn" id="moDocGo">拆成分鏡</button></details>
 <details><summary><strong>📖 繪本朗讀模式</strong></summary>
 <p class="small">將分鏡變繪本頁，大字加廣東話朗讀，小朋友跟住睇。</p>
 <div id="moBook">${C.pictureBookPages(p.scenes).map(pg=>'<div class="why"><strong>第 '+pg.page+' 頁</strong><br><span style="font-size:1.3em">'+esc(pg.text)+'</span><br><button class="btn small secondary" data-read="'+esc(pg.text)+'">🔊 朗讀呢頁</button></div>').join('')||'未有分鏡，先去劇本頁生成。'}</div></details>
 <details><summary><strong>✝️ 聖經故事模式（教會零廣告）</strong></summary>
 <div class="why">${C.bibleStoryPlan('','').rules.map(esc).join('<br>')}</div>
 <div class="two"><label class="field"><span>經文出處</span><input type="text" id="moPassage" placeholder="例如：創世記 1:1"></label>
 <label class="field"><span>經文原句（鎖定唔准改）</span><input type="text" id="moVerse" placeholder="起初，神創造天地。"></label></div>
 <button class="btn" id="moBibleGo">出聖經故事分鏡（開教會模式）</button></details>
 <details><summary><strong>🔀 互動分支動畫</strong></summary>
 <p class="small">寫節點同選擇，匯出互動 HTML，觀眾㩒選擇決定結局。一行一個節點：標題|內容|選擇1&gt;節點編號,選擇2&gt;節點編號</p>
 <label class="field"><span>分支腳本</span><textarea id="moBranch">開始|小鴨企喺池邊|跳落水&gt;n2,唔敢&gt;n3
n2|小鴨游得好開心|
n3|朋友鼓勵佢|再試一次&gt;n2</textarea></label>
 <button class="btn" id="moBranchGo">⬇ 匯出互動 HTML</button>
 <div id="moBranchBox" class="small"></div></details>
 <details><summary><strong>🖼 回憶相簿動畫</strong></summary>
 <label class="field"><span>上載相（可多選，只喺你部裝置）</span><input type="file" id="moPhotos" accept="image/*" multiple></label>
 <label class="field"><span>主題</span><input type="text" id="moTheme" placeholder="例如：婆婆八十大壽"></label>
 <button class="btn warm" id="moAlbumGo">變相簿動畫</button></details></div>${adSlot()}`;
 bindAd();
 $('#moDocFile').onchange=e=>{const f=e.target.files[0];if(!f)return;
  f.text().then(txt=>{$('#moDocText').value=txt;});};
 $('#moDocGo').onclick=()=>{ const scenes=C.docToScenes($('#moDocText').value,12);
  if(!scenes.length){toast('先貼文章內容');return;}
  p.scenes=scenes; saveProject(); studioTab='board'; render();
  toast('已拆成 '+scenes.length+' 鏡'); };
 $$('[data-read]').forEach(b=>b.onclick=()=>readAloud(b.dataset.read));
 $('#moBibleGo').onclick=()=>{ const plan=C.bibleStoryPlan($('#moPassage').value,$('#moVerse').value);
  p.church=true; p.title='聖經故事：'+plan.passage;
  p.scenes=plan.scenes.map((s,i)=>({index:i+1,beat:s.beat,action:s.action,dialogue:s.subtitle,
   subtitle:s.subtitle,seconds:s.seconds,shotSize:'中景',camera:'緩慢推近',speed:'慢',sfx:'',
   assetRefs:[],review:'pending',verbatim:i===0}));
  saveProject(); studioTab='animate'; render();
  toast('教會模式已開：零廣告，經文原句鎖定'); };
 $('#moBranchGo').onclick=()=>{ const nodes=$('#moBranch').value.split('\n')
   .map(x=>x.trim()).filter(Boolean).map((line,i)=>{ const parts=line.split('|');
    const title=parts[0]||('節點 '+(i+1));
    const id=/^n\d+$/.test(title)?title:'n'+(i+1);
    return {id,title:title===id?'節點 '+(i+1):title,text:parts[1]||'',
     choices:(parts[2]||'').split(',').map(x=>x.trim()).filter(Boolean).map(c=>{
      const m=c.split('>');return {label:m[0],to:(m[1]||'').trim()};})}; });
  const graph=C.branchGraph(nodes);
  $('#moBranchBox').textContent=graph.plain;
  if(graph.ok)downloadText((p.title||'anistage')+'-interactive.html',
   C.interactiveHtml(p.title,graph),'text/html;charset=utf-8'); };
 $('#moAlbumGo').onclick=()=>{ const files=[...$('#moPhotos').files];
  if(!files.length){toast('先揀相');return;}
  const plan=C.memoryAlbumPlan(files.length,$('#moTheme').value);
  p.title=plan.theme+'相簿'; p.duration=plan.totalSeconds;
  p.scenes=files.map((f,i)=>({index:i+1,beat:'回憶 '+(i+1),
   action:'相片'+plan.transitions[i%3]+'，溫暖色調',dialogue:'',subtitle:plan.theme,
   seconds:plan.secondsPerPhoto,shotSize:'全景',camera:plan.transitions[i%3],
   speed:'慢',sfx:'',assetRefs:[],review:'pending'}));
  let done=0; files.forEach((f,i)=>{ const img=new Image();
   img.onload=()=>{ const cv=document.createElement('canvas');
    cv.width=960;cv.height=960*img.height/img.width;
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
    p.scenes[i].frame=cv.toDataURL('image/png');
    if(++done===files.length){saveProject();studioTab='animate';render();toast(plan.plain);} };
   img.src=URL.createObjectURL(f); }); };
}


function tabAudio2(el){ const p=project;
 el.innerHTML=`<div class="card"><h2>🔊 ${t('audio2Title')}</h2><p class="muted">${t('audio2Note')}</p>
 <details open><summary><strong>🎵 音效庫（本機合成＋免費來源）</strong></summary>
 <div class="row">${C.SFX_LIBRARY.map(s=>'<button class="btn small secondary" data-sfx="'+s.id+'">▶ '+s.zh+'</button>').join('')}</div>
 <p class="small">上面音效係本機即時合成，免費唔使授權。更多音效去免費庫逐個睇授權：
 ${C.SFX_SOURCES.map(s=>'<a href="'+s.url+'" target="_blank" rel="noopener">'+esc(s.name)+'</a>（'+esc(s.note)+'）').join(' · ')}</p></details>
 <details><summary><strong>🎙 多人配音分工（檔案收集）</strong></summary>
 <p class="small">按角色分工，每人錄自己嗰份音檔傳返嚟。冇後端，唔扮即時協作。</p>
 ${C.voiceRoles(p.scenes).map(r=>'<div class="why"><strong>'+esc(r.role)+'</strong>（'+r.lines.length+' 句）'+
  r.lines.map(l=>'<br>鏡 '+l.index+'：'+esc(l.line)).join('')+
  '<br><label class="btn small secondary" style="cursor:pointer">上載 '+esc(r.role)+' 錄音<input type="file" accept="audio/*" class="sr" data-voicefile="'+esc(r.role)+'"></label> <span class="small" data-voicestat="'+esc(r.role)+'"></span></div>').join('')||'<p>未有對白。</p>'}
 <button class="btn secondary" id="auVoicePack">⬇ 配音分工清單</button></details>
 <details><summary><strong>👁 口述影像版</strong></summary>
 <p class="small">俾視障朋友聽畫面發生咩事。</p>
 <div class="row"><button class="btn" id="auDescPlay">🔊 朗讀口述影像</button>
 <button class="btn secondary" id="auDescDl">⬇ 口述影像文字</button></div>
 ${C.audioDescription(p.scenes).map(d=>'<div class="small">鏡 '+d.index+'：'+esc(d.text)+'</div>').join('')}</details>
 <details><summary><strong>🏷 標題標籤助手</strong></summary>
 <div id="auTags">${(()=>{const h=C.titleTagHelper(p.idea||p.title,'youtube');
  return h.titles.map(x=>'<div class="why">'+esc(x)+'</div>').join('')+
  '<p class="small">'+esc(h.tags.join(' '))+'<br>'+esc(h.plain)+'</p>';})()}</div>
 <button class="btn secondary" id="auTagsDl">⬇ 標題標籤文案</button></details>
 <details><summary><strong>📦 範本庫（檔案分享）</strong></summary>
 <div class="row"><button class="btn" id="auTplExport">⬇ 匯出做範本檔案</button>
 <label class="btn secondary" style="cursor:pointer">匯入範本檔案<input type="file" id="auTplImport" accept="application/json" class="sr"></label></div>
 <p class="small muted">範本唔含 Key 同音樂，傳俾朋友匯入就用到你嘅分鏡同設定。</p></details></div>${adSlot()}`;
 bindAd();
 $$('[data-sfx]').forEach(b=>b.onclick=()=>{ const s=C.SFX_LIBRARY.find(x=>x.id===b.dataset.sfx);
  try{ const ac=new (window.AudioContext||window.webkitAudioContext)();
   const o=ac.createOscillator(),g=ac.createGain(); o.type=s.type;o.frequency.value=s.freq;
   g.gain.setValueAtTime(.25,ac.currentTime);
   g.gain.exponentialRampToValueAtTime(.01,ac.currentTime+s.dur);
   o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+s.dur);
  }catch(e){toast('呢個瀏覽器播唔到音效');} });
 $$('[data-voicefile]').forEach(inp=>inp.onchange=()=>{ const f=inp.files[0]; if(!f)return;
  const stat=document.querySelector('[data-voicestat="'+inp.dataset.voicefile+'"]');
  if(stat)stat.innerHTML='✅ 已收到 '+esc(f.name)+' <audio controls src="'+URL.createObjectURL(f)+'"></audio>'; });
 $('#auVoicePack').onclick=()=>downloadText((p.title||'anistage')+'-voice-roles.txt',
  C.voiceRoles(p.scenes).map(r=>r.role+'：\n'+r.lines.map(l=>'鏡 '+l.index+' '+l.line).join('\n')).join('\n\n'));
 $('#auDescPlay').onclick=()=>readAloud(C.audioDescription(p.scenes).map(d=>d.text).join(' '));
 $('#auDescDl').onclick=()=>downloadText((p.title||'anistage')+'-audio-description.txt',
  C.audioDescription(p.scenes).map(d=>'鏡 '+d.index+'：'+d.text).join('\n'));
 $('#auTagsDl').onclick=()=>{const h=C.titleTagHelper(p.idea||p.title,'youtube');
  downloadText((p.title||'anistage')+'-title-tags.txt',
   h.titles.join('\n')+'\n\n'+h.description);};
 $('#auTplExport').onclick=()=>downloadText((p.title||'anistage')+'-template.json',
  JSON.stringify(C.templatePack(p),null,2),'application/json');
 $('#auTplImport').onchange=e=>{const f=e.target.files[0];if(!f)return;
  f.text().then(txt=>{ let obj; try{obj=JSON.parse(txt);}catch(err){toast('檔案格式唔啱');return;}
   const r=C.templateUnpack(obj); if(!r.ok){toast(r.error);return;}
   project=Object.assign(defaultDraft(),r.project); project.id='p'+Date.now();
   saveProject(); render(); toast('範本已匯入'); });};
}


function tabPublish2(el){ const p=project;
 el.innerHTML=`<div class="card"><h2>🚀 ${t('publish2Title')}</h2><p class="muted">${t('publish2Note')}</p>
 <details open><summary><strong>📺 系列追更包</strong></summary>
 <div class="why">${C.seriesFollowPack(p).checklist.map(esc).join('<br>')}</div>
 <button class="btn secondary" id="puFollowDl">⬇ 追更清單</button></details>
 <details><summary><strong>🛡 內容安全檢查（本機）</strong></summary>
 <button class="btn" id="puSafety">檢查而家劇本</button>
 <div id="puSafetyBox" class="small"></div></details>
 <details><summary><strong>📊 數據圖表／地圖／歷史時間線動畫</strong></summary>
 <label class="field"><span>類型</span><select id="puDataKind">
 <option value="bar">柱形圖</option><option value="map">地圖標記</option><option value="timeline">歷史時間線</option></select></label>
 <label class="field"><span>數據（一行一項：名稱,數字）</span>
 <textarea id="puData" placeholder="2024,120&#10;2025,180&#10;2026,260"></textarea></label>
 <button class="btn" id="puDataGo">變數據動畫分鏡</button>
 <p class="small muted">${esc(C.dataChartPlan([]).plain)}</p></details>
 <details><summary><strong>🎤 虛擬主播模式</strong></summary>
 <p class="small">${esc(C.virtualPresenterPlan('').identity)}</p>
 <label class="field"><span>主播名</span><input type="text" id="puHostName" placeholder="例如：小主播"></label>
 <label class="field"><span>講稿（一行一句）</span><textarea id="puHostScript" placeholder="大家好，今日講一個故事"></textarea></label>
 <button class="btn" id="puHostGo">出主播分鏡</button></details>
 <details><summary><strong>☁️ 自己雲端備份引導</strong></summary>
 <ol class="small">${C.CLOUD_BACKUP_STEPS.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol>
 <button class="btn" id="puBackup">⬇ 匯出備份 JSON（唔含 Key）</button></details></div>${adSlot()}`;
 bindAd();
 $('#puFollowDl').onclick=()=>{const f=C.seriesFollowPack(p);
  downloadText((p.title||'anistage')+'-follow-pack.txt',
   f.title+' 追更包\n'+f.checklist.join('\n')+'\n\n'+
   f.schedule.map(s=>'第 '+s.episode+' 集 '+s.title+'（'+s.status+'）').join('\n'));};
 $('#puSafety').onclick=()=>{ const text=p.scenes.map(s=>s.action+' '+s.dialogue).join(' ')+' '+p.idea;
  const r=C.contentSafetyCheck(text,p.audience);
  $('#puSafetyBox').innerHTML='<div class="why">'+(r.ok?'✅ ':'⚠️ ')+esc(r.plain)+
   (r.hits.length?'<br>'+r.hits.map(esc).join('<br>'):'')+'</div>'; };
 $('#puDataGo').onclick=()=>{ const rows=$('#puData').value.split('\n')
   .map(x=>x.trim()).filter(Boolean).map(line=>{const parts=line.split(/[,，]/);
    return {label:parts[0],value:Number(parts[1])||0};});
  const plan=C.dataChartPlan(rows,$('#puDataKind').value);
  if(!plan.scenes.length){toast('先填數據');return;}
  p.scenes=plan.scenes; saveProject(); studioTab='animate'; render(); toast(plan.plain); };
 $('#puHostGo').onclick=()=>{ const plan=C.virtualPresenterPlan($('#puHostName').value,$('#puHostScript').value);
  if(!plan.scenes.length){toast('先寫講稿');return;}
  p.title=plan.name+'主播片'; p.scenes=plan.scenes;
  saveProject(); studioTab='animate'; render(); toast(plan.identity); };
 $('#puBackup').onclick=()=>downloadText((p.title||'anistage')+'-backup.json',
  JSON.stringify(C.stripSecrets(p),null,2),'application/json');
}


function tabLife(el){ const p=project;
 el.innerHTML=`<div class="card"><h2>🎉 ${t('lifeTitle')}</h2><p class="muted">${t('lifeNote')}</p>
 <details open><summary><strong>💒 婚禮／壽宴／畢業範本</strong></summary>
 <div class="two"><label class="field"><span>範本</span><select id="lfTpl">
 ${C.LIFE_TEMPLATES.map(x=>'<option value="'+x.id+'">'+x.zh+'——'+esc(x.note)+'</option>').join('')}</select></label>
 <label class="field"><span>主角名（例如新人名）</span><input type="text" id="lfNames" placeholder="例如：阿明 ❤ 小芬"></label></div>
 <button class="btn warm" id="lfGo">一撳出範本分鏡</button></details>
 <details><summary><strong>✈️ 旅遊行程動畫</strong></summary>
 <div class="two"><label class="field"><span>目的地</span><input type="text" id="lfDest" placeholder="例如：京都"></label>
 <label class="field"><span>幾多日</span><input type="number" id="lfDays" value="3" min="1" max="14"></label></div>
 <button class="btn" id="lfTravel">出旅遊分鏡</button></details>
 <details><summary><strong>📣 招聘／活動宣傳範本</strong></summary>
 <div class="two"><label class="field"><span>類型</span><select id="lfPromoKind">
 <option value="recruit">招聘</option><option value="event">活動宣傳</option></select></label>
 <label class="field"><span>機構名</span><input type="text" id="lfOrg"></label></div>
 <label class="field"><span>詳情一句</span><input type="text" id="lfDetail" placeholder="例如：6月1日社區中心，免費入場"></label>
 <button class="btn" id="lfPromo">出宣傳分鏡</button>
 <p class="small muted">${esc(C.promoPlan('event','x').disclosure)}</p></details>
 <details><summary><strong>🌐 字幕翻譯加配音</strong></summary>
 <p class="small">${esc(C.SUBTITLE_TRANSLATE_NOTE)}</p>
 <label class="field"><span>上載影片（本機播放）</span><input type="file" id="lfVideo" accept="video/*"></label>
 <div id="lfVideoBox"></div>
 <label class="field"><span>貼上字幕文字（一句一行）</span><textarea id="lfSubs"></textarea></label>
 <div class="row"><button class="btn secondary" id="lfSubLocal">本機逐句翻譯（詞彙對照，誠實標示）</button>
 <button class="btn secondary" id="lfSubVoice">🔊 配音朗讀譯文</button></div>
 <div id="lfSubBox" class="small"></div></details>
 <details><summary><strong>🖼 舊相上色修復引導</strong></summary>
 <div class="why">${esc(C.oldPhotoPlan().local)}<br>${esc(C.oldPhotoPlan().handoff)}<br>${esc(C.oldPhotoPlan().consent)}</div>
 <label class="field"><span>上載舊相（本機）</span><input type="file" id="lfOld" accept="image/*"></label>
 <div id="lfOldBox"></div>
 <button class="btn" id="lfOldGo">本機濾鏡預覽＋套用到第一鏡</button></details></div>${adSlot()}`;
 bindAd();
 const applyScenes=(scenes,title,msg)=>{p.scenes=scenes;p.title=title;saveProject();
  studioTab='animate';render();toast(msg);};
 $('#lfGo').onclick=()=>{const plan=C.lifeTemplatePlan($('#lfTpl').value,$('#lfNames').value);
  applyScenes(plan.scenes,plan.zh+'範本',plan.note);};
 $('#lfTravel').onclick=()=>{const plan=C.travelPlan($('#lfDest').value,$('#lfDays').value);
  applyScenes(plan.scenes,plan.destination+'旅遊',plan.plain);};
 $('#lfPromo').onclick=()=>{const plan=C.promoPlan($('#lfPromoKind').value,$('#lfOrg').value,$('#lfDetail').value);
  applyScenes(plan.scenes,plan.org+plan.zh,plan.disclosure);};
 $('#lfVideo').onchange=e=>{const f=e.target.files[0];if(!f)return;
  $('#lfVideoBox').innerHTML='<video controls src="'+URL.createObjectURL(f)+'" style="width:100%;border-radius:12px"></video>';};
 let translated=[];
 $('#lfSubLocal').onclick=()=>{ const lines=$('#lfSubs').value.split('\n').map(x=>x.trim()).filter(Boolean);
  translated=lines.map(l=>C.localizeText(l,'en'));
  $('#lfSubBox').innerHTML='<p>本機詞彙對照翻譯（唔係專業翻譯，重要內容用自己 Key 或本地模型再核）：</p>'+
   lines.map((l,i)=>'<div>'+esc(l)+' → '+esc(translated[i])+'</div>').join(''); };
 $('#lfSubVoice').onclick=()=>{ if(!translated.length){toast('先翻譯');return;}
  readAloud(translated.join('. ')); };
 let oldImg=null;
 $('#lfOld').onchange=e=>{const f=e.target.files[0];if(!f)return;
  oldImg=new Image(); oldImg.src=URL.createObjectURL(f);};
 $('#lfOldGo').onclick=()=>{ if(!oldImg){toast('先上載舊相');return;}
  const cv=document.createElement('canvas'); cv.width=oldImg.width;cv.height=oldImg.height;
  const ctx=cv.getContext('2d'); ctx.filter='contrast(1.15) saturate(1.35) sepia(.25) brightness(1.05)';
  ctx.drawImage(oldImg,0,0);
  if(!p.scenes.length)p.scenes=C.generateScript(p);
  p.scenes[0].frame=cv.toDataURL('image/png'); saveProject();
  $('#lfOldBox').innerHTML='<img src="'+p.scenes[0].frame+'" alt="舊相濾鏡預覽" style="max-width:100%;border-radius:12px">';
  toast(C.oldPhotoPlan().local); };
}


function tabFun(el){ const p=project;
 el.innerHTML=`<div class="card"><h2>🌈 ${t('funTitle')}</h2><p class="muted">${t('funNote')}</p>
 <details open><summary><strong>✂️ 長片剪精華（輕量版）</strong></summary>
 <p class="small">${esc(C.highlightPlan('').division)}</p>
 <label class="field"><span>貼上長片逐字稿／內容</span><textarea id="fuTranscript" placeholder="貼上逐字稿，系統本機揀精華句"></textarea></label>
 <label class="field"><span>精華要幾長（秒）</span><input type="number" id="fuTarget" value="60" min="15" max="300"></label>
 <button class="btn" id="fuHighlight">出精華分鏡</button></details>
 <details><summary><strong>🧒 兒童創作模式</strong></summary>
 <div class="why">${C.KIDS_CREATE_RULES.map(esc).join('<br>')}</div>
 <div class="choice-grid">${C.kidsCreatePlan().starters.map(s=>'<button class="choice" data-kidstart="'+esc(s)+'"><strong>'+esc(s)+'</strong><span class="muted">㩒呢度開始</span></button>').join('')}</div></details>
 <details><summary><strong>🐾 寵物配音</strong></summary>
 <div class="two"><label class="field"><span>寵物</span><select id="fuPet">
 ${C.PET_VOICES.map(v=>'<option value="'+v[0]+'">'+v[1]+'</option>').join('')}</select></label>
 <label class="field"><span>寵物名</span><input type="text" id="fuPetName" placeholder="例如：波波"></label></div>
 <label class="field"><span>想寵物講咩（一行一句）</span><textarea id="fuPetLines" placeholder="大家好，我係波波&#10;今日去公園玩"></textarea></label>
 <div class="row"><button class="btn secondary" id="fuPetSound">▶ 試聽寵物聲</button>
 <button class="btn warm" id="fuPetGo">出寵物動畫分鏡</button></div>
 <p class="small muted">${esc(C.petVoicePlan('cat','','').note)}</p></details></div>${adSlot()}`;
 bindAd();
 $('#fuHighlight').onclick=()=>{ const plan=C.highlightPlan($('#fuTranscript').value,$('#fuTarget').value);
  if(!plan.scenes.length){toast('先貼逐字稿');return;}
  p.scenes=plan.scenes; p.title='精華版'; saveProject();
  studioTab='animate'; render(); toast(plan.division); };
 $$('[data-kidstart]').forEach(b=>b.onclick=()=>{ p.audience='kids'; p.church=false;
  p.idea=b.dataset.kidstart; p.title=b.dataset.kidstart;
  p.scenes=C.generateScript(p); saveProject(); applySettings();
  studioTab='animate'; render(); toast('兒童模式：零廣告，大人陪同慢慢玩'); });
 $('#fuPetSound').onclick=()=>{ const plan=C.petVoicePlan($('#fuPet').value,'','');
  try{ const ac=new (window.AudioContext||window.webkitAudioContext)();
   [0,.18,.36].forEach(off=>{const o=ac.createOscillator(),g=ac.createGain();
    o.type='sine';o.frequency.setValueAtTime(plan.freq,ac.currentTime+off);
    o.frequency.exponentialRampToValueAtTime(plan.freq*1.4,ac.currentTime+off+.12);
    g.gain.setValueAtTime(.2,ac.currentTime+off);
    g.gain.exponentialRampToValueAtTime(.01,ac.currentTime+off+.15);
    o.connect(g);g.connect(ac.destination);o.start(ac.currentTime+off);
    o.stop(ac.currentTime+off+.16);});
  }catch(e){toast('播唔到聲');} };
 $('#fuPetGo').onclick=()=>{ const plan=C.petVoicePlan($('#fuPet').value,$('#fuPetName').value,$('#fuPetLines').value);
  if(!plan.scenes.length){toast('先寫想寵物講咩');return;}
  p.title=plan.name+'寵物片'; p.scenes=plan.scenes; saveProject();
  studioTab='animate'; render(); toast(plan.note); };
}


function speakSegments(segments,rate,pitch,done){ let i=0;
 const next=()=>{ if(i>=segments.length){if(done)done();return;}
  const seg=segments[i++];
  const after=()=>setTimeout(next,(seg.pauseAfter||0)*1000);
  if(!seg.text){after();return;}
  try{ const u=new SpeechSynthesisUtterance(seg.text);
   const vs=speechSynthesis.getVoices();
   const pref=vs.find(v=>/yue|zh[-_]HK/i.test(v.lang))||vs.find(v=>/^zh/i.test(v.lang));
   if(pref)u.voice=pref; u.lang=pref?pref.lang:'zh-HK';
   u.rate=rate||0.95; u.pitch=pitch||1; u.onend=after; u.onerror=after;
   speechSynthesis.speak(u); }catch(e){after();} };
 try{speechSynthesis.cancel();}catch(e){} next(); }
function tabOneClick(el){ const p=project; if(!p.taskHistory)p.taskHistory=[];
 if(!p.subtitleStyle)p.subtitleStyle='bold-yellow';
 if(!p.presetProfile)p.presetProfile='shorts-fast';
 const prof=C.presetProfile(p.presetProfile);
 el.innerHTML=`<div class="card"><h2>⚡ ${t('oneclickTitle')}</h2><p class="muted">${t('oneclickNote')}</p>
 <div class="why">免安裝、開連結即用，唔使下載任何程式；AI 用你自己 Key（只存你裝置），唔用共用 Key。${esc(C.EASY_RISK_NOTE)}</div>
 <details open><summary><strong>⚡ 一鍵成片（打主題就得）</strong></summary>
 <label class="field"><span>主題／關鍵詞（一句話）</span>
 <input type="text" id="ocTopic" value="${esc(p.idea||'')}" placeholder="例如：香港海邊小朋友學游水"></label>
 <div class="two"><label class="field"><span>時長</span><select id="ocDur">
 ${[30,45,60,90,120].map(d=>`<option value="${d}" ${p.duration===d?'selected':''}>${d} 秒</option>`).join('')}</select></label>
 <label class="field"><span>畫面尺寸（按平台）</span><select id="ocRatio">
 ${['9:16','16:9','1:1','4:5'].map(r=>`<option ${p.ratio===r?'selected':''}>${r}</option>`).join('')}</select></label></div>
 <label class="field"><span>參數預設（一鍵套用語速／音色／尺寸／字幕）</span><select id="ocPreset">
 ${C.PRESET_PROFILES.map(x=>`<option value="${x.id}" ${p.presetProfile===x.id?'selected':''}>${x.zh}：${esc(x.plain)}</option>`).join('')}</select></label>
 <button class="btn warm" id="ocRun">⚡ 一鍵成片</button>
 <div id="ocProgress" aria-live="polite"></div>
 <div id="ocResult"></div></details>
 <details><summary><strong>🧬 批量變體（同一主題出多條）</strong></summary>
 <p class="small muted">唔同開場、時長、平台尺寸一次出多條，揀啱嗰條套用；任務歷史會記錄。</p>
 <div class="row"><label>出幾多條 <input type="number" id="ocVarCount" value="3" min="1" max="12" style="width:70px"></label>
 <button class="btn" id="ocVariants">生成變體</button></div>
 <div id="ocVarList"></div>
 <h3>🕘 任務歷史</h3><div id="ocHistory"></div></details>
 <details><summary><strong>💬 字幕樣式庫（撳嚟預覽）</strong></summary>
 <div class="choice-grid">${C.SUBTITLE_STYLES.map(s=>`<button class="choice" data-substyle="${s.id}" aria-pressed="${p.subtitleStyle===s.id}"><strong>${s.zh}</strong><span style="${C.subtitleStyleCss(s.id)};font-size:20px">字幕預覽 Subtitle</span></button>`).join('')}</div>
 <div id="ocSubPreview" style="background:#1b1f4b;border-radius:14px;padding:22px;text-align:center;margin-top:10px"></div></details>
 <details><summary><strong>🎙 配音停頓同完整試聽</strong></summary>
 <p class="small">${esc(C.parseTtsPauses('').guide)}</p>
 <label class="field"><span>試一句（可加停頓標籤）</span>
 <textarea id="ocTtsText" placeholder="大家好[pause:0.8]今日講一個故事">大家好[pause:0.8]今日講一個故事[pause]慢慢聽。</textarea></label>
 <div class="row"><button class="btn small secondary" id="ocInsertPause">插入 [pause]</button>
 <button class="btn" id="ocTtsTry">▶ 試聽呢句</button>
 <button class="btn secondary" id="ocTtsFull">▶ 完整試聽全片旁白</button>
 <button class="btn small danger" id="ocTtsStop">停止</button></div>
 <div id="ocTtsInfo" class="small" aria-live="polite"></div></details>
 <details><summary><strong>🎬 素材自動匹配</strong></summary>
 <p class="small muted">逐段抽關鍵詞，配自己素材庫（素材庫頁加入）；冇素材就俾關鍵詞去免費授權來源下載。片段時長、速度、轉場、裁切填滿／留邊逐段定好。</p>
 <div class="two"><label class="field"><span>匹配方式</span><select id="ocMatchMode">
 <option value="random">隨機配（每次唔同）</option><option value="sequential">順序配</option></select></label>
 <label class="field"><span>畫面填法</span><select id="ocFit">
 <option value="fill">裁切填滿畫面</option><option value="letterbox">留邊唔裁切</option></select></label>
 <label class="field"><span>轉場</span><select id="ocTrans">
 ${['淡入淡出','滑入','推近','硬切'].map(x=>`<option>${x}</option>`).join('')}</select></label></div>
 <button class="btn" id="ocMatch">自動匹配素材</button>
 <div id="ocMatchList"></div></details>
 <details><summary><strong>🛍 文案黃金鏈路（產品廣告範本）</strong></summary>
 <p class="small muted">吸引注意 → 建立信任 → 引導行動。信任段唔作假見證、唔保證效果。</p>
 <div class="two"><label class="field"><span>產品名</span><input type="text" id="ocProduct" placeholder="例如：保溫水杯"></label>
 <label class="field"><span>俾邊個睇</span><input type="text" id="ocAudience" placeholder="例如：成日飲凍水嘅你"></label></div>
 <button class="btn" id="ocGolden">套用黃金鏈路劇本</button></details>
 <details><summary><strong>⚙️ 設定匯入匯出＋API／CLI 交接包</strong></summary>
 <p class="small muted">設定同交接包都唔含 Key。交接包俾你自己 Agent／桌面工具接力生成同剪輯。</p>
 <div class="row"><button class="btn small" id="ocSetExport">⬇ 匯出設定（剔除 Key）</button>
 <label class="btn small secondary" style="cursor:pointer">匯入設定<input type="file" id="ocSetImport" accept="application/json" class="sr"></label>
 <button class="btn small" id="ocHandoff">⬇ API 交接包 JSON</button>
 <button class="btn small secondary" id="ocCli">⬇ CLI 交接說明</button></div>
 <div id="ocSetInfo" class="small" aria-live="polite"></div></details>
 </div>${adSlot()}`;
 bindAd();
 const renderHistory=()=>{ $('#ocHistory').innerHTML=p.taskHistory.length?
  p.taskHistory.map(h=>`<div class="why">${esc(h.status)} · <strong>${esc(h.title)}</strong>
   <span class="muted small">${esc(h.detail||'')} · ${esc(String(h.at||'').slice(0,16).replace('T',' '))}</span>
   <button class="btn small danger" data-histdel="${h.id}">刪除</button></div>`).join('')
  :'<p class="muted small">未有任務紀錄，一鍵成片之後會喺度。</p>';
  $$('[data-histdel]').forEach(b=>b.onclick=()=>{p.taskHistory=C.taskHistoryReducer(p.taskHistory,{type:'remove',id:b.dataset.histdel});saveProject();renderHistory();}); };
 renderHistory();
 const renderSubPreview=()=>{ const sample=(p.scenes[0]&&(p.scenes[0].subtitle||p.scenes[0].dialogue))||'字幕預覽：跟住逐字高亮';
  $('#ocSubPreview').innerHTML='<span style="'+C.subtitleStyleCss(p.subtitleStyle)+'">'+
   C.wordHighlight(sample,.6).map(w=>w.lit?'<span style="color:'+C.subtitleStyleById(p.subtitleStyle).highlight+'">'+esc(w.ch)+'</span>':esc(w.ch)).join('')+'</span>'+
   '<div class="small" style="color:#fff;margin-top:8px">逐字高亮預覽（讀到邊亮到邊）</div>'; };
 renderSubPreview();
 $$('[data-substyle]').forEach(b=>b.onclick=()=>{p.subtitleStyle=b.dataset.substyle;saveProject();
  $$('[data-substyle]').forEach(x=>x.setAttribute('aria-pressed',x===b));renderSubPreview();
  toast('字幕樣式已套用：'+C.subtitleStyleById(p.subtitleStyle).zh);});
 $('#ocPreset').onchange=()=>{ const pr=C.presetProfile($('#ocPreset').value);
  p.presetProfile=pr.id; p.ratio=pr.ratio; p.subtitleStyle=pr.subtitleStyle;
  $('#ocRatio').value=pr.ratio; saveProject(); renderSubPreview();
  toast('預設已套用：'+pr.zh+'（語速 ×'+pr.rate+'、'+pr.ratio+'）'); };
 $('#ocRun').onclick=()=>{ const topic=$('#ocTopic').value.trim()||p.idea||'一個小角色嘅一日';
  const plan=C.oneClickPlan(topic,{duration:Number($('#ocDur').value),ratio:$('#ocRatio').value,
   style:p.style,subtitleStyle:p.subtitleStyle,characters:p.characters});
  const box=$('#ocProgress'); let i=0;
  box.innerHTML=plan.steps.map((s,j)=>'<div class="why" id="ocStep'+j+'">⬜ <strong>'+s.zh+'</strong> <span class="muted small">'+esc(s.plain)+'</span></div>').join('');
  const tick=()=>{ if(i>0){const prev=$('#ocStep'+(i-1)); if(prev)prev.innerHTML=prev.innerHTML.replace('⬜','✅');}
   if(i>=plan.steps.length){
    p.idea=plan.topic; p.title=plan.topic.slice(0,24); p.duration=plan.duration; p.ratio=plan.ratio;
    p.scenes=C.matchMaterials(plan.scenes,p.materials||[],{mode:'random',fit:'fill',transition:'淡入淡出',seed:Date.now()%100000});
    p.taskHistory=C.taskHistoryReducer(p.taskHistory,{type:'add',title:'一鍵成片：'+plan.topic,kind:'oneclick',detail:plan.duration+'秒 · '+plan.ratio+' · '+p.scenes.length+'段'});
    saveProject(); renderHistory(); renderSubPreview();
    $('#ocResult').innerHTML='<div class="why">✅ 樣片準備好：'+p.scenes.length+' 段，每段關鍵詞同素材配好，劇本可以去「劇本」頁逐句改。</div>'+
     p.scenes.map(sc=>'<div class="shot"><div class="shot-head"><strong>第'+sc.index+'段 · '+esc(sc.beat)+'</strong><span class="badge">'+sc.seconds+'秒</span></div>'+
      '<p class="small">'+esc(sc.dialogue||sc.subtitle||'')+'</p><p class="small muted">素材關鍵詞：'+esc((sc.keywords||[]).join(' / '))+'<br>'+esc(sc.clip?sc.clip.plain:'')+'</p></div>').join('')+
     '<div class="row"><button class="btn warm" id="ocGoAnimate">▶ 去睇樣片</button>'+
     '<button class="btn secondary" id="ocGoScript">✏️ 改劇本</button></div>';
    $('#ocGoAnimate').onclick=()=>{studioTab='animate';render();};
    $('#ocGoScript').onclick=()=>{studioTab='script';render();};
    toast('一鍵成片完成，樣片準備好'); return; }
   const cur=$('#ocStep'+i); if(cur)cur.innerHTML=cur.innerHTML.replace('⬜','⏳');
   i++; setTimeout(tick,settings.reduceMotion?60:420); };
  tick(); };
 $('#ocVariants').onclick=()=>{ const topic=$('#ocTopic').value.trim()||p.idea||'主題';
  const vars=C.batchVariants(topic,Number($('#ocVarCount').value),{duration:Number($('#ocDur').value),style:p.style});
  p.taskHistory=C.taskHistoryReducer(p.taskHistory,{type:'add',title:'批量變體：'+topic,kind:'variants',detail:vars.length+'條變體'});
  saveProject(); renderHistory();
  $('#ocVarList').innerHTML=vars.map((v,i)=>'<div class="shot"><div class="shot-head"><strong>'+esc(v.title)+'</strong>'+
   '<span class="badge">'+esc(v.platform)+' · '+v.ratio+' · '+v.duration+'秒</span></div>'+
   '<p class="small muted">開場：'+esc(v.hook)+' · '+v.plan.scenes.length+'段</p>'+
   '<button class="btn small" data-variant="'+i+'">套用呢條</button></div>').join('');
  $$('[data-variant]').forEach(b=>b.onclick=()=>{ const v=vars[Number(b.dataset.variant)];
   p.idea=v.plan.topic; p.duration=v.duration; p.ratio=v.ratio;
   p.scenes=C.matchMaterials(v.plan.scenes,p.materials||[],{mode:'random',seed:Date.now()%100000});
   if(p.scenes[0])p.scenes[0].dialogue=v.hook.replace(/^[^：]+：/,'')+' '+(p.scenes[0].dialogue||'');
   saveProject(); studioTab='animate'; render(); toast('已套用變體，去睇樣片'); }); };
 $('#ocInsertPause').onclick=()=>{ const ta=$('#ocTtsText');
  ta.value=ta.value+'[pause:0.8]'; ta.focus(); };
 $('#ocTtsTry').onclick=()=>{ const parsed=C.parseTtsPauses($('#ocTtsText').value);
  $('#ocTtsInfo').textContent='停頓共 '+parsed.totalPause+' 秒，朗讀中…';
  speakSegments(parsed.segments,prof.rate,prof.pitch,()=>{$('#ocTtsInfo').textContent='試聽完成，唔啱就改字或停頓再試。';}); };
 $('#ocTtsFull').onclick=()=>{ const plan=C.ttsPreviewPlan(p.scenes);
  $('#ocTtsInfo').textContent='完整試聽 '+plan.lines.length+' 句，約 '+plan.totalSeconds+' 秒…';
  const segs=plan.lines.flatMap(l=>l.segments.length?l.segments:[{text:l.text,pauseAfter:.4}]);
  speakSegments(segs,prof.rate,prof.pitch,()=>{$('#ocTtsInfo').textContent='完整試聽完成。';}); };
 $('#ocTtsStop').onclick=()=>{try{speechSynthesis.cancel();}catch(e){} $('#ocTtsInfo').textContent='已停止。';};
 $('#ocMatch').onclick=()=>{ if(!p.scenes.length)p.scenes=C.oneClickPlan(p.idea,{duration:p.duration,ratio:p.ratio}).scenes;
  p.scenes=C.matchMaterials(p.scenes,p.materials||[],{mode:$('#ocMatchMode').value,
   fit:$('#ocFit').value,transition:$('#ocTrans').value,seed:Date.now()%100000});
  saveProject();
  $('#ocMatchList').innerHTML=p.scenes.map(sc=>'<div class="why"><strong>第'+sc.index+'段</strong> 關鍵詞：'+
   esc((sc.keywords||[]).join(' / '))+'<br><span class="small">'+esc(sc.clip.plain)+
   ' · 片段 '+sc.clip.seconds+'秒（來源 '+sc.clip.sourceSeconds+'秒，速度 ×'+sc.clip.speed+'，'+sc.clip.fitZh+'，轉場 '+esc(sc.clip.transition)+'）</span></div>').join('');
  toast('素材匹配完成'); };
 $('#ocGolden').onclick=()=>{ const plan=C.goldenCopyChain($('#ocProduct').value.trim(),$('#ocAudience').value.trim());
  p.scenes=plan.scenes; p.duration=16; p.idea='產品廣告：'+plan.product;
  p.taskHistory=C.taskHistoryReducer(p.taskHistory,{type:'add',title:'黃金鏈路廣告：'+plan.product,kind:'golden'});
  saveProject(); studioTab='script'; render(); toast(plan.plain); };
 $('#ocSetExport').onclick=()=>downloadText('anistage-settings.json',
  JSON.stringify(C.settingsExport(settings,p),null,2),'application/json');
 $('#ocSetImport').onchange=()=>{ const f=$('#ocSetImport').files[0]; if(!f)return;
  f.text().then(txt=>{ try{ const r=C.settingsImport(JSON.parse(txt));
   if(!r.ok){$('#ocSetInfo').textContent=r.error;return;}
   Object.assign(settings,r.settings); store.set('settings',settings);
   if(r.project){if(r.project.style)p.style=r.project.style;
    if(r.project.ratio)p.ratio=r.project.ratio;
    if(r.project.subtitleStyle)p.subtitleStyle=r.project.subtitleStyle;}
   saveProject(); render(); toast('設定已匯入（冇 Key，要用 AI 請喺 Key 中心重新輸入）');
  }catch(e){$('#ocSetInfo').textContent='檔案格式唔啱。';} }); };
 $('#ocHandoff').onclick=()=>downloadText('anistage-handoff.json',
  JSON.stringify(C.handoffPack(p,settings),null,2),'application/json');
 $('#ocCli').onclick=()=>downloadText('anistage-cli-handoff.txt',C.cliHandoffText(p));
}


function tabMaterials(el){ const p=project; if(!p.materials)p.materials=[];
 const group=(title,kind)=>'<details><summary><strong>'+title+'</strong></summary>'+
  C.MATERIAL_SOURCES[kind].map(s=>'<div class="why"><a href="'+s.url+'" target="_blank" rel="noopener">'+
   esc(s.name)+'</a><br><span class="small">授權：'+esc(s.license)+' · 商用：'+esc(s.commercial)+'</span></div>').join('')+'</details>';
 el.innerHTML=`<div class="card"><h2>🗂 ${t('materialsTitle')}</h2><p class="muted">${t('materialsNote')}</p>
 <div class="why">${esc(C.MATERIAL_NOTE)}</div>
 ${group('🔊 音效庫','sfx')}${group('🎵 音樂庫','music')}${group('🎬 影片庫','video')}
 ${group('🖼 圖片庫','image')}${group('✨ 轉場／疊加素材','overlay')}
 <details open><summary><strong>📁 自己素材庫（本機管理）</strong></summary>
 <div class="two"><label class="field"><span>素材名</span><input type="text" id="mtName" placeholder="例如：海邊日落片"></label>
 <label class="field"><span>類型</span><select id="mtKind"><option value="video">影片</option><option value="image">圖片</option><option value="music">音樂</option><option value="sfx">音效</option><option value="overlay">疊加</option></select></label>
 <label class="field"><span>來源</span><input type="text" id="mtSource" placeholder="例如：Pexels 下載"></label>
 <label class="field"><span>授權</span><input type="text" id="mtLicense" placeholder="例如：Pexels 授權可商用"></label></div>
 <label class="field"><span>標籤（逗號分隔）</span><input type="text" id="mtTags" placeholder="海邊,日落,開場"></label>
 <div class="row"><button class="btn" id="mtAdd">加入素材庫</button>
 <label style="flex:1">搜尋 <input type="text" id="mtSearch" placeholder="打標籤或名"></label></div>
 <div id="mtList"></div>
 <button class="btn secondary" id="mtLedger">⬇ 授權清單</button></details></div>${adSlot()}`;
 bindAd();
 const renderList=()=>{ const list=C.materialSearch(p.materials,$('#mtSearch').value);
  $('#mtList').innerHTML=list.length?list.map(m=>'<div class="shot"><div class="shot-head"><strong>'+
   (m.favorite?'⭐ ':'')+esc(m.name)+'</strong><span class="badge">'+esc(m.kind)+'</span></div>'+
   '<p class="small muted">來源：'+esc(m.source)+' · 授權：'+esc(m.license)+
   ((m.tags||[]).length?' · 標籤：'+esc(m.tags.join('、')):'')+'</p>'+
   '<div class="row"><button class="btn small" data-mtuse="'+m.id+'">加入第一鏡</button>'+
   '<button class="btn small secondary" data-mtfav="'+m.id+'">'+(m.favorite?'取消收藏':'收藏')+'</button>'+
   '<button class="btn small danger" data-mtdel="'+m.id+'">刪除</button></div></div>').join('')
   :'<p class="muted small">未有素材，或者搜尋冇結果。</p>';
  $$('[data-mtuse]').forEach(b=>b.onclick=()=>{ const m=p.materials.find(x=>x.id===b.dataset.mtuse);
   if(!p.scenes.length)p.scenes=C.generateScript(p);
   p.scenes[0].action+='（素材：'+m.name+'，來源 '+m.source+'）';
   saveProject(); toast('已加入第一鏡，授權已記錄'); });
  $$('[data-mtfav]').forEach(b=>b.onclick=()=>{ const m=p.materials.find(x=>x.id===b.dataset.mtfav);
   m.favorite=!m.favorite; saveProject(); renderList(); });
  $$('[data-mtdel]').forEach(b=>b.onclick=()=>{ p.materials=p.materials.filter(x=>x.id!==b.dataset.mtdel);
   saveProject(); renderList(); }); };
 renderList();
 $('#mtSearch').oninput=renderList;
 $('#mtAdd').onclick=()=>{ if(!$('#mtName').value.trim()){toast('先填素材名');return;}
  p.materials.push(C.materialRecord($('#mtName').value,$('#mtKind').value,
   $('#mtSource').value,$('#mtLicense').value,$('#mtTags').value));
  saveProject(); renderList(); toast('素材已加入，來源授權已記錄'); };
 $('#mtLedger').onclick=()=>downloadText((p.title||'anistage')+'-license-ledger.txt',
  '素材授權清單\n'+C.licenseLedger(p).map(x=>x.line).join('\n'));
}


function tabTimeline2(el){ const p=project; const mt=C.multitrackPlan(p.scenes);
 el.innerHTML=`<div class="card"><h2>🎞 ${t('timeline2Title')}</h2><p class="muted">${t('timeline2Note')}</p>
 <details open><summary><strong>✨ 特效／轉場卡（即時預覽先揀）</strong></summary>
 <div class="choice-grid">${C.EFFECT_CARDS.map(e=>'<button class="choice" data-effect="'+e.id+'"><strong>'+e.zh+'</strong><span class="muted">'+esc(e.preview)+' · 㩒嚟預覽＋套用第一鏡</span><span class="badge">'+(e.kind==='transition'?'轉場':'特效')+'</span></button>').join('')}</div>
 <canvas class="stage" id="tlPreview" width="640" height="360" aria-label="特效預覽"></canvas></details>
 <details><summary><strong>📈 關鍵幀曲線編輯（位置／縮放／透明度／音量）</strong></summary>
 <p class="small">揀軌道，填開始同完結值，系統用平滑曲線計中間值。</p>
 <div class="two"><label class="field"><span>軌道</span><select id="tlTrack">
 ${C.KEYFRAME_TRACKS.map(x=>'<option>'+x+'</option>').join('')}</select></label>
 <label class="field"><span>開始值 → 完結值</span><span class="row">
 <input type="number" id="tlFrom" value="0" style="width:80px"> →
 <input type="number" id="tlTo" value="100" style="width:80px"></span></label></div>
 <button class="btn" id="tlCurveGo">套用到第一鏡</button>
 <div id="tlCurveBox" class="small"></div></details>
 <details><summary><strong>🎚 多軌時間軸</strong></summary>
 ${mt.tracks.map(tr=>'<div><strong>'+tr.zh+'</strong><div class="timeline">'+
  tr.items.map(it=>'<div>'+it.start+'–'+it.end+' 秒 · '+esc(it.label)+'</div>').join('')+'</div></div>').join('')}
 <p class="small muted">${esc(mt.plain)}</p></details>
 <details><summary><strong>🤖 本地 AI 模型（下載一次，離線用）</strong></summary>
 ${C.LOCAL_AI_MODELS.map(m=>'<div class="why"><strong>'+esc(m.zh)+'</strong><br>'+esc(m.use)+' · 大小：'+esc(m.size)+'<br><span class="small">引導：去官方來源下載模型 → 放喺本地工具 → 逐幀工坊用交接包接力。唔捆綁模型檔入網站。</span></div>').join('')}</details>
 <details><summary><strong>🔌 MCP／Agent 可編輯項目匯出</strong></summary>
 <p class="small">匯出俾 AI Agent 接力剪輯嘅項目格式，唔含 Key；改完匯入返嚟。</p>
 <button class="btn" id="tlMcp">⬇ 匯出 Agent 項目 JSON</button></details>
 <details><summary><strong>🏆 輸出分級（無水印）</strong></summary>
 <table class="plan"><tr><th>級別</th><th>解像度</th><th>水印</th><th>費用</th></tr>
 ${C.outputTiers().map(x=>'<tr><td>'+x.zh+'</td><td>'+x.res+'</td><td>'+x.watermark+'</td><td>'+esc(x.cost)+'</td></tr>').join('')}</table></details></div>${adSlot()}`;
 bindAd();
 const cv=$('#tlPreview'),ctx=cv.getContext('2d');
 const drawFx=(id,prog)=>{ ctx.clearRect(0,0,640,360);
  ctx.save(); ctx.fillStyle='#1b1f4b';ctx.fillRect(0,0,640,360);
  if(id==='fade')ctx.globalAlpha=prog;
  if(id==='slide')ctx.translate((1-prog)*640,0);
  if(id==='zoom'){ctx.translate(320,180);ctx.scale(1+prog*.3,1+prog*.3);ctx.translate(-320,-180);}
  if(id==='shake')ctx.translate(Math.sin(prog*40)*4,0);
  if(id==='glow')ctx.filter='brightness(1.3) blur(1px)';
  if(id==='bw')ctx.filter='grayscale(100%)';
  ctx.fillStyle='#ffb020';ctx.beginPath();ctx.arc(320,160,70,0,7);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='28px sans-serif';ctx.textAlign='center';
  ctx.fillText('預覽',320,300); ctx.restore(); };
 drawFx('fade',1);
 $$('[data-effect]').forEach(b=>b.onclick=()=>{ const id=b.dataset.effect;
  const t0=performance.now();
  const tick=now=>{const prog=Math.min(1,(now-t0)/900);drawFx(id,prog);
   if(prog<1)requestAnimationFrame(tick);};
  requestAnimationFrame(tick);
  if(!p.scenes.length)p.scenes=C.generateScript(p);
  p.scenes[0].effect=id; saveProject(); toast('特效已套用到第一鏡'); });
 $('#tlCurveGo').onclick=()=>{ const from=Number($('#tlFrom').value),to=Number($('#tlTo').value);
  const pts=[{t:0,v:from},{t:1,v:to}];
  const mid=C.keyframeCurve(pts,.5);
  if(!p.scenes.length)p.scenes=C.generateScript(p);
  p.scenes[0].keyframes=p.scenes[0].keyframes||{};
  p.scenes[0].keyframes[$('#tlTrack').value]=pts; saveProject();
  $('#tlCurveBox').textContent='曲線中點值：'+mid+'（平滑過渡，唔係生硬跳變）已存入第一鏡。'; };
 $('#tlMcp').onclick=()=>downloadText((p.title||'anistage')+'-agent-project.json',
  JSON.stringify(C.mcpProjectExport(p),null,2),'application/json');
}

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
 ${p.kind==='series'?`<div class="card" style="box-shadow:none"><h3>📚 ${t('seriesExport')}</h3>
 <div class="row"><button class="btn small" id="exSeScripts">全系列劇本包</button>
 <button class="btn small secondary" id="exSeCsv">分集表 CSV</button>
 <button class="btn small secondary" id="exSeJson">系列 JSON（剔 Key）</button>
 <button class="btn small secondary" id="exSePrompts">逐集提示詞包</button></div></div>`:''}
 <div class="card" style="box-shadow:none"><h3>🧩 逐鏡參考包（Vidu／Kling／即夢多參考）</h3>
 <p class="small muted">角色多角度／表情表、服裝、場景、道具參考圖清單＋逐鏡對應＋每模型參數建議。</p>
 <button class="btn small" id="exRefPack">⬇ 下載逐鏡參考包</button></div>
 <div class="card" style="box-shadow:none"><h3>💰 成本估算器（你自己帳戶）</h3>
 <div class="three">
 <label class="field"><span>模型／路線</span><select id="costModel">
 ${C.COST_MODELS.map(m=>`<option value="${m.id}">${esc(m.name)}${m.kind==='free'?'（免費）':''}</option>`).join('')}</select></label>
 <label class="field"><span>自填每秒單價下限 HK$</span><input type="number" id="costLow" min="0" step="0.1" placeholder="查官網填"></label>
 <label class="field"><span>自填每秒單價上限 HK$</span><input type="number" id="costHigh" min="0" step="0.1" placeholder="查官網填"></label></div>
 <div class="estimate" id="costResult"></div></div>
 <div class="card" style="box-shadow:none"><h3>📣 發布包（逐平台，唔自動上載）</h3>
 <p class="small muted">YouTube／小紅書／TikTok／Reels／Bilibili：標題、描述、標籤、封面尺寸、字幕檔對應（按語言版同集數）。</p>
 <button class="btn small" id="exPublishPack">⬇ 下載發布包</button></div>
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
 const refB=$('#exRefPack'); if(refB)refB.onclick=()=>
   downloadText((p.title||'anistage')+'-reference-pack.txt',C.buildReferencePack(p,allAssets()));
 const pubB=$('#exPublishPack'); if(pubB)pubB.onclick=()=>
   downloadText((p.title||'anistage')+'-publish-pack.txt',C.buildPublishPack(p));
 const costCalc=()=>{const r=C.estimateCostRange(p.scenes,{model:$('#costModel').value,
   unitLow:Number($('#costLow').value)||0,unitHigh:Number($('#costHigh').value)||0,
   resolution:p.resolution});
   $('#costResult').innerHTML='💰 <strong>'+esc(r.model)+'</strong> · '+r.shots+' 鏡 · '+r.totalSec+' 秒 · '+
   (r.kind==='free'?'費用 <strong>0</strong>':r.known?'估算 <strong>'+r.currency+r.low+' – '+r.currency+r.high+'</strong>':'<strong>未填單價，唔估假價</strong>')+
   '<br><span class="small">'+esc(r.note)+'</span>';};
 ['costModel','costLow','costHigh'].forEach(id=>{const el=document.getElementById(id);
   if(el)el.oninput=costCalc;}); if($('#costModel'))costCalc();
 const exSe=(id,fn)=>{const b=$(id);if(b)b.onclick=fn;};
 exSe('#exSeScripts',()=>downloadText((p.title||'series')+'-series-scripts.md',C.buildSeriesScriptPack(p),'text/markdown;charset=utf-8'));
 exSe('#exSeCsv',()=>downloadText((p.title||'series')+'-episodes.csv',C.buildSeriesCsv(p.series),'text/csv;charset=utf-8'));
 exSe('#exSeJson',()=>downloadText((p.title||'series')+'-series.json',C.exportSeriesJson(p),'application/json'));
 exSe('#exSePrompts',()=>downloadText((p.title||'series')+'-series-prompts.txt',C.buildSeriesPromptPack(p,allAssets())));
 $('#exReview').onclick=()=>downloadText((p.title||'anistage')+'-review.json',JSON.stringify({
   title:p.title,exportedAt:new Date().toISOString(),
   shots:p.scenes.map(s=>({shot:s.index,review:s.review||'pending',comment:s.reviewComment||'',
     reviewedAt:s.reviewAt||null,versions:(s.versions||[]).length}))},null,2),'application/json');
}
function tabFlow(el){ const p=project;
 const nodes=[...(p.kind==='series'?[['series','📚 系列總覽',p.series.episodes.length+' 集'],['bible','📖 系列聖經','伏筆 '+(p.series.bible.foreshadows||[]).length]]:[]),
  ['script','📝 劇本',p.scenes.length+' 場'],['rewrite','✍️ 改寫中心','逐段對照'],['languages','🌍 多語輸出','一片多語'],['character','👤 角色設計','規格先確認'],['consistency','🛡 一致性守門','預防偵測重拍'],['comfy','🧩 ComfyUI','連自己部機'],['assets','🧩 資產庫',allAssets().length+' 個資產'],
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

 el.innerHTML=`<div class="card"><h2>${t('keysTitle')}</h2>${specialGuideHtml('free-key')}${specialGuideHtml('local-agent')}<p class="muted">${t('keysNote')}</p>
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
 ${settings.mode!=='pro'?`<div class="why"><strong>😊 一般模式推薦組合（唔使一次過搞晒）</strong><br>
 ${C.recommendedKeyCombo().map(r=>'・'+esc(r.zh)).join('<br>')}
 <br><span class="small muted">下面按用途分組收起，撳開先填；進階模式見全部 20 槽。</span></div>`:''}
 ${C.KEY_GROUPS.map(g=>{const idx=keys.map((k,i)=>i).filter(i=>!keys[i]||keys[i].role===g.id||(i<5&&g.id==='writer'&&!keys[i]));
   const groupIdx=g.id==='writer'?keys.map((k,i)=>i).filter(i=>!keys[i]||keys[i].role==='writer'):
    keys.map((k,i)=>i).filter(i=>keys[i]&&keys[i].role===g.id);
   if(!groupIdx.length)return '';
   return '<details '+(settings.mode==='pro'?'open':'')+'><summary><strong>'+g.zh+'（'+groupIdx.length+' 槽）</strong> '+
    '<span class="small muted">'+esc(C.keyFallbackPlan(keys,g.id).plain)+'</span></summary>'+
    groupIdx.map(i=>keySlotHtml(keys[i],i)).join('')+'</details>';}).join('')}
 <div class="row"><button class="btn secondary" id="addSlot" ${keys.length>=20?'disabled':''}>＋ 加 Agent 槽位（${keys.length}/20，預設 5 逐步加）</button></div>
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
 bindSpecialGuides();
 keys.forEach((k,i)=>bindKeySlot(i));
 const addB=$('#addSlot'); if(addB)addB.onclick=()=>{store.set('keySlots',C.keySlotCount(loadKeys().length+1));renderKeys();};
 const bs=$('#budgetSave'); if(bs)bs.onclick=()=>{ensureProject();
   project.budget={amount:Number($('#budgetAmt').value)||0,currency:$('#budgetCur').value};
   saveProject();toast('預算上限已儲存（估算守門）');renderKeys();};
 const uc=$('#usageClear'); if(uc)uc.onclick=()=>{store.set('usageLog',[]);renderKeys();};
}
function keySlotHtml(k,i){ const roles=[['writer',t('roleWriter')],['image',t('roleImage')],['video',t('roleVideo')],['voice',t('roleVoice')],['music','音樂音效'],['materials','素材庫'],['reviewer',t('roleReviewer')],['local','本地 Agent']];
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
 if(q.get('sample')==='series'){project=sampleSeriesProject();saveProject();studioTab='series';}
 if(q.get('tab'))studioTab=q.get('tab');
 if(q.get('view'))view=q.get('view');
 ['home','wizard','studio','keys','help'].forEach(x=>{$('#view-'+x).hidden=x!==view;});
 render(); checkUpdate();
});
})();