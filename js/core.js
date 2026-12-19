/* AniStage Studio core — pure logic, testable in Node and browser. No network, no keys. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.AniCore = factory(); })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const VERSION = '1.1.0';
const STYLES = [
 {id:'anime-film',zh:'日系動漫電影',en:'Anime Film',palette:['#2b4c7e','#f2a65a','#f7e8d0','#7fb3d5'],prompt:'Japanese anime film style, clean line art, cel shading with soft gradients, cinematic lighting, adult proportions',neg:'chibi, deformed hands, extra fingers, watermark, text'},
 {id:'picture-book',zh:'兒童繪本',en:'Children Picture Book',palette:['#7bc47f','#ffd93d','#fff6e5','#6ec6ca'],prompt:'warm children picture book illustration, rounded shapes, soft gouache, gentle colours',neg:'scary, dark horror, photorealistic, watermark'},
 {id:'hk-comic',zh:'港式漫畫',en:'Hong Kong Comic',palette:['#c0392b','#f39c12','#fdf2e0','#2c3e50'],prompt:'Hong Kong comic style, bold ink outlines, dynamic poses, halftone shading, local street details',neg:'blurry, extra limbs, watermark, gibberish text'},
 {id:'watercolour',zh:'水彩',en:'Watercolour',palette:['#a8dadc','#f4a261','#fefae0','#457b9d'],prompt:'delicate watercolour animation, visible paper texture, flowing pigment edges',neg:'harsh outlines, photorealistic, watermark'},
 {id:'clay',zh:'黏土定格',en:'Clay Stop-Motion',palette:['#e07a5f','#f2cc8f','#f4f1de','#3d405b'],prompt:'clay stop-motion animation, handmade miniature sets, soft studio light, visible fingerprints in clay',neg:'smooth CGI, photorealistic skin, watermark'},
 {id:'pixel',zh:'像素',en:'Pixel Art',palette:['#22223b','#9a8c98','#f2e9e4','#4a4e69'],prompt:'detailed pixel art animation, 16-bit game aesthetic, limited palette, crisp pixels',neg:'blurry, anti-aliased smooth, photorealistic'},
 {id:'toon3d',zh:'3D 卡通',en:'3D Cartoon',palette:['#4361ee','#4cc9f0','#fef9ef','#f72585'],prompt:'stylised 3D cartoon animation, soft rounded forms, subsurface scattering, family film look',neg:'uncanny realistic, horror, watermark'},
 {id:'flat-mg',zh:'扁平 MG 動畫',en:'Flat Motion Graphics',palette:['#06d6a0','#118ab2','#fff8e7','#073b4c'],prompt:'flat vector motion graphics, clean geometric shapes, bold colour blocks, infographic clarity',neg:'photorealistic, gradients overload, watermark'},
 {id:'cinematic',zh:'寫實電影',en:'Cinematic Realistic',palette:['#1d3557','#e63946','#f1faee','#a8dadc'],prompt:'cinematic realistic animation, film grain, dramatic chiaroscuro lighting, anamorphic framing',neg:'cartoon, deformed faces, watermark'},
 {id:'church-youth',cat:'教會青年',zh:'基督教青年動畫',en:'Christian Youth Animation',palette:['#264653','#e9c46a','#fefae0','#2a9d8f'],prompt:'hopeful youth-oriented biblical animation, anime film style, warm golden light, reverent and accurate scene details',neg:'chibi, mocking tone, inaccurate costume, watermark, text'}
];
const FORMATS = {'9:16':{w:720,h:1280,label:'直版 9:16'},'16:9':{w:1280,h:720,label:'橫版 16:9'},'1:1':{w:960,h:960,label:'方形 1:1'},'4:5':{w:960,h:1200,label:'直版 4:5'}};
function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
function estimate(durationSec){
  const d=clamp(Number(durationSec)||30,5,1800);
  const avgShot = d<=30?4 : d<=60?5 : d<=120?6 : 8;
  const shots = Math.max(2, Math.round(d/avgShot));
  const clips = shots; // one generated clip per shot on external platforms
  const effort = d<=30?'輕量':d<=60?'中等':d<=120?'較大':'大型（建議分集）';
  return {duration:d, shots, clips, avgShot, effort, keyframes:shots, estExternalClips:clips,
    note:'外部平台多數逐鏡生成約 5–10 秒片段；先用免費本機樣片確認，先至用額度出高清。'};
}
function splitShots(durationSec, shotCount){
  const d=clamp(Number(durationSec)||30,5,1800);
  const n=clamp(Math.round(shotCount||estimate(d).shots),1,120);
  const base=Math.floor(d/n*10)/10; const shots=[];
  let acc=0;
  for(let i=0;i<n;i++){ const sec = i===n-1 ? Math.round((d-acc)*10)/10 : base; acc+=sec;
    shots.push({id:'s'+(i+1), index:i+1, seconds:sec, start:Math.round((acc-sec)*10)/10}); }
  return shots;
}
const BEATS=[
 {key:'hook',zh:'開場鈎子',cam:'推近',size:'全景',move:'slow push in'},
 {key:'setup',zh:'建立情境',cam:'橫移',size:'中景',move:'gentle pan'},
 {key:'meet',zh:'角色出場',cam:'固定',size:'中近景',move:'static with subtle parallax'},
 {key:'problem',zh:'遇上難題',cam:'推近',size:'近景',move:'slow zoom in'},
 {key:'try',zh:'嘗試解決',cam:'跟拍',size:'中景',move:'tracking shot'},
 {key:'turn',zh:'轉折',cam:'環繞',size:'中景',move:'slow orbit'},
 {key:'climax',zh:'高潮',cam:'快速推近',size:'近景',move:'quick push in'},
 {key:'warm',zh:'溫暖收束',cam:'拉遠',size:'全景',move:'slow pull back'},
 {key:'end',zh:'結尾定格',cam:'固定',size:'全景',move:'static hold'}];
function beatFor(i,n){ if(n===1)return BEATS[0]; if(i===0)return BEATS[0]; if(i===n-1)return BEATS[8];
  const r=i/(n-1); if(r<0.2)return BEATS[1]; if(r<0.35)return BEATS[2]; if(r<0.5)return BEATS[3];
  if(r<0.65)return BEATS[4]; if(r<0.8)return BEATS[5]; if(r<0.92)return BEATS[6]; return BEATS[7]; }
function cleanIdea(s){ return String(s||'').trim().replace(/\s+/g,' ').slice(0,600); }
function generateScript(p){
  const idea=cleanIdea(p.idea)||'一個小角色踏上旅程，學識勇敢同分享';
  const est=estimate(p.duration); const shots=splitShots(p.duration, p.shotCount||est.shots);
  const hero=(p.characters&&p.characters[0]&&p.characters[0].name)||'主角';
  const lang=p.voiceLang||'yue';
  const lines={
   yue:['故事由呢度開始。','佢望住前方，深呼吸。','「我可以試下嘅。」','難題嚟喇，但佢冇退縮。','一步一步，慢慢嚟。','原來答案一直喺身邊。','今次，佢做到喇！','多謝陪我行到呢度。','完。'],
   cmn:['故事从这里开始。','他望着前方，深呼吸。','「我可以试一试。」','难题来了，但他没有退缩。','一步一步，慢慢来。','原来答案一直在身边。','这一次，他做到了！','谢谢陪我走到这里。','完。'],
   en:['This is where the story begins.','A deep breath. Eyes forward.','“I can try.”','Trouble arrives — but no backing down.','One step at a time.','The answer was nearby all along.','This time, it worked!','Thanks for coming along.','The end.'],
   none:['','','','','','','','','']};
  const L=lines[lang]||lines.yue;
  const scenes=shots.map((s,i)=>{
    const b=beatFor(i,shots.length);
    const action = i===0? `${hero}出場，交代「${idea}」嘅起點`
      : i===shots.length-1? `${hero}完成旅程，畫面溫暖收束，留低餘韻`
      : `${hero}喺「${b.zh}」階段推進故事：${idea}`;
    return {id:s.id,index:s.index,seconds:s.seconds,start:s.start,beat:b.zh,shotSize:b.size,camera:b.cam,
      cameraEn:b.move,speed:'normal',action,dialogue:L[Math.min(i,L.length-1)]||'',
      subtitle:(L[Math.min(i,L.length-1)]||''),sfx:i===0?'環境聲輕入':i===shots.length-1?'音樂收束':'輕微環境聲',
      assetRefs:[],lipSync:false,versions:[]};
  });
  return {title:p.title||idea.slice(0,24)||'未命名動畫',logline:idea,scenes};
}
function styleById(id){ return STYLES.find(s=>s.id===id)||STYLES[0]; }
function assetByRef(assets,ref){ const name=String(ref||'').replace(/^@/,'');
  return (assets||[]).find(a=>a.name===name); }
function expandRefs(text,assets){
  return String(text||'').replace(/@([^\s@，。,.、;；:：]+)/g,(m,name)=>{
    const a=assetByRef(assets,name); if(!a) return m;
    return `${a.name}（${[a.locked,a.appearance,a.outfit].filter(Boolean).join('；')}）`;});
}
function shotPrompt(p,scene,assets){
  const st=styleById(p.style);
  const chars=(p.characters||[]).map(c=>`${c.name}: ${[c.appearance,c.outfit,c.locked].filter(Boolean).join(', ')}`).join(' | ');
  const actionEn=expandRefs(scene.action,assets||[]);
  const refs=(scene.assetRefs||[]).map(r=>{const a=assetByRef(assets,r);return a?`${a.type} ${a.name}: ${[a.locked,a.appearance].filter(Boolean).join(', ')}`:'';}).filter(Boolean).join(' | ');
  return {
   image:`${st.prompt}. ${scene.shotSize} shot. ${actionEn}. Characters (keep identical across shots): ${chars||'main character as described'}. ${refs} Aspect ratio ${p.ratio||'16:9'}, ${p.resolution||'1080p'}, consistent character design, no text.`,
   video:`Animate this keyframe: ${scene.cameraEn}, speed ${scene.speed||'normal'}, ${scene.seconds}s, ${p.fps||24}fps feel. Action: ${actionEn}${scene.actionTag?' ('+scene.actionTag+')':''}${scene.expression?', expression: '+scene.expression:''}${scene.mouth?', mouth shape: '+scene.mouth:''}. Keep character appearance, outfit and style locked to the reference frame; smooth motion, no morphing, no extra limbs.${scene.lipSync?' Lip-sync to the provided dialogue audio.':''}`,
   negative:st.neg+', morphing, flicker, inconsistent character, changing outfit',
   firstFrame:'用本鏡關鍵幀做首幀；如平台支援尾幀，用下一鏡關鍵幀做尾幀，令轉場連貫。',
   zh:`${st.zh}風格，${scene.shotSize}，${scene.camera}，${scene.seconds}秒。${expandRefs(scene.action,assets||[])}。角色外貌服裝全片鎖定，唔好變樣。`};
}
function fmtSrtTime(sec){ const ms=Math.round((sec%1)*1000); const s=Math.floor(sec);
  const h=String(Math.floor(s/3600)).padStart(2,'0'),m=String(Math.floor(s%3600/60)).padStart(2,'0'),ss=String(s%60).padStart(2,'0');
  return `${h}:${m}:${ss},${String(ms).padStart(3,'0')}`; }
function buildSrt(scenes){
  let t=0; const out=[];
  scenes.forEach((sc,i)=>{ const end=t+Number(sc.seconds||0);
    if((sc.subtitle||sc.dialogue||'').trim()) out.push(`${out.length+1}\n${fmtSrtTime(t)} --> ${fmtSrtTime(end)}\n${(sc.subtitle||sc.dialogue).trim()}\n`);
    t=end; });
  return out.join('\n');
}
function buildCsv(scenes,p,assets){
  const esc=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  const rows=[['鏡號','開始秒','秒數','段落','景別','運鏡','速度','動作','對白/旁白','字幕','音效','資產引用','對口型','英文生圖提示詞','英文影片提示詞','負面提示詞']];
  scenes.forEach(sc=>{const pr=shotPrompt(p,sc,assets);
    rows.push([sc.index,sc.start,sc.seconds,sc.beat,sc.shotSize,sc.camera,sc.speed||'normal',sc.action,sc.dialogue,sc.subtitle,sc.sfx,(sc.assetRefs||[]).join(' '),sc.lipSync?'需要':'',pr.image,pr.video,pr.negative]);});
  return '\ufeff'+rows.map(r=>r.map(esc).join(',')).join('\r\n');
}
function guessProvider(key){
  const k=String(key||'').trim(); if(!k) return null;
  if(/^sk-ant-/.test(k)) return {id:'anthropic',name:'Anthropic Claude',base:'https://api.anthropic.com/v1',model:'claude-sonnet-4-5',note:'Anthropic API 格式同 OpenAI 有分別，本平台編劇呼叫以 OpenAI 相容格式為主，未必直接可用。'};
  if(/^sk-or-/.test(k)) return {id:'openrouter',name:'OpenRouter',base:'https://openrouter.ai/api/v1',model:'openai/gpt-4o-mini'};
  if(/^gsk_/.test(k)) return {id:'groq',name:'Groq',base:'https://api.groq.com/openai/v1',model:'llama-3.3-70b-versatile'};
  if(/^sk-/.test(k)) return {id:'openai',name:'OpenAI（或相容服務）',base:'https://api.openai.com/v1',model:'gpt-4o-mini'};
  if(/^[0-9a-f]{32,}$/i.test(k)) return {id:'cloudflare',name:'Cloudflare Workers AI（可能）',base:'https://api.cloudflare.com/client/v4/accounts/YOUR_ACCOUNT_ID/ai/v1',model:'@cf/meta/llama-3.1-8b-instruct',note:'要將 YOUR_ACCOUNT_ID 換成你自己帳戶 ID。'};
  return {id:'custom',name:'自訂 OpenAI 相容服務',base:'',model:'',note:'估唔肯定，請自己揀供應商同填 Base URL。'};
}
const PROVIDERS=[
 {id:'ollama',name:'Ollama（本地文字）',kind:'local',base:'http://localhost:11434/v1',model:'llama3.1',hw:'一般電腦可跑細模型；16GB RAM 較順',size:'模型約 2–8GB 起（視乎參數）',free:'🔒 完全本機、唔上傳；唔使 Key、唔使綁卡、免費。',roles:['writer','reviewer']},
 {id:'lmstudio',name:'LM Studio（本地文字）',kind:'local',base:'http://localhost:1234/v1',model:'local-model',hw:'一般電腦可跑細模型；有獨顯更快',size:'模型約 2–8GB 起',free:'🔒 完全本機、唔上傳；圖形介面揀模型，唔使 Key、免費。',roles:['writer','reviewer']},
 {id:'jan',name:'Jan（本地文字）',kind:'local',base:'http://localhost:1337/v1',model:'qwen2.5-7b-instruct',hw:'一般電腦；介面簡單啱新手',size:'模型約 2–5GB 起',free:'🔒 完全本機、唔上傳；開源桌面 App，唔使 Key、免費。',roles:['writer','reviewer']},
 {id:'gpt4all',name:'GPT4All（本地文字）',kind:'local',base:'http://localhost:4891/v1',model:'Meta-Llama-3.1-8B-Instruct-128k-Q4_0',hw:'專為普通電腦設計，硬件一般都行到',size:'模型約 2–5GB 起',free:'🔒 完全本機、唔上傳；細模型完全離線，唔使 Key、免費。',roles:['writer','reviewer']},
 {id:'llamacpp',name:'llama.cpp server（本地文字）',kind:'local',base:'http://localhost:8080/v1',model:'local-model',hw:'輕量高效；進階用家精細調校',size:'模型約 2–8GB 起（GGUF 量化）',free:'🔒 完全本機、唔上傳；唔使 Key、免費。',roles:['writer','reviewer']},
 {id:'localai',name:'LocalAI（本地文字/生圖/語音）',kind:'local',base:'http://localhost:8080/v1',model:'llama-3.1-8b-instruct',hw:'中高階電腦；生圖建議獨顯',size:'文字模型數 GB 起；生圖模型更大',free:'🔒 完全本機、唔上傳；一站式本地服務，唔使 Key、免費。',roles:['writer','image','voice','reviewer']},
 {id:'koboldcpp',name:'KoboldCpp（本地文字）',kind:'local',base:'http://localhost:5001/v1',model:'koboldcpp',hw:'一般電腦；單一程式',size:'模型約 2–8GB 起',free:'🔒 完全本機、唔上傳；寫故事常用，唔使 Key、免費。',roles:['writer','reviewer']},
 {id:'oobabooga',name:'text-generation-webui（本地文字）',kind:'local',base:'http://localhost:5000/v1',model:'local-model',hw:'中階電腦；功能齊、參數多',size:'模型約 2–8GB 起',free:'🔒 完全本機、唔上傳；進階本地介面，唔使 Key、免費。',roles:['writer','reviewer']},
 {id:'comfyui',name:'ComfyUI（本地生圖/影片）',kind:'local',base:'http://localhost:8188',model:'',hw:'建議獨顯 8GB VRAM 以上；影片工作流要求更高',size:'模型數 GB 至十幾 GB',free:'🔒 完全本機、唔上傳；唔使 Key、免費。配 AnimateDiff／Wan 等工作流；唔係 OpenAI 相容格式，用交接包匯入。',roles:['image','video']},
 {id:'a1111',name:'AUTOMATIC1111 / Forge（本地生圖）',kind:'local',base:'http://localhost:7860',model:'',hw:'建議獨顯 6GB VRAM 以上',size:'模型約 2–7GB 起',free:'🔒 完全本機、唔上傳；唔使 Key、免費。本地生圖介面，用交接包／自己生成後上載替換。',roles:['image']},
 {id:'whisper',name:'Whisper（本地轉寫）',kind:'local',base:'http://localhost:8000/v1',model:'whisper-small',hw:'一般電腦可跑細模型',size:'模型約 0.1–3GB（tiny 至 large）',free:'🔒 完全本機、唔上傳；錄音唔使上傳都做到字幕，唔使 Key、免費。',roles:['voice']},
 {id:'groq',name:'Groq（免費層）',kind:'free',base:'https://api.groq.com/openai/v1',model:'llama-3.3-70b-versatile',free:'有免費層、一般唔使綁卡（以官網為準，申請前確認）。',roles:['writer','reviewer']},
 {id:'cloudflare',name:'Cloudflare Workers AI（免費額度）',kind:'free',base:'https://api.cloudflare.com/client/v4/accounts/YOUR_ACCOUNT_ID/ai/v1',model:'@cf/meta/llama-3.1-8b-instruct',free:'有每日免費額度（以官網為準）；要填自己 Account ID。',roles:['writer','image']},
 {id:'openrouter',name:'OpenRouter（免費模型）',kind:'free',base:'https://openrouter.ai/api/v1',model:'openai/gpt-4o-mini',free:'有標示免費嘅模型可揀（以官網為準）；付費模型費用自付。',roles:['writer','reviewer']},
 {id:'openai',name:'OpenAI（付費）',kind:'paid',base:'https://api.openai.com/v1',model:'gpt-4o-mini',free:'付費，按用量收費，費用自付；生圖可用 images endpoint。',roles:['writer','image','reviewer']},
 {id:'fal',name:'fal.ai（付費影片/生圖）',kind:'paid',base:'https://fal.run',model:'',free:'付費，按次/按秒收費，費用自付。本平台以交接包為主，未接通前唔會扮已生成。',roles:['image','video']},
 {id:'replicate',name:'Replicate（付費）',kind:'paid',base:'https://api.replicate.com/v1',model:'',free:'付費，按用量收費，費用自付。本平台以交接包為主。',roles:['image','video']},
 {id:'custom',name:'自訂 OpenAI 相容',kind:'custom',base:'',model:'',free:'自己填 Base URL 同模型；確認服務支援你所在地區，唔好用規避方法。',roles:['writer','image','reviewer']}
];
const TEMPLATES=[
 {id:'short-drama',cat:'短劇',zh:'短劇（直版）',desc:'60 秒反轉短劇，9:16',patch:{purpose:'short-drama',duration:60,ratio:'9:16',style:'hk-comic',voiceLang:'yue',subtitle:'zh-Hant'}},
 {id:'kids-story',cat:'兒童',zh:'兒童故事',desc:'1 分鐘繪本故事，陪同模式',patch:{audience:'kids',duration:60,ratio:'16:9',style:'picture-book',voiceLang:'yue',subtitle:'zh-Hant'}},
 {id:'church-youth',cat:'教會青年',zh:'教會青年短片',desc:'2 分鐘聖經故事，永不賣廣告',patch:{purpose:'church',duration:120,ratio:'16:9',style:'church-youth',voiceLang:'yue',subtitle:'zh-Hant',church:true}},
 {id:'product-ad',cat:'商業',zh:'產品廣告',desc:'15 秒直版快節奏',patch:{purpose:'ad',duration:15,ratio:'9:16',style:'flat-mg',voiceLang:'yue',subtitle:'zh-Hant'}},
 {id:'teaching',cat:'教學',zh:'教學動畫',desc:'2 分鐘 MG 講解',patch:{purpose:'teaching',duration:120,ratio:'16:9',style:'flat-mg',voiceLang:'yue',subtitle:'bilingual'}},
 {id:'guangyan',cat:'光鹽',zh:'光鹽短片',desc:'60 秒直版，廣東話旁白',patch:{purpose:'social',duration:60,ratio:'9:16',style:'anime-film',voiceLang:'yue',subtitle:'zh-Hant'}},
 {id:'social',cat:'社交',zh:'社交小動畫',desc:'30 秒方形輕鬆片',patch:{purpose:'social',duration:30,ratio:'1:1',style:'toon3d',voiceLang:'yue',subtitle:'zh-Hant'}}
];
/* Natural-language edit: local parser for common commands. Returns {applied:[],unhandled} */
function parseEditCommand(cmd,project){
  const c=String(cmd||'').trim(); const applied=[]; let unhandled='';
  const p=JSON.parse(JSON.stringify(project));
  const styleMap=[['水彩','watercolour'],['動漫','anime-film'],['繪本','picture-book'],['港式漫畫','hk-comic'],['漫畫','hk-comic'],['黏土','clay'],['像素','pixel'],['3d','toon3d'],['扁平','flat-mg'],['寫實','cinematic'],['基督教','church-youth']];
  for(const [kw,id] of styleMap){ if(c.includes(kw)&&/(改|換|轉|變|用)/.test(c)){ p.style=id; applied.push(`全片風格改為「${styleById(id).zh}」`); break; } }
  const shotMatch=c.match(/第\s*(\d+)\s*鏡/);
  const secMatch=c.match(/(\d+(?:\.\d+)?)\s*秒/);
  if(shotMatch&&p.scenes){ const idx=Number(shotMatch[1])-1; const sc=p.scenes[idx];
    if(sc){ if(/慢/.test(c)){sc.speed='slow';applied.push(`第${idx+1}鏡運鏡改慢速`);}
      if(/快/.test(c)){sc.speed='fast';applied.push(`第${idx+1}鏡運鏡改快速`);}
      if(secMatch&&/(改|加|減|變|去到|到)/.test(c)){sc.seconds=Number(secMatch[1]);applied.push(`第${idx+1}鏡改為 ${secMatch[1]} 秒（總時長會跟住變）`);}
      if(/對口型|口型/.test(c)){sc.lipSync=true;applied.push(`第${idx+1}鏡標記需要對口型`);}
      const camMap=[['推近','推近'],['拉遠','拉遠'],['橫移','橫移'],['跟拍','跟拍'],['環繞','環繞'],['固定','固定']];
      for(const [kw,v] of camMap) if(c.includes(kw)){sc.camera=v;applied.push(`第${idx+1}鏡運鏡改「${v}」`);break;}
    } }
  const outfit=c.match(/(主角|佢|他|她).{0,4}(換|著|穿)([^，。,.]{1,20})/);
  if(outfit&&p.characters&&p.characters[0]){ p.characters[0].outfit=outfit[3].trim();
    applied.push(`主角服裝改為「${outfit[3].trim()}」（資產庫同步，所有鏡頭提示詞即時跟住）`); }
  const dur=c.match(/(全片|影片|時長).{0,4}(\d+)\s*秒/);
  if(dur){ p.duration=Number(dur[2]); applied.push(`目標時長改為 ${dur[2]} 秒（建議去分鏡頁重新拆鏡）`); }
  if(/直版/.test(c)){p.ratio='9:16';applied.push('格式改直版 9:16');}
  if(/橫版/.test(c)){p.ratio='16:9';applied.push('格式改橫版 16:9');}
  if(!applied.length) unhandled='本機解析唔到呢句。可以試：「主角換紅色外套」「第3鏡慢啲」「全片改水彩風」「第2鏡改5秒」；複雜改稿有 Key 可交 AI 編劇，無 Key 請去對應步驟手動改。';
  // re-time scenes
  if(p.scenes){ let t=0; p.scenes.forEach((s,i)=>{s.index=i+1;s.start=Math.round(t*10)/10;t+=Number(s.seconds||0);}); }
  return {project:p,applied,unhandled};
}
function stripSecrets(obj){
  const clone=JSON.parse(JSON.stringify(obj||{}));
  const walk=o=>{ if(!o||typeof o!=='object')return;
    Object.keys(o).forEach(k=>{ if(/key|token|secret|password|authorization/i.test(k)) delete o[k]; else walk(o[k]); }); };
  walk(clone); return clone;
}
function totalSeconds(scenes){ return Math.round((scenes||[]).reduce((a,s)=>a+Number(s.seconds||0),0)*10)/10; }
function adVisible(ctx){ ctx=ctx||{};
  if(ctx.adClosed||ctx.adFreeDemo) return false;
  if(ctx.church||ctx.focus) return false;
  if(['kids','senior','sen','church'].includes(ctx.audience)) return false;
  return true; }
return {VERSION,adVisible,STYLES,FORMATS,estimate,splitShots,generateScript,styleById,expandRefs,assetByRef,shotPrompt,buildSrt,buildCsv,fmtSrtTime,guessProvider,PROVIDERS,TEMPLATES,parseEditCommand,stripSecrets,totalSeconds,clamp};
});
