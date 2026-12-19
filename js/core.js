/* AniStage Studio core — pure logic, testable in Node and browser. No network, no keys. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.AniCore = factory(); })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const VERSION = '2.5.0';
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
  const frozen=p.styleBible&&p.styleBible.frozen?styleRecipeText(p.styleBible):'';
 const anchors=anchorText(p.characters||[]);
 return {
   image:`${st.prompt}. ${frozen} ${anchors} ${scene.shotSize} shot. ${actionEn}. Characters (keep identical across shots): ${chars||'main character as described'}. ${refs} Aspect ratio ${p.ratio||'16:9'}, ${p.resolution||'1080p'}, consistent character design, no text.`,
   video:`${frozen} ${anchors} Animate this keyframe: ${scene.cameraEn}, speed ${scene.speed||'normal'}, ${scene.seconds}s, ${p.fps||24}fps feel. Action: ${actionEn}${scene.actionTag?' ('+scene.actionTag+')':''}${scene.expression?', expression: '+scene.expression:''}${scene.mouth?', mouth shape: '+scene.mouth:''}. Keep character appearance, outfit and style locked to the reference frame; smooth motion, no morphing, no extra limbs.${scene.lipSync?' Lip-sync to the provided dialogue audio.':''}`,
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
function adVisible(ctx){ return false; /* 冇廣告版定案：永不顯示廣告/示範位 */ }

/* ---------- Series / novel-to-episodes (v1.2.0, all on-device) ---------- */
const EP_STATUS=['todo','script','board','animatic','done'];
const EP_STATUS_ZH={todo:'未開始',script:'劇本',board:'分鏡',animatic:'樣片',done:'完成'};
function countChars(text){ return String(text||'').replace(/\s/g,'').length; }
const CHAPTER_RE=/^\s{0,3}(?:#{1,3}\s*)?(第\s*[0-9一二三四五六七八九十百千萬零兩]+\s*[章節回卷部篇][^\n]{0,40}|Chapter\s+\d+[^\n]{0,40}|CHAPTER\s+\d+[^\n]{0,40}|\d{1,4}\s*[.、．]\s*\S[^\n]{0,40})\s*$/;
function detectChapters(text){
  const src=String(text||''); const lines=src.split('\n'); const heads=[]; let pos=0;
  lines.forEach(line=>{ const m=line.match(CHAPTER_RE);
    if(m) heads.push({title:m[1].trim(),start:pos});
    pos+=line.length+1; });
  return heads.map((h,i)=>{ const end=i+1<heads.length?heads[i+1].start:src.length;
    return {index:i+1,title:h.title,start:h.start,end,charCount:countChars(src.slice(h.start,end))}; });
}
function suggestEpisodes(text,episodeDurationSec){
  const total=countChars(text); const mins=Math.max(0.25,(Number(episodeDurationSec)||60)/60);
  // Assumption (stated in UI): ~350 source chars adapt into 1 minute of animation.
  const perEp=Math.round(mins*350);
  const suggested=total?Math.max(1,Math.ceil(total/perEp)):0;
  return {totalChars:total,charsPerEpisode:perEp,
    charsRange:[Math.round(mins*250),Math.round(mins*500)],
    suggested,range:[total?Math.max(1,Math.ceil(total/(mins*500))):0,
                      total?Math.max(1,Math.ceil(total/(mins*250))):0],
    assumption:'按每分鐘動畫約改編 350 字原文估算（對白會濃縮）；實際視乎改編密度。'};
}
function splitSentences(text){
  const parts=String(text||'').match(/[^。！？!?…\n]+[。！？!?…]*[」』"']?\s*/g)||[];
  return parts.map(x=>x.trim()).filter(Boolean);
}
function splitUnits(text){ // paragraphs first, long paragraphs -> sentences; never cut mid-sentence
  const units=[];
  String(text||'').split(/\n{1,}/).map(x=>x.trim()).filter(Boolean).forEach(para=>{
    if(countChars(para)<=600) units.push(para);
    else splitSentences(para).forEach(s=>units.push(s));
  });
  return units;
}
function chunkByTarget(text,targetChars){
  const units=splitUnits(text); const chunks=[]; let cur=[];
  const curLen=()=>countChars(cur.join('\n'));
  units.forEach(u=>{ if(cur.length&&curLen()+countChars(u)>targetChars&&curLen()>=targetChars*0.55){
      chunks.push(cur.join('\n\n')); cur=[u]; } else cur.push(u); });
  if(cur.length)chunks.push(cur.join('\n\n'));
  return chunks.length?chunks:[''];
}

function chunkByCount(text,count){
  const units=splitUnits(text); const n=Math.max(1,Math.min(Math.round(count)||1,units.length||1));
  if(n<=1)return [String(text||'').trim()];
  const lens=units.map(countChars); const total=lens.reduce((a,b)=>a+b,0);
  const bounds=[]; let acc=0,ui=0;
  for(let k=1;k<n;k++){ const goal=total*k/n; let best=ui,bestDiff=Infinity,run=acc;
    for(let j=ui;j<units.length-(n-k);j++){ run+=lens[j];
      const d=Math.abs(run-goal); if(d<bestDiff){bestDiff=d;best=j;} if(run>goal&&d>bestDiff)break; }
    bounds.push(best); acc=lens.slice(0,best+1).reduce((a,b)=>a+b,0); ui=best+1; }
  const chunks=[]; let prev=0;
  bounds.forEach(b=>{chunks.push(units.slice(prev,b+1).join('\n\n'));prev=b+1;});
  chunks.push(units.slice(prev).join('\n\n'));
  return chunks.filter(c=>c.trim());
}
function firstSentence(text,max){ const s=splitSentences(text)[0]||String(text||'').trim();
  return s.slice(0,max||90); }
function lastSentence(text,max){ const ss=splitSentences(text); const s=ss[ss.length-1]||'';
  return s.slice(0,max||90); }
function makeEpisodes(chunks,opts){
  opts=opts||{}; const dur=Number(opts.episodeDuration)||60; const est=estimate(dur);
  const eps=chunks.map((chunk,i)=>{
    const chs=detectChapters(chunk);
    const titleLine=(chunk.split('\n').find(l=>l.trim())||'').trim();
    const title=chs.length?chs[0].title.replace(/^#{1,3}\s*/,'').slice(0,40)
      :(titleLine.length<=28?titleLine:'第 '+(i+1)+' 集');
    return {id:'ep'+(i+1)+'-'+Math.abs(chunk.length*31+i),index:i+1,title,
      synopsis:firstSentence(chunk.replace(CHAPTER_RE,''),110),
      hook:firstSentence(chunk,90),cliffhanger:lastSentence(chunk,90),
      recap:'',nextPreview:'',estShots:est.shots,estDuration:dur,status:'todo',
      sourceRange:{label:chs.length?(chs[0].title+(chs.length>1?' ～ '+chs[chs.length-1].title:'')):'原文第 '+(i+1)+' 部分',
        chapters:chs.map(c=>c.title),charCount:countChars(chunk)},
      sourceText:chunk,scenes:[]};
  });
  eps.forEach((ep,i)=>{ ep.recap=i===0?'（首集，唔使回顧）':'上集回顧：'+(eps[i-1].synopsis||eps[i-1].title);
    ep.nextPreview=i===eps.length-1?'（大結局，唔使預告）':'下集預告：'+(eps[i+1].hook||eps[i+1].title); });
  return eps;
}
function planEpisodes(text,opts){
  opts=opts||{}; const src=String(text||'');
  const dur=Number(opts.episodeDuration)||60;
  const sug=suggestEpisodes(src,dur);
  const targetCount=Number(opts.episodeCount)>0?Math.round(opts.episodeCount):sug.suggested;
  let chunks=[];
  if(opts.method==='chapters'){
    const chs=detectChapters(src);
    if(chs.length){
      const want=Number(opts.episodeCount)>0?targetCount:chs.length;
      const per=Math.max(1,Math.round(chs.length/Math.max(1,want)));
      for(let i=0;i<chs.length;i+=per){
        const grp=chs.slice(i,i+per);
        chunks.push(src.slice(grp[0].start,grp[grp.length-1].end).trim());
      }
    } else chunks=chunkByTarget(src,Math.max(200,Math.ceil(countChars(src)/Math.max(1,targetCount||1))));
  } else if(opts.method==='manual'&&Array.isArray(opts.splitOffsets)&&opts.splitOffsets.length){
    chunks=splitAtOffsets(src,opts.splitOffsets);
  } else { // duration: even split at paragraph/sentence boundaries
    chunks=chunkByCount(src,targetCount>0?targetCount:Math.max(1,sug.suggested));
  }
  return {episodes:makeEpisodes(chunks.filter(c=>c.trim()),{episodeDuration:dur}),
    chapters:detectChapters(src),suggestion:sug,totalChars:countChars(src)};
}
function splitAtOffsets(text,offsets){
  const src=String(text||'');
  const points=[...new Set(offsets.map(Number).filter(n=>n>0&&n<src.length))].sort((a,b)=>a-b)
    .map(n=>{ // snap forward to next sentence/paragraph boundary, never mid-sentence
      const rest=src.slice(n); const m=rest.search(/[。！？!?\n]/);
      return m>=0?n+m+1:n; });
  const out=[]; let prev=0;
  points.forEach(pt=>{out.push(src.slice(prev,pt).trim());prev=pt;});
  out.push(src.slice(prev).trim());
  return out.filter(Boolean);
}
function reindexEpisodes(eps){ eps.forEach((ep,i)=>{ep.index=i+1;});
  eps.forEach((ep,i)=>{ if(!ep.recap||/^上集回顧/.test(ep.recap))
      ep.recap=i===0?'（首集，唔使回顧）':'上集回顧：'+(eps[i-1].synopsis||eps[i-1].title);
    if(!ep.nextPreview||/^下集預告/.test(ep.nextPreview))
      ep.nextPreview=i===eps.length-1?'（大結局，唔使預告）':'下集預告：'+(eps[i+1].hook||eps[i+1].title); });
  return eps; }
function moveEpisode(eps,i,dir){ const j=i+dir; if(j<0||j>=eps.length)return eps;
  const c=JSON.parse(JSON.stringify(eps)); [c[i],c[j]]=[c[j],c[i]]; return reindexEpisodes(c); }
function mergeEpisodes(eps,i){ if(i<0||i>=eps.length-1)return eps;
  const c=JSON.parse(JSON.stringify(eps)); const a=c[i],b=c[i+1];
  a.sourceText=(a.sourceText||'')+'\n\n'+(b.sourceText||'');
  a.synopsis=(a.synopsis||'')+' '+(b.synopsis||''); a.cliffhanger=b.cliffhanger;
  a.estDuration=(a.estDuration||0)+(b.estDuration||0);
  a.estShots=estimate(a.estDuration).shots;
  a.sourceRange={label:(a.sourceRange.label||'')+' + '+(b.sourceRange.label||''),
    chapters:[...(a.sourceRange.chapters||[]),...(b.sourceRange.chapters||[])],
    charCount:countChars(a.sourceText)};
  a.scenes=[...(a.scenes||[]),...(b.scenes||[])];
  c.splice(i+1,1); return reindexEpisodes(c); }
function splitEpisode(eps,i){ const c=JSON.parse(JSON.stringify(eps)); const ep=c[i]; if(!ep)return eps;
  const units=splitUnits(ep.sourceText||'');
  if(units.length<2)return eps;
  const half=Math.ceil(units.length/2);
  const mk=(txt,suffix)=>{ const e=makeEpisodes([txt],{episodeDuration:Math.max(15,Math.round((ep.estDuration||60)/2))})[0];
    e.title=ep.title+suffix; e.status='todo'; return e; };
  const a=mk(units.slice(0,half).join('\n\n'),'（上）');
  const b=mk(units.slice(half).join('\n\n'),'（下）');
  c.splice(i,1,a,b); return reindexEpisodes(c); }
function episodeScriptSkeleton(ep,opts){
  opts=opts||{}; const dur=Number(ep.estDuration)||60;
  const est=estimate(dur); const parts=splitShots(dur,est.shots);
  const units=splitUnits(ep.sourceText||'');
  const chars=opts.characters||[];
  const scenes=parts.map((pt,i)=>{
    const unit=units.length?units[Math.floor(i*units.length/parts.length)]:'';
    const quotes=unit.match(/[「『"]([^」』"]{1,60})[」』"]/g)||[];
    const dialogue=quotes.length?quotes[0].replace(/^[「『"]|[」』"]$/g,'')
      :firstSentence(unit,60);
    const beat=beatFor(i,parts.length);
    const refs=chars.filter(c=>c.name&&unit.includes(c.name)).map(c=>'@'+c.name);
    return {id:'s'+(i+1),index:i+1,seconds:pt.seconds,start:pt.start,beat:beat.zh,
      shotSize:beat.size,camera:beat.cam,cameraEn:beat.move,speed:'normal',
      action:(unit?unit.slice(0,140):'按本集大綱推進：'+(ep.synopsis||ep.title)),
      dialogue:dialogue||'',subtitle:dialogue||'',sfx:'',assetRefs:refs,
      lipSync:!!quotes.length,versions:[]};
  });
  return scenes;
}
function affectedEpisodes(series,name){
  if(!series||!name)return [];
  return (series.episodes||[]).filter(ep=>
    (ep.sourceText||'').includes(name)||(ep.synopsis||'').includes(name)||
    (ep.scenes||[]).some(s=>(s.action||'').includes(name)||(s.dialogue||'').includes(name)||
      (s.assetRefs||[]).includes('@'+name))).map(ep=>ep.index);
}
function continuityCheck(series,characters){
  const issues=[]; if(!series)return issues;
  const eps=series.episodes||[]; const bible=series.bible||{};
  (bible.foreshadows||[]).forEach(f=>{
    if(f.plantedEp&&f.payoffEp&&Number(f.payoffEp)<Number(f.plantedEp))
      issues.push({level:'warn',msg:'伏筆「'+f.text+'」回收集數早過埋下集數，請檢查。'});
    if(f.plantedEp&&!f.payoffEp&&f.status!=='paid')
      issues.push({level:'info',msg:'伏筆「'+f.text+'」喺第 '+f.plantedEp+' 集埋下，尚未安排回收。'});
    if(f.payoffEp&&Number(f.payoffEp)>eps.length)
      issues.push({level:'warn',msg:'伏筆「'+f.text+'」回收集數超出總集數（'+eps.length+'）。'});
  });
  const known=new Set((characters||[]).map(c=>c.name));
  eps.forEach(ep=>{ (ep.scenes||[]).forEach(s=>{ (s.assetRefs||[]).forEach(r=>{
      const n=String(r).replace(/^@/,'');
      if(n&&!known.has(n)&&!(series.assetNames||[]).includes(n))
        issues.push({level:'info',msg:'第 '+ep.index+' 集引用咗未登記資產 @'+n+'，去資產庫補返先一致。'});
    }); });
    if(ep.status==='done'&&!(ep.scenes||[]).length)
      issues.push({level:'warn',msg:'第 '+ep.index+' 集標示完成但未有分鏡，請確認。'});
  });
  const tl=(bible.timeline||[]).map(x=>String(x).trim()).filter(Boolean);
  if(new Set(tl).size!==tl.length)issues.push({level:'info',msg:'時間線有重複條目，請檢查係咪寫重咗。'});
  if(!issues.length)issues.push({level:'ok',msg:'連續性檢查通過：伏筆、資產引用同集數狀態未見衝突。'});
  return issues;
}
function seriesStats(series){
  const eps=(series&&series.episodes)||[];
  const done=eps.filter(e=>e.status==='done').length;
  return {total:eps.length,done,
    progress:eps.length?Math.round(done/eps.length*100):0,
    totalDuration:eps.reduce((a,e)=>a+Number(e.estDuration||0),0),
    totalShots:eps.reduce((a,e)=>a+Number(e.estShots||0),0),
    byStatus:Object.fromEntries(EP_STATUS.map(s=>[s,eps.filter(e=>e.status===s).length]))};
}
function buildSeriesCsv(series){
  const esc=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  const rows=[['集數','集名','梗概','開場鈎子','結尾懸念','上集回顧','下集預告','估計鏡數','估計時長秒','製作狀態','原文章節範圍','原文字數']];
  ((series&&series.episodes)||[]).forEach(ep=>rows.push([ep.index,ep.title,ep.synopsis,ep.hook,
    ep.cliffhanger,ep.recap,ep.nextPreview,ep.estShots,ep.estDuration,
    EP_STATUS_ZH[ep.status]||ep.status,ep.sourceRange&&ep.sourceRange.label,
    ep.sourceRange&&ep.sourceRange.charCount]));
  return '\ufeff'+rows.map(r=>r.map(esc).join(',')).join('\r\n');
}
function buildSeriesScriptPack(project){
  const s=project.series||{}; const lines=['《'+(project.title||'未命名系列')+'》全系列劇本包',''];
  if(s.bible){ lines.push('【系列聖經】','梗概：'+(s.bible.logline||''),'世界觀：'+(s.bible.world||''),
    '時間線：'+((s.bible.timeline||[]).join('；')),''); }
  (s.episodes||[]).forEach(ep=>{ lines.push('===== 第 '+ep.index+' 集：'+ep.title+' =====',
    '梗概：'+(ep.synopsis||''),'開場鈎子：'+(ep.hook||''),'結尾懸念：'+(ep.cliffhanger||''),
    ep.recap||'',ep.nextPreview||'','原文章節：'+((ep.sourceRange||{}).label||''),'');
    if((ep.scenes||[]).length) ep.scenes.forEach(sc=>lines.push(
      '場 '+sc.index+'（'+sc.seconds+'s，'+sc.shotSize+'，'+sc.camera+'）',sc.action,
      sc.dialogue?'對白／旁白：'+sc.dialogue:'',''));
    else lines.push('（未拆劇本骨架）','');
  });
  return lines.join('\n');
}
function buildSeriesPromptPack(project,assets){
  const s=project.series||{}; const lines=['《'+(project.title||'未命名系列')+'》逐集提示詞包',
    '角色／場景／道具跨集鎖定，資產引用見每鏡。',''];
  (s.episodes||[]).forEach(ep=>{ lines.push('===== 第 '+ep.index+' 集：'+ep.title+' =====');
    const scenes=(ep.scenes&&ep.scenes.length)?ep.scenes:episodeScriptSkeleton(ep,{characters:project.characters});
    scenes.forEach(sc=>{ const pr=shotPrompt(project,sc,assets||[]);
      lines.push('鏡 '+sc.index+'（'+sc.seconds+'s）','生圖：'+pr.image,'影片：'+pr.video,
        '負面：'+pr.negative,'中文：'+pr.zh,''); });
  });
  return lines.join('\n');
}
function exportSeriesJson(project){ return JSON.stringify(stripSecrets(project),null,2); }


/* ---------- Script rewrite centre (v1.2.0) ---------- */
const REWRITE_MODES=[
 {id:'polish-yue',zh:'對白潤飾・廣東話口語',en:'Polish dialogue · Cantonese spoken',ai:false},
 {id:'polish-written',zh:'對白潤飾・書面繁體',en:'Polish dialogue · Written Chinese',ai:false},
 {id:'polish-cmn',zh:'對白潤飾・普通話',en:'Polish dialogue · Mandarin',ai:false},
 {id:'polish-en',zh:'對白潤飾／翻譯・英文',en:'Polish / translate · English',ai:true},
 {id:'shorten',zh:'縮短至目標時長',en:'Shorten to target duration',ai:false},
 {id:'expand',zh:'擴寫加戲',en:'Expand with extra beats',ai:false},
 {id:'tone-funny',zh:'轉基調・搞笑',en:'Tone · Funny',ai:false},
 {id:'tone-touching',zh:'轉基調・感人',en:'Tone · Touching',ai:false},
 {id:'tone-suspense',zh:'轉基調・懸疑',en:'Tone · Suspense',ai:false},
 {id:'tone-passion',zh:'轉基調・熱血',en:'Tone · Passionate',ai:false},
 {id:'tone-warm',zh:'轉基調・溫馨',en:'Tone · Warm',ai:false},
 {id:'audience-kids',zh:'轉受眾・兒童簡化',en:'Audience · Kids simplified',ai:false},
 {id:'audience-teen',zh:'轉受眾・青少年',en:'Audience · Teens',ai:false},
 {id:'audience-senior',zh:'轉受眾・長者大白話',en:'Audience · Seniors plain words',ai:false},
 {id:'audience-sen',zh:'轉受眾・SEN 低刺激',en:'Audience · SEN low-stimulation',ai:false},
 {id:'hook',zh:'加強開場鈎子',en:'Stronger opening hook',ai:false},
 {id:'cliffhanger',zh:'加強結尾懸念',en:'Stronger cliffhanger',ai:false},
 {id:'subtext',zh:'加潛台詞',en:'Add subtext',ai:false},
 {id:'visual',zh:'刪冗長旁白・畫面講故事',en:'Less narration, show visually',ai:false},
 {id:'translate',zh:'翻譯改寫',en:'Translate & rewrite',ai:true},
 {id:'continue',zh:'續寫下一場／下一集大綱',en:'Continue next scene / episode outline',ai:false}
];
const YUE_MAP=[['我們','我哋'],['你們','你哋'],['他們','佢哋'],['她','佢'],['他','佢'],['什麼','咩'],['沒有','冇'],['現在','而家'],['時候','嗰陣'],['知道','知'],['喜歡','鍾意'],['謝謝','多謝'],['這裡','呢度'],['那裡','嗰度'],['這個','呢個'],['那個','嗰個'],['真的','真係'],['非常','好'],['很','好'],['不','唔'],['是','係'],['的','嘅'],['了','咗'],['嗎','呀'],['吧','啦'],['呢','呢'],['看','睇'],['說','講'],['走吧','行啦'],['快點','快啲'],['一點','啲'],['東西','嘢'],['朋友們','朋友']];
const WRITTEN_MAP=[['我哋','我們'],['你哋','你們'],['佢哋','他們'],['佢','他'],['咩','什麼'],['冇','沒有'],['而家','現在'],['鍾意','喜歡'],['多謝','謝謝'],['呢度','這裡'],['嗰度','那裡'],['呢個','這個'],['嗰個','那個'],['真係','真的'],['唔','不'],['係','是'],['嘅','的'],['咗','了'],['睇','看'],['講','說'],['快啲','快點'],['啲','一點'],['嘢','東西']];
const CMN_MAP=[['唔好','不要'],['唔該','麻烦'],['我哋','我们'],['你哋','你们'],['佢哋','他们'],['佢','他'],['咩','什么'],['冇','没有'],['而家','现在'],['鍾意','喜欢'],['多謝','谢谢'],['呢度','这里'],['嗰度','那里'],['真係','真的'],['唔','不'],['係','是'],['嘅','的'],['咗','了'],['睇','看'],['講','说'],['快啲','快点'],['嘢','东西'],['好開心','很开心'],['好緊張','很紧张']];
function applyWordMap(text,map){ let out=String(text||'');
  map.forEach(([a,b])=>{ out=out.split(a).join(b); }); return out; }
function estimateScriptDuration(scenes){
  const spoken=(scenes||[]).reduce((a,s)=>a+countChars(s.dialogue||''),0);
  const planned=totalSeconds(scenes||[]);
  // Cantonese narration/dialogue ~4 chars/sec spoken; pauses included in planned.
  const spokenSec=Math.round(spoken/4*10)/10;
  const est=Math.max(spokenSec,Math.round(planned*10)/10);
  return {planned,spokenChars:spoken,spokenSec,estDuration:est,
    estShots:estimate(Math.max(5,est)).shots,
    note:'對白字數按每秒約 4 字估算朗讀時間；同分鏡秒數取較大者。'};
}
function trimToRatio(text,ratio){
  const t=String(text||''); if(ratio>=1||!t)return t;
  const sentences=splitSentences(t);
  if(sentences.length>1){ const keep=Math.max(1,Math.round(sentences.length*ratio));
    return sentences.slice(0,keep).join(''); }
  const cut=Math.max(4,Math.floor(t.length*ratio));
  const slice=t.slice(0,cut); const punct=Math.max(slice.lastIndexOf('，'),slice.lastIndexOf('、'));
  return (punct>cut*0.5?slice.slice(0,punct):slice)+'。';
}
function rewriteSegmentLocal(scene,mode,opts){
  opts=opts||{}; const i=opts.index||0,total=opts.total||1,variant=opts.variant||0;
  const after=JSON.parse(JSON.stringify(scene)); let note='';
  const dia=()=>after.dialogue||'';
  const setDia=v=>{after.dialogue=v;after.subtitle=v;};
  switch(mode){
   case 'polish-yue': setDia(applyWordMap(dia(),YUE_MAP)); note='書面詞換廣東話口語詞表'; break;
   case 'polish-written': setDia(applyWordMap(dia(),WRITTEN_MAP)); note='口語換書面繁體'; break;
   case 'polish-cmn': setDia(applyWordMap(dia(),CMN_MAP)); note='廣東話詞換普通話用詞（簡體字幕請另行轉換）'; break;
   case 'polish-en': case 'translate':
     note='翻譯改寫需要 AI（自己 Key／本地 Agent）；本機唔會扮識翻譯，原文保留。'; break;
   case 'shorten': { const ratio=opts.ratio||0.75;
     setDia(trimToRatio(dia().replace(/(其實|然後|跟住|即係|嗰個|呢個)/g,''),ratio));
     after.action=trimToRatio(after.action||'',Math.min(1,ratio+0.15));
     after.seconds=Math.max(1,Math.round((after.seconds||4)*ratio*10)/10);
     note='按目標時長比例縮句刪冗詞，秒數同步縮短'; break; }
   case 'expand': { const adds=['停一停，望住對方，諗咗一陣先開口。','周圍嘅聲音慢慢靜落嚟，氣氛變得唔同。','佢深呼吸，鼓起勇氣行前一步。'];
     after.action=(after.action||'')+' '+adds[(i+variant)%adds.length];
     if(dia())setDia(dia()+(variant?'……我諗清楚喇。':'，我哋一齊試下啦。'));
     after.seconds=Math.round(((after.seconds||4)*1.3)*10)/10;
     note='加反應拍子同對白延續，秒數加約三成'; break; }
   case 'tone-funny': after.action=(after.action||'')+'（節奏輕快，加入一個小小嘅滑稽反應，唔好過火）';
     if(dia()&&!/！$/.test(dia()))setDia(dia().replace(/。$/,'！')); note='輕快節奏＋反應位'; break;
   case 'tone-touching': after.action=(after.action||'')+'（鏡頭停留耐啲，音樂輕入，俾情緒沉澱）';
     note='留白同音樂提示加強感人位'; break;
   case 'tone-suspense': after.action=(after.action||'')+'（光線轉暗，遠處傳嚟不明聲響，角色停低腳步）';
     if(i===total-1)setDia((dia()||'')+'……等陣，嗰度有啲嘢。'); note='聲光提示製造懸疑'; break;
   case 'tone-passion': after.action=(after.action||'')+'（音樂推高，角色眼神堅定，動作加快）';
     if(dia())setDia(dia().replace(/。$/,'！')); note='節奏同語氣推熱血'; break;
   case 'tone-warm': after.action=(after.action||'')+'（暖色光線，角色相視而笑，節奏放慢）';
     note='暖光同慢節奏'; break;
   case 'audience-kids': setDia(splitSentences(dia()).map(s=>s.length>18?s.slice(0,18)+'。':s).join(''));
     after.action=applyWordMap(after.action||'',[['複雜','簡單'],['困難','唔容易'],['恐懼','驚']]);
     note='短句、簡單詞，啱小朋友跟'; break;
   case 'audience-teen': setDia(applyWordMap(dia(),[['非常','超'],['真的','真係'],['朋友','friend']]));
     note='用字貼近青少年口語，唔扮潮語過火'; break;
   case 'audience-senior': setDia(splitSentences(dia()).join(' '));
     after.action=(after.action||'')+'（字幕放大、語速放慢、畫面停留耐啲）';
     note='大白話短句＋大字幕慢語速提示'; break;
   case 'audience-sen': setDia(dia().replace(/(大叫|尖叫|爆炸|恐怖|嚇人)/g,'輕聲'));
     after.action=(after.action||'').replace(/(突然|巨響|閃爍|刺眼)/g,'慢慢')+'（低刺激：光線柔和、聲音平穩、步驟清楚）';
     note='移除高刺激詞彙，節奏平穩可預測'; break;
   case 'hook': if(i===0){ after.action='開場即入戲：'+(after.action||'')+'（第一秒就見到主角同難題，唔好慢慢鋪墊）';
       if(dia())setDia('等陣——'+dia()); note='開場第一秒入戲'; }
     else note='開場鈎子只改第一場，呢場保留'; break;
   case 'cliffhanger': if(i===total-1){ after.action=(after.action||'')+'（結尾定格喺未解之謎，音樂突然停）';
       setDia((dia()||'')+'但係，真正嘅答案，原來喺……'); note='結尾留懸念，唔好講晒'; }
     else note='結尾懸念只改最後一場，呢場保留'; break;
   case 'subtext': { const subs=['口講冇事，其實好在意','想留低，但唔敢開口','表面鎮定，心入面好緊張'];
       after.action=(after.action||'')+'（潛台詞：'+subs[(i+variant)%subs.length]+'，用眼神同停頓表達，唔好直講）';
       note='加潛台詞表演提示，對白唔直白講晒'; break; }
   case 'visual': { const narration=countChars(dia())>24;
       if(narration){ after.action=(after.action||'')+' 畫面交代：'+trimToRatio(dia(),0.5);
         setDia(firstSentence(dia(),24)); note='長旁白改畫面交代，對白留最重要一句'; }
       else note='呢場對白唔長，保留'; break; }
   case 'continue': note='續寫會新增一場，見最後一段建議'; break;
   default: note='未知模式，保留原文';
  }
  return {after,note};
}
function checkRewriteLocks(beforeScenes,proposals,locks,characters,foreshadows){
  locks=locks||{}; const warnings=[];
  proposals.forEach((pr,i)=>{ const before=beforeScenes[i]; if(!before)return;
    if((before.locked||locks.verbatim&&before.lockedText)&&
       (pr.after.dialogue!==before.dialogue||pr.after.action!==before.action))
      warnings.push('第 '+(i+1)+' 段係鎖定段落，改寫唔可以郁，已自動還原。');
  });
  if(locks.characters){ (characters||[]).forEach(c=>{ if(!c.name)return;
    const was=beforeScenes.some(s=>(s.action+s.dialogue).includes(c.name));
    const now=proposals.some(pr=>(pr.after.action+pr.after.dialogue).includes(c.name));
    if(was&&!now)warnings.push('角色「'+c.name+'」喺改寫版消失咗，違反角色鎖定，請檢查。'); }); }
  if(locks.foreshadow){ (foreshadows||[]).forEach(f=>{ const key=String(f.text||'').slice(0,6);
    if(key&&beforeScenes.some(s=>(s.action+s.dialogue).includes(key))&&
       !proposals.some(pr=>(pr.after.action+pr.after.dialogue).includes(key)))
      warnings.push('伏筆「'+f.text+'」關鍵字喺改寫版唔見咗，違反伏筆鎖定，請檢查。'); }); }
  if(locks.plot)warnings.push('已鎖定劇情走向：請逐段對照，確認改寫冇改事件次序同結局。');
  return warnings;
}
function rewriteSegmentsLocal(scenes,mode,opts){
  opts=opts||{}; const locks=opts.locks||{};
  const estBefore=estimateScriptDuration(scenes);
  let ratio=1;
  if(mode==='shorten'&&opts.targetDuration>0)
    ratio=Math.max(0.3,Math.min(1,opts.targetDuration/Math.max(1,estBefore.estDuration)));
  const proposals=(scenes||[]).map((scene,i)=>{
    if(scene.locked){ return {id:scene.id,index:i+1,before:JSON.parse(JSON.stringify(scene)),
      after:JSON.parse(JSON.stringify(scene)),changed:false,note:'🔒 鎖定段落，唔改'}; }
    const r=rewriteSegmentLocal(scene,mode,{index:i,total:scenes.length,ratio,variant:opts.variant||0});
    return {id:scene.id,index:i+1,before:JSON.parse(JSON.stringify(scene)),after:r.after,
      changed:JSON.stringify(r.after)!==JSON.stringify(scene),note:r.note};
  });
  if(mode==='continue'){ const last=scenes[scenes.length-1]||{seconds:5};
    const hero=(opts.characters&&opts.characters[0]&&opts.characters[0].name)||'主角';
    const next={id:'s'+(scenes.length+1),index:scenes.length+1,seconds:last.seconds||5,start:0,
      beat:'續寫',shotSize:'中景',camera:'推近',cameraEn:'slow push in',speed:'normal',
      action:hero+'面對新變化，之前嘅伏筆開始浮現，故事推向下一場／下一集。',
      dialogue:'原來，真正嘅考驗而家先開始。',subtitle:'原來，真正嘅考驗而家先開始。',
      sfx:'',assetRefs:[],lipSync:true,versions:[]};
    proposals.push({id:next.id,index:next.index,before:null,after:next,changed:true,
      note:'續寫新增一場（可拒絕，唔會自動加入）',isNew:true});
  }
  // enforce locked verbatim restore
  proposals.forEach((pr,i)=>{ const b=scenes[i];
    if(b&&(b.locked||(locks.verbatim&&b.lockedText)))pr.after=JSON.parse(JSON.stringify(b)); });
  const warnings=checkRewriteLocks(scenes,proposals,locks,opts.characters,opts.foreshadows);
  const estAfter=estimateScriptDuration(proposals.map(pr=>pr.after));
  return {proposals,warnings,estBefore,estAfter,ratio};
}
function diffSegment(before,after){
  if(!before)return {isNew:true,changed:true};
  const fields=['action','dialogue','subtitle','seconds'];
  const changedFields=fields.filter(f=>String(before[f]||'')!==String(after[f]||''));
  return {changed:changedFields.length>0,changedFields};
}
function applyRewriteDecisions(scenes,proposals,decisions){
  decisions=decisions||{}; const out=[];
  proposals.forEach(pr=>{ const decision=decisions[pr.id]||(pr.changed?'pending':'reject');
    if(pr.isNew){ if(decision==='accept')out.push(JSON.parse(JSON.stringify(pr.after))); return; }
    out.push(JSON.parse(JSON.stringify(decision==='accept'?pr.after:pr.before))); });
  let t=0; out.forEach((s,i)=>{s.index=i+1;s.start=Math.round(t*10)/10;t+=Number(s.seconds||0);});
  return out;
}
function pushScriptVersion(history,scenes,label){
  const h=Array.isArray(history)?JSON.parse(JSON.stringify(history)):[];
  h.unshift({id:'v'+Date.now()+'-'+h.length,at:new Date().toISOString(),
    label:label||'改寫前自動備份',scenes:JSON.parse(JSON.stringify(scenes||[]))});
  return h.slice(0,20);
}
function restoreScriptVersion(history,versionId){
  const v=(history||[]).find(x=>x.id===versionId);
  return v?JSON.parse(JSON.stringify(v.scenes)):null;
}
function buildRewritePrompt(scenes,mode,opts){
  opts=opts||{}; const locks=opts.locks||{};
  const modeZh=(REWRITE_MODES.find(m=>m.id===mode)||{}).zh||mode;
  return '改寫模式：'+modeZh+
   (opts.targetDuration?'\n目標時長：約 '+opts.targetDuration+' 秒':'')+
   '\n鎖定要求（唔准違反）：'+[
     locks.plot?'保留劇情走向同結局':null,
     locks.characters?'保留角色名同性格：'+((opts.characters||[]).map(c=>c.name).join('、')):null,
     locks.foreshadow?'保留伏筆：'+((opts.foreshadows||[]).map(f=>f.text).join('；')):null,
     locks.verbatim?'標記 locked 嘅段落（經文／原句）一字不改':null
   ].filter(Boolean).join('；')+
   '\n只改寫用戶自己或有權使用嘅劇本；唔好幫手規避版權偵測或洗稿冒充原創。'+
   '\n逐段輸出 JSON：{segments:[{index,action,dialogue,subtitle}]}，段數同原文一樣，locked 段原樣輸出，只輸出 JSON。'+
   '\n原文段落：\n'+scenes.map((s,i)=>(i+1)+'. '+(s.locked?'[LOCKED] ':'')+
     '動作：'+s.action+'｜對白：'+(s.dialogue||'')).join('\n');
}
function parseRewriteResponse(text,scenes){
  const m=String(text||'').match(/\{[\s\S]*\}/); if(!m)throw new Error('AI 回覆唔係 JSON');
  const j=JSON.parse(m[0]); const segs=j.segments||j.scenes||[];
  if(!segs.length)throw new Error('AI 冇回傳改寫段落');
  return scenes.map((scene,i)=>{ const ns=segs.find(x=>x.index===i+1)||segs[i]||{};
    const after=JSON.parse(JSON.stringify(scene));
    if(!scene.locked){ if(ns.action)after.action=ns.action;
      if(ns.dialogue!=null){after.dialogue=ns.dialogue;after.subtitle=ns.subtitle||ns.dialogue;} }
    return {id:scene.id,index:i+1,before:JSON.parse(JSON.stringify(scene)),after,
      changed:JSON.stringify(after)!==JSON.stringify(scene),
      note:scene.locked?'🔒 鎖定段落，AI 改動已還原':'AI 改寫建議，逐段確認先套用'};
  });
}


/* ---------- Multi-language versions (v1.2.0) ---------- */
const LANG_VERSIONS=[
 {code:'yue-HK',zh:'廣東話（香港）',en:'Cantonese (Hong Kong)',ttsLang:'yue-HK',charsPerSec:4,subtitleMax:18,local:true},
 {code:'zh-CN',zh:'普通話（簡體）',en:'Mandarin (Simplified)',ttsLang:'zh-CN',charsPerSec:4.5,subtitleMax:20,local:true},
 {code:'zh-TW',zh:'台灣繁體',en:'Taiwan Traditional',ttsLang:'zh-TW',charsPerSec:4.2,subtitleMax:18,local:true},
 {code:'en',zh:'英文',en:'English',ttsLang:'en-US',charsPerSec:13,subtitleMax:42,local:false}
];
const SIMP_MAP=[['這','这'],['個','个'],['們','们'],['麼','么'],['來','来'],['時','时'],['會','会'],['說','说'],['講','讲'],['聽','听'],['見','见'],['開','开'],['關','关'],['門','门'],['燈','灯'],['愛','爱'],['歡','欢'],['謝','谢'],['請','请'],['讓','让'],['給','给'],['還','还'],['過','过'],['遠','远'],['邊','边'],['裡','里'],['後','后'],['點','点'],['鐘','钟'],['長','长'],['樂','乐'],['書','书'],['話','话'],['語','语'],['國','国'],['灣','湾'],['們','们'],['為','为'],['與','与'],['對','对'],['應','应'],['當','当'],['發','发'],['現','现'],['實','实'],['際','际'],['經','经'],['濟','济'],['產','产'],['業','业'],['務','务'],['員','员'],['師','师'],['學','学'],['習','习'],['問','问'],['題','题'],['答','答'],['寫','写'],['讀','读'],['認','认'],['識','识'],['變','变'],['轉','转'],['運','运'],['動','动'],['畫','画'],['劇','剧'],['場','场'],['鏡','镜'],['頭','头'],['臉','脸'],['聲','声'],['線','线'],['氣','气'],['風','风'],['雲','云'],['雨','雨'],['電','电'],['車','车'],['馬','马'],['魚','鱼'],['鳥','鸟'],['龍','龙'],['鳳','凤'],['龜','龟'],['貓','猫'],['遲','迟'],['緊','紧'],['張','张'],['願','愿'],['燈','灯'],['閃','闪'],['靜','静'],['溫','温'],['暖','暖'],['灣','湾'],['鄰','邻'],['裡','里'],['這','这'],['狗','狗']];
const TW_MAP=[['我哋','我們'],['你哋','你們'],['佢哋','他們'],['佢','他'],['咩','什麼'],['冇','沒有'],['而家','現在'],['鍾意','喜歡'],['多謝','謝謝'],['呢度','這裡'],['嗰度','那裡'],['呢個','這個'],['嗰個','那個'],['真係','真的'],['唔好','不要'],['唔','不'],['係','是'],['嘅','的'],['咗','了'],['睇','看'],['講','說'],['快啲','快一點'],['啲','一點'],['嘢','東西'],['返嚟','回來'],['嚟','來'],['俾','給'],['攞','拿'],['食','吃'],['飲','喝'],['的士','計程車'],['巴士','公車'],['地鐵','捷運'],['雪糕','冰淇淋'],['薯仔','馬鈴薯'],['士多啤梨','草莓'],['菠蘿','鳳梨'],['軟件','軟體'],['網絡','網路'],['質素','品質'],['影片','影片'],['街坊','鄰居'],['屋企','家裡'],['細路','小朋友'],['老豆','爸爸'],['老母','媽媽'],['搞掂','搞定'],['唔該','麻煩'],['幾多','多少'],['邊度','哪裡'],['點解','為什麼'],['點樣','怎麼樣']];
function langPreset(code){ return LANG_VERSIONS.find(l=>l.code===code)||
  {code,zh:code,en:code,ttsLang:code,charsPerSec:4,subtitleMax:20,local:false,custom:true}; }
function localizeText(text,code){
  const t=String(text||''); if(!t)return {text:'',untranslated:false};
  if(code==='yue-HK')return {text:applyWordMap(t,YUE_MAP),untranslated:false};
  if(code==='zh-CN')return {text:applyWordMap(applyWordMap(t,CMN_MAP),SIMP_MAP),untranslated:false};
  if(code==='zh-TW')return {text:applyWordMap(t,TW_MAP),untranslated:false};
  // English / custom languages: honest — needs AI or manual translation
  return {text:'',untranslated:true};
}
function spokenSeconds(text,code){ const preset=langPreset(code);
  const clean=String(text||'').trim(); if(!clean)return 0;
  if(code==='en')return Math.round(clean.split(/\s+/).length/2.5*10)/10;
  return Math.round(countChars(clean)/preset.charsPerSec*10)/10; }
function deriveLanguageLines(scenes,code){
  return (scenes||[]).map((s,i)=>{ const src=s.dialogue||'';
    const loc=localizeText(src,code); const sub=localizeText(s.subtitle||src,code);
    return {sceneId:s.id,index:i+1,sourceDialogue:src,sourceSubtitle:s.subtitle||src,
      dialogue:loc.text,subtitle:sub.text,seconds:Number(s.seconds||0),
      untranslated:!!(src.trim()&&loc.untranslated)}; });
}
function checkLanguageLines(lines,code){
  const preset=langPreset(code); const issues=[];
  (lines||[]).forEach(line=>{
    if(line.untranslated||(line.sourceDialogue&&line.sourceDialogue.trim()&&!line.dialogue.trim()))
      issues.push({index:line.index,type:'untranslated',msg:'第 '+line.index+' 句未翻譯'});
    const subLen=code==='en'?(line.subtitle||'').length:countChars(line.subtitle||'');
    if(subLen>preset.subtitleMax)
      issues.push({index:line.index,type:'subtitle-long',
        msg:'第 '+line.index+' 句字幕過長（'+subLen+'／建議 ≤'+preset.subtitleMax+'），觀眾睇唔切'});
    const spoken=spokenSeconds(line.dialogue,code);
    if(line.seconds&&spoken>line.seconds*1.15)
      issues.push({index:line.index,type:'spoken-long',
        msg:'第 '+line.index+' 句朗讀約 '+spoken+' 秒，長過鏡頭 '+line.seconds+' 秒，會唔同步'});
  });
  return {issues,untranslated:issues.filter(x=>x.type==='untranslated').length,
    warnings:issues.filter(x=>x.type!=='untranslated').length,
    ready:issues.length===0};
}
function languageCues(lines,code){
  // Per-version timeline from narration length — never reuse another version's timing.
  let t=0; const cues=[];
  (lines||[]).forEach(line=>{ const text=(line.subtitle||line.dialogue||'').trim();
    const spoken=spokenSeconds(line.dialogue||text,code);
    const dur=Math.max(1.2,Math.min(Math.max(spoken,line.seconds||0),
      Math.max(line.seconds||0,spoken)));
    if(text)cues.push({index:cues.length+1,start:Math.round(t*10)/10,
      end:Math.round((t+dur)*10)/10,text,dialogue:line.dialogue||''});
    t+=dur; });
  return cues;
}
function buildSrtFromLines(lines,code){
  return languageCues(lines,code).map(c=>c.index+'\n'+fmtSrtTime(c.start)+' --> '+
    fmtSrtTime(c.end)+'\n'+c.text+'\n').join('\n'); }
function buildVttFromLines(lines,code){
  const fmt=sec=>fmtSrtTime(sec).replace(',','.');
  return 'WEBVTT\n\n'+languageCues(lines,code).map(c=>fmt(c.start)+' --> '+fmt(c.end)+
    '\n'+c.text+'\n').join('\n'); }
function buildBilingualSrt(mainLines,subLines,mainCode,subCode){
  const main=languageCues(mainLines,mainCode);
  const subByIndex={}; (subLines||[]).forEach(l=>{subByIndex[l.index]=(l.subtitle||l.dialogue||'').trim();});
  return main.map(c=>{ const sub=subByIndex[c.index]||'';
    return c.index+'\n'+fmtSrtTime(c.start)+' --> '+fmtSrtTime(c.end)+'\n'+c.text+
      (sub&&sub!==c.text?'\n'+sub:'')+'\n'; }).join('\n'); }
function exportFileName(epIndex,code,kind,ext){
  const ep=epIndex?('EP'+String(epIndex).padStart(2,'0')):'FILM';
  const suffix=kind&&kind!=='video'?('-'+kind):'';
  return ep+'_'+code+suffix+'.'+String(ext||'mp4').replace(/^\./,''); }
function languageQcComplete(qc){ return !!(qc&&qc.listened&&qc.sync&&qc.locale); }
function voicesForLang(voices,code){
  const preset=langPreset(code);
  const want=code==='yue-HK'?[/yue/i,/zh[-_]HK/i,/cantonese/i,/粵/]
    :code==='zh-CN'?[/zh[-_]CN/i,/cmn/i,/mandarin/i,/普通話/]
    :code==='zh-TW'?[/zh[-_]TW/i,/taiwan/i,/台灣/]
    :code==='en'?[/^en/i]:[new RegExp('^'+code.split('-')[0],'i')];
  return (voices||[]).filter(v=>want.some(re=>re.test((v.lang||'')+' '+(v.name||''))));
}
function buildLocalizePrompt(scenes,code,opts){
  opts=opts||{}; const preset=langPreset(code);
  return '將以下動畫對白本地化改寫成「'+preset.zh+'」（'+code+'），唔係直譯：用當地自然用字同口音，'+
   '句子長度配合字幕（每句約 ≤'+preset.subtitleMax+' 字）同朗讀時長；保留角色名、劇情同伏筆。'+
   '\n逐句輸出 JSON：{lines:[{index,dialogue,subtitle}]}，句數同原文一樣，只輸出 JSON。'+
   '\n原文（主語言）：\n'+scenes.map((s,i)=>(i+1)+'. '+(s.dialogue||'')).join('\n'); }
function parseLocalizeResponse(text,lines){
  const m=String(text||'').match(/\{[\s\S]*\}/); if(!m)throw new Error('AI 回覆唔係 JSON');
  const j=JSON.parse(m[0]); const arr=j.lines||j.segments||[];
  if(!arr.length)throw new Error('AI 冇回傳翻譯句');
  return lines.map((line,i)=>{ const ns=arr.find(x=>x.index===i+1)||arr[i]||{};
    const out=JSON.parse(JSON.stringify(line));
    if(ns.dialogue!=null){out.dialogue=ns.dialogue;out.subtitle=ns.subtitle||ns.dialogue;
      out.untranslated=!String(ns.dialogue).trim()&&!!line.sourceDialogue.trim();}
    return out; }); }
function languagePackManifest(project){
  const langs=(project.languages&&project.languages.versions)||{};
  const eps=project.kind==='series'&&project.series?project.series.episodes:[null];
  const files=[];
  eps.forEach(ep=>{ Object.keys(langs).forEach(code=>{
    const idx=ep?ep.index:null;
    files.push(exportFileName(idx,code,'video','mp4'));
    files.push(exportFileName(idx,code,'subtitles','srt'));
    files.push(exportFileName(idx,code,'subtitles','vtt'));
    files.push(exportFileName(idx,code,'cover','png'));
    files.push(exportFileName(idx,code,'publish','txt'));
    files.push(exportFileName(idx,code,'script','txt'));
  }); });
  return files;
}


/* ---------- Quick wins v1.2.0: reference pack / cost estimator / publish pack ---------- */
const REF_MODEL_GUIDE=[
{id:'vidu',name:'Vidu（多參考一致）',refs:'角色＋場景＋道具多參考圖（以平台上限為準）',
params:'每鏡上載角色正面圖＋場景圖；提示詞寫清邊張參考做咩；時長逐鏡 4–8 秒；比例跟項目格式'},
{id:'kling',name:'Kling（首尾幀／元素參考）',refs:'首幀＋尾幀，或元素參考圖',
params:'首幀用本鏡關鍵幀、尾幀用下一鏡；運鏡幅度唔好太盡；對口型鏡附對白音檔'},
{id:'jimeng',name:'即夢 Seedance（智能畫布／多參考）',refs:'角色設定圖＋場景圖＋風格參考',
params:'資產定一次全劇復用；先樣片後高清；局部唔滿意只重拍嗰鏡，唔好全片重做'},
{id:'runway',name:'Runway／Luma／Pika',refs:'首幀圖生影片為主',
params:'關鍵幀質素決定成片；提示詞只寫動作同運鏡，唔好重複形容外貌'},
{id:'local',name:'本地 ComfyUI（AnimateDiff／Wan）',refs:'IPAdapter／ControlNet 參考圖（視工作流）',
params:'完全本機唔上傳；固定 seed 同模型版本；硬件要求高，唔夠力先出樣片'}
];
function buildReferencePack(project,assets){
assets=assets||[];
const lines=['《'+(project.title||'未命名')+'》逐鏡參考包（俾 Vidu／Kling／即夢等多參考模式）','',
'用法：先按清單準備參考圖，逐鏡上載對應資產圖，提示詞寫清邊張參考做咩。畫面共用，唔使逐鏡重新形容角色。','',
''];
if(!assets.length)lines.push('（未有資產，去資產庫加角色／場景／道具先）');
assets.forEach(a=>{ const typeZh={character:'角色',scene:'場景',prop:'道具'}[a.type]||a.type;
lines.push('','@'+a.name+'（'+typeZh+'）',
' 外貌／外觀：'+(a.appearance||'（未填）'),
' 服裝／細節：'+(a.outfit||'（未填）'),
a.voice?' 聲線：'+a.voice:'',
' 🔒 鎖定特徵：'+(a.locked||'（未填，建議補）'),
' 參考圖要準備：'+(a.type==='character'
?'正面全身、側面、背面（turnaround）、表情表（開心／驚訝／傷心／堅定）、常用服裝一套'
:a.type==='scene'?'全景一張、唔同時間光線（日／夜）各一張、固定地標位置'
:'正面、側面、俯視各一張，比例同顏色準確'),
' 已有參考圖：'+(a.refImage?'有（本機儲存，匯出時自己附上）':'未有，建議生成／上載'));});
lines.push('','');
(project.scenes||[]).forEach(s=>{ lines.push('鏡 '+s.index+'（'+s.seconds+'s，'+s.shotSize+'，'+s.camera+'）'+
' 參考：'+((s.assetRefs||[]).join(' ')||'（未標 @資產，建議補）')+
(s.frame?'；關鍵幀已生成可做首幀':'；關鍵幀未生成'));});
lines.push('','');
REF_MODEL_GUIDE.forEach(m=>lines.push(m.name+'：參考圖 '+m.refs+'。'+m.params+'。'));
lines.push('','注意：各平台參考圖上限、參數同商用條款以官網為準；唔好上載未授權人像做參考。');
return lines.filter(x=>x!=='').join('\n');
}
const COST_MODELS=[
{id:'local',name:'本地 Agent／ComfyUI',kind:'free',note:'完全本機，電費以外零費用'},
{id:'free-cloud',name:'免費雲端額度（Groq／Cloudflare／OpenRouter 免費層）',kind:'free',note:'免費額度內 0，超出以官網為準'},
{id:'jimeng',name:'即夢 Seedance',kind:'paid',note:'點數／會員制，以官網為準'},
{id:'kling',name:'Kling',kind:'paid',note:'按秒／點數，以官網為準'},
{id:'vidu',name:'Vidu',kind:'paid',note:'點數制，以官網為準'},
{id:'pixverse',name:'PixVerse',kind:'paid',note:'點數制，以官網為準'},
{id:'hailuo',name:'海螺 Hailuo',kind:'paid',note:'點數制，以官網為準'},
{id:'runway',name:'Runway',kind:'paid',note:'點數制，以官網為準'},
{id:'luma',name:'Luma',kind:'paid',note:'點數制，以官網為準'},
{id:'pika',name:'Pika',kind:'paid',note:'點數制，以官網為準'},
{id:'veo',name:'Veo',kind:'paid',note:'按秒收費，以官網為準'}
];
function estimateCostRange(scenes,opts){
opts=opts||{}; const model=COST_MODELS.find(m=>m.id===opts.model)||COST_MODELS[0];
const totalSec=totalSeconds(scenes||[]);
const resMul={'720p':0.7,'1080p':1,'4K':2.2}[opts.resolution||'1080p']||1;
if(model.kind==='free')return {model:model.name,kind:'free',totalSec,shots:(scenes||[]).length,
low:0,high:0,currency:opts.currency||'HK$',
note:'免費路線：費用 0（'+model.note+'）。先用免費樣片確認，先至考慮付費高清。'};
const unitLow=Number(opts.unitLow)||0,unitHigh=Number(opts.unitHigh)||unitLow;
const known=unitLow>0||unitHigh>0;
return {model:model.name,kind:'paid',totalSec,shots:(scenes||[]).length,
low:Math.round(totalSec*resMul*unitLow*100)/100,
high:Math.round(totalSec*resMul*unitHigh*100)/100,
currency:opts.currency||'HK$',known,
note:known?'按你自填每秒單價區間 × 總秒數 × 解像度倍率（720p 0.7／1080p 1／4K 2.2，估算假設）計算；實際收費、點數換算同重拍次數以供應商官網為準，費用由你自己帳戶承擔。'
:'未填單價：本平台唔填假價。去供應商官網查每秒／每點價格，填入區間即刻估算；費用由你自己帳戶承擔。'};
}
const PUBLISH_PLATFORMS=[
{id:'youtube',name:'YouTube／Shorts',cover:'1280×720（橫）／1080×1920（Shorts 直）',titleMax:100,
tags:['AI動畫','動畫短片','廣東話'],note:'字幕檔上載 SRT 做多語言字幕軌；披露 AI 生成（如平台要求）'},
{id:'xiaohongshu',name:'小紅書',cover:'1080×1440（3:4）／1080×1920（直）',titleMax:20,
tags:['AI动画','动画短片','治愈系'],note:'標題短、封面大字；簡體文案用 zh-CN 版'},
{id:'tiktok',name:'TikTok／抖音',cover:'1080×1920（9:16）',titleMax:150,
tags:['#AIanimation','#animation','#fyp'],note:'首 2 秒鈎子；字幕燒入或上載 SRT'},
{id:'reels',name:'Instagram Reels',cover:'1080×1920（9:16），封面安全區避開上下 UI',titleMax:150,
tags:['#AI動畫','#香港創作','#animation'],note:'封面標題唔好貼邊；英文版文案吸海外觀眾'},
{id:'bilibili',name:'Bilibili',cover:'1146×717（16:10）／1920×1080',titleMax:80,
tags:['AI动画','原创动画','治愈'],note:'分集系列用合集功能；簡體標題同簡介'}
];
function buildPublishPack(project){
const langs=(project.languages&&project.languages.versions)||{};
const codes=Object.keys(langs).length?Object.keys(langs):['yue-HK'];
const eps=project.kind==='series'&&project.series?project.series.episodes:[null];
const lines=['《'+(project.title||'未命名')+'》發布包（唔自動上載，自己逐平台上載）',
'梗概：'+(project.idea||''),''];
PUBLISH_PLATFORMS.forEach(pf=>{ lines.push('===== '+pf.name+' =====',
'封面尺寸：'+pf.cover,'標題長度建議：≤'+pf.titleMax+' 字','備註：'+pf.note);
eps.forEach(ep=>{ codes.forEach(code=>{
const ver=langs[code]; const data=ver&&ver.episodes&&ver.episodes[ep?ep.id:'single'];
const title=(data&&data.title)||(ep?ep.title:project.title)||'';
const cover=(data&&data.coverTitle)||project.title||'';
lines.push('',
' 標題：'+title.slice(0,pf.titleMax),
' 封面標題：'+cover,
' 描述：'+((data&&data.publishCopy)||(ep?ep.synopsis:project.idea)||''),
' 標籤：'+pf.tags.join(' '),
' 影片檔：'+exportFileName(ep?ep.index:null,code,'video','mp4')+
'；字幕檔：'+exportFileName(ep?ep.index:null,code,'subtitles','srt'));});});
lines.push('');});
lines.push('發布前檢查：商用授權、水印、音樂授權、兒童內容政策、AI 生成披露、語言 QC 打勾。唔好俾帳號密碼任何平台以外嘅人。');
return lines.join('\n');
}


/* ---------- Storyboard & character design centres (v1.2.0) ---------- */
const SHOT_SIZES=['大遠景','遠景','全景','中景','中近景','近景','特寫','大特寫'];
const CAMERA_ANGLES=['平視','高角度俯拍','低角度仰拍','鳥瞰','荷蘭角','過肩鏡頭','主觀鏡頭'];
const FOCAL_FEELS=['廣角（空間感強）','標準（自然）','中長焦（壓縮空間）','長焦（背景虛化）'];
const COMPOSITIONS=['三分法','引導線','框架構圖','留白','對稱','對角線','前景遮擋','中心構圖'];
const LIGHTINGS=['清晨暖光','正午明亮','黃昏金光','夜景霓虹','陰天柔光','逆光剪影','室內暖燈','高對比戲劇光'];
const COLOR_TONES={warm:'#f2a65a',calm:'#7fb3d5',sad:'#5a6b8a',tense:'#b3261e',joy:'#ffd93d',night:'#2b2b4f',nature:'#7bc47f',neutral:'#b8b3d9'};
function sceneEmotion(s){ if(s.emotion)return clamp(Number(s.emotion),1,10);
  const text=(s.action||'')+(s.dialogue||'');
  if(/高潮|爆發|決戰|！|!/.test(text))return 9;
  if(/懸念|緊張|危險|難題/.test(text))return 7;
  if(/溫暖|笑|開心|完成/.test(text))return 6;
  if(/傷心|離別|雨/.test(text))return 4;
  return 5; }
function rhythmData(scenes){
  let acc=0; const points=(scenes||[]).map((s,i)=>{ const sec=Number(s.seconds||0);
    const pt={index:i+1,seconds:sec,emotion:sceneEmotion(s),start:Math.round(acc*10)/10};
    acc+=sec; return pt; });
  const flags=[];
  points.forEach(pt=>{ if(pt.seconds>=10&&pt.emotion<=4)
    flags.push({index:pt.index,type:'boring',msg:'第 '+pt.index+' 鏡長 '+pt.seconds+' 秒但情緒低，可能太悶，考慮拆鏡或加反應鏡'}); });
  for(let i=0;i+2<points.length;i++){ if(points.slice(i,i+3).every(p=>p.seconds<1.5))
    flags.push({index:points[i].index,type:'fast',msg:'第 '+points[i].index+'–'+points[i+2].index+' 鏡連續好短，可能太急，觀眾跟唔切'}); }
  let lowRun=0; points.forEach(pt=>{ lowRun=pt.emotion<=4?lowRun+1:0;
    if(lowRun===3)flags.push({index:pt.index,type:'boring',msg:'連續 3 鏡情緒偏低（至第 '+pt.index+' 鏡），節奏可能拖，考慮加鈎子或轉折'}); });
  return {points,flags,total:Math.round(acc*10)/10,
    avgEmotion:points.length?Math.round(points.reduce((a,p)=>a+p.emotion,0)/points.length*10)/10:0};
}
function colorScript(scenes){
  return (scenes||[]).map((s,i)=>{ const tone=s.colorTone||
    (/夜|暗/.test(s.action||'')?'night':/緊張|危險/.test(s.action||'')?'tense':
     /開心|笑/.test((s.action||'')+(s.dialogue||''))?'joy':
     /傷心|雨/.test(s.action||'')?'sad':'warm');
    return {index:i+1,tone,color:COLOR_TONES[tone]||COLOR_TONES.neutral,
      lighting:s.lighting||'清晨暖光'}; });
}
function continuityRules(scenes){
  const issues=[]; const list=scenes||[];
  for(let i=1;i<list.length;i++){ const a=list[i-1],b=list[i];
    if(a.screenDirection&&b.screenDirection&&a.screenDirection!==b.screenDirection&&
       a.screenDirection!=='center'&&b.screenDirection!=='center'&&b.beat!=='建立鏡')
      issues.push({index:b.index,type:'axis180',
        msg:'第 '+a.index+'→'+b.index+' 鏡角色左右方向反轉，可能越過 180 度軸線，觀眾會混亂；加建立鏡或改方向'});
    if(a.eyeline&&b.eyeline&&a.eyeline===b.eyeline&&a.dialogue&&b.dialogue)
      issues.push({index:b.index,type:'eyeline',
        msg:'第 '+a.index+'、'+b.index+' 鏡對話視線同方向，唔似望住對方，檢查視線匹配'});
    if(a.propState&&b.propState&&a.propState!==b.propState&&!/拎|放|交|跌|開|關/.test(b.action||''))
      issues.push({index:b.index,type:'prop',
        msg:'第 '+b.index+' 鏡道具狀態由「'+a.propState+'」變「'+b.propState+'」但動作冇交代，補一鏡或改狀態'});
    const sceneA=(a.assetRefs||[]).filter(r=>r.startsWith('@'));
    const sceneB=(b.assetRefs||[]).filter(r=>r.startsWith('@'));
    if(sceneA.length&&sceneB.length&&!sceneB.some(r=>sceneA.includes(r))&&
       !/轉場|去到|到達|離開|cut|fade/i.test(b.action||''))
      issues.push({index:b.index,type:'scene-jump',
        msg:'第 '+b.index+' 鏡場景資產全換但冇轉場交代，考慮加轉場鏡或建立鏡'});
    if(a.costumeNote&&b.costumeNote&&a.costumeNote!==b.costumeNote&&
       !/換衫|換裝|著上|除低/.test(b.action||''))
      issues.push({index:b.index,type:'costume',
        msg:'第 '+b.index+' 鏡服裝由「'+a.costumeNote+'」變「'+b.costumeNote+'」但冇換裝交代'});
  }
  if(!issues.length)issues.push({index:0,type:'ok',msg:'分鏡連續性檢查通過：軸線、視線、道具、服裝同場景銜接未見衝突。'});
  return issues;
}
function storyboardSuggestions(scenes){
  const list=scenes||[]; const out=[];
  if(list.length&&!['大遠景','遠景','全景'].includes(list[0].shotSize))
    out.push({type:'establishing',insertAfter:0,title:'開場建立鏡',
      reason:'第一鏡唔係全景，觀眾未清楚地點同人物關係',
      scene:{beat:'建立鏡',shotSize:'全景',camera:'橫移',cameraEn:'gentle pan',seconds:3,
        action:'建立鏡：交代地點、時間同主角位置',dialogue:'',subtitle:''}});
  list.forEach((s,i)=>{ if(countChars(s.dialogue||'')>30)
      out.push({type:'reaction',insertAfter:i+1,title:'反應鏡',
        reason:'第 '+s.index+' 鏡對白長，加聽者反應鏡唔會悶',
        scene:{beat:'反應鏡',shotSize:'近景',camera:'固定',cameraEn:'static',seconds:2,
          action:'反應鏡：聽者表情變化，唔講嘢',dialogue:'',subtitle:''}});
    const next=list[i+1];
    if(next&&(s.assetRefs||[]).length&&(next.assetRefs||[]).length&&
       !next.assetRefs.some(r=>s.assetRefs.includes(r)))
      out.push({type:'transition',insertAfter:i+1,title:'轉場鏡',
        reason:'第 '+s.index+'→'+next.index+' 鏡換場景，加轉場交代時間地點',
        scene:{beat:'轉場鏡',shotSize:'遠景',camera:'拉遠',cameraEn:'slow pull back',seconds:2,
          action:'轉場鏡：由上一場景過渡去下一場景',dialogue:'',subtitle:''}});
    if(i===Math.floor(list.length/2)&&list.length>=6)
      out.push({type:'insert',insertAfter:i+1,title:'插入特寫',
        reason:'中段加道具／手部特寫，強調關鍵資訊',
        scene:{beat:'插入特寫',shotSize:'特寫',camera:'推近',cameraEn:'slow push in',seconds:2,
          action:'插入特寫：關鍵道具或手部動作',dialogue:'',subtitle:''}});
  });
  return out;
}
function applyStoryboardSuggestion(scenes,suggestion){
  const out=JSON.parse(JSON.stringify(scenes||[]));
  const tpl=suggestion.scene||{};
  const scene=Object.assign({id:'s'+Date.now(),index:0,start:0,speed:'normal',sfx:'',
    assetRefs:[],lipSync:false,versions:[]},tpl);
  out.splice(clamp(suggestion.insertAfter||0,0,out.length),0,scene);
  let t=0; out.forEach((s,i)=>{s.index=i+1;s.start=Math.round(t*10)/10;t+=Number(s.seconds||0);});
  return out;
}
function moveShot(scenes,i,dir){ const j=i+dir; if(j<0||j>=scenes.length)return scenes;
  const out=JSON.parse(JSON.stringify(scenes)); [out[i],out[j]]=[out[j],out[i]];
  let t=0; out.forEach((s,k)=>{s.index=k+1;s.start=Math.round(t*10)/10;t+=Number(s.seconds||0);});
  return out; }
const CHARACTER_SPEC_FIELDS=[
 {key:'age',zh:'年齡'},{key:'body',zh:'身形'},{key:'hairStyle',zh:'髮型'},
 {key:'hairColor',zh:'髮色'},{key:'eyeColor',zh:'瞳色'},{key:'signature',zh:'標誌特徵'},
 {key:'outfitLayers',zh:'服裝層次'},{key:'palette',zh:'配色板'},{key:'silhouette',zh:'剪影特徵'},
 {key:'appearance',zh:'外貌'},{key:'outfit',zh:'服裝'},{key:'locked',zh:'鎖定特徵'}];
function characterSpecScore(char){
  char=char||{}; const filled=CHARACTER_SPEC_FIELDS.filter(f=>String(char[f.key]||'').trim());
  const missing=CHARACTER_SPEC_FIELDS.filter(f=>!String(char[f.key]||'').trim()).map(f=>f.zh);
  return {score:Math.round(filled.length/CHARACTER_SPEC_FIELDS.length*100),
    filled:filled.length,total:CHARACTER_SPEC_FIELDS.length,missing};
}
function silhouetteCheck(char){
  char=char||{}; let score=0; const tips=[];
  if(char.signature){score+=35;}else tips.push('加一個標誌特徵（帽／圍巾／髮型／道具），遠鏡都認到');
  if(char.hairStyle){score+=25;}else tips.push('寫清髮型，剪影辨識靠髮型');
  if(char.palette){score+=20;}else tips.push('定配色板，主色唔好同背景撞');
  if(char.silhouette){score+=20;}else tips.push('寫剪影特徵（高瘦／圓潤／大頭比例等）');
  return {score,tips,level:score>=80?'辨識度高':score>=50?'中等，補埋標誌特徵':'辨識度低，遠鏡易同其他角色混淆'};
}
function childSafetyCheck(char,audience){
  const warnings=[]; const age=Number(char&&char.age);
  const isChild=(age&&age<18)||audience==='kids';
  const outfit=String((char&&char.outfit)||'')+String((char&&char.outfitLayers)||'');
  if(isChild&&/性感|低胸|短裙|泳裝|緊身|露/.test(outfit))
    warnings.push('兒童角色服裝要年齡合適、唔性感化，請改日常／運動／校服類服裝。');
  if(isChild)warnings.push('兒童角色安全：唔好用真兒童相片做參考圖公開分享；年齡、學校等個人資料唔好寫入公開文案。');
  return warnings;
}
function characterPromptPack(char,styleId){
  const st=styleById(styleId); char=char||{};
  const base=[char.name,char.age?char.age+'歲':'',char.body,char.hairStyle,char.hairColor,
    char.eyeColor?char.eyeColor+'眼睛':'',char.signature,char.outfit,char.outfitLayers,
    char.palette?'palette: '+char.palette:'',char.locked].filter(Boolean).join(', ');
  const mk=(en,zh)=>({en:st.prompt+'. Character: '+base+'. '+en+
      ' Consistent design, no text, no watermark.',zh:st.zh+'風格，角色：'+base+'。'+zh});
  return {
   turnaround:mk('Character turnaround sheet: front, side and back views in a row, same outfit, plain background.',
     '三視 turnaround：正面、側面、背面一排，同一服裝，淨色背景。'),
   expressions:mk('Expression sheet: happy, surprised, sad, angry, thinking, determined, shy — same face.',
     '表情表：開心、驚訝、傷心、嬲、諗緊嘢、堅定、害羞，同一張臉。'),
   poses:mk('Pose sheet: standing, walking, running, waving, sitting, pointing, hugging.',
     '動作姿勢表：企、行、跑、揮手、坐、指向、擁抱。'),
   outfits:{daily:mk('Daily outfit variant.','日常服裝變體。'),
     battle:mk('Action / adventure outfit variant, age-appropriate.','冒險／戰鬥服裝變體，年齡合適。'),
     festival:mk('Festival outfit variant.','節日服裝變體。'),
     ageChange:mk('Age-change variant: younger and older versions, same signature features.',
       '年齡變化變體：年輕版同年長版，保留標誌特徵。')}
  };
}
function consistencyChecklist(scene){
  const c=(scene&&scene.consistency)||{};
  const items=[['hair','髮型冇走樣'],['outfit','服裝一致'],['palette','配色一致'],['signature','標誌物齊全']];
  return {items:items.map(([key,zh])=>({key,zh,done:!!c[key]})),
    done:items.filter(([key])=>c[key]).length,total:items.length};
}


/* ---------- Consistency guard system (v1.2.0) ---------- */
function defaultStyleRecipe(project){
  const st=styleById(project&&project.style);
  return {style:st.id,styleName:st.zh,line:'清晰線條',shading:'賽璐璐上色加柔和漸層',
    proportions:'成人比例（兒童角色按年齡）',lighting:'柔和電影光',palette:st.palette.join(' '),
    negative:st.neg,seed:(project&&project.seed)||42,model:'',modelVersion:''};
}
function freezeStyleBible(project,recipe){
  const prev=project.styleBible;
  const bible={version:prev?prev.version+1:1,frozen:true,
    frozenAt:new Date().toISOString(),
    recipe:Object.assign(defaultStyleRecipe(project),recipe||{}),
    history:prev?[...(prev.history||[]),{version:prev.version,recipe:prev.recipe,
      frozenAt:prev.frozenAt}]:[]};
  return bible;
}
function styleRecipeText(bible){
  if(!bible||!bible.recipe)return '';
  const r=bible.recipe;
  return 'FROZEN STYLE BIBLE v'+bible.version+': style '+r.styleName+
   ', line: '+r.line+', shading: '+r.shading+', proportions: '+r.proportions+
   ', lighting: '+r.lighting+', palette: '+r.palette+
   (r.seed!==''&&r.seed!=null?', seed '+r.seed:'')+
   (r.model?', model '+r.model+(r.modelVersion?' '+r.modelVersion:''):'')+
   '. Do not deviate from this recipe in any shot.';
}
function characterAnchors(char){
  char=char||{}; const anchors=[];
  const push=(label,val)=>{ if(val&&anchors.length<5)anchors.push(label+'：'+val); };
  push('髮型',char.hairStyle||char.appearance);
  push('瞳色',char.eyeColor);
  push('標誌',char.signature||char.locked);
  push('服裝主色',char.palette||char.outfit);
  push('剪影',char.silhouette||char.body);
  if(Array.isArray(char.anchors))char.anchors.forEach(a=>{
    if(a&&anchors.length<5&&!anchors.includes(a))anchors.push(a); });
  return anchors.slice(0,5);
}
function anchorText(characters){
  return (characters||[]).map(c=>c.name+' identity anchors (never change): '+
    characterAnchors(c).join('; ')).join(' | ');
}
function checkModelSwitch(prevModel,newModel,prevVersion,newVersion){
  if(!prevModel||!newModel||(prevModel===newModel&&(!newVersion||prevVersion===newVersion)))
    return {warn:false,msg:'同一模型同一版本，一致性風險最低。'};
  return {warn:true,
    msg:'⚠️ 轉模型／版本（'+prevModel+' '+(prevVersion||'')+' → '+newModel+' '+(newVersion||'')+
    '）一致性風險上升：畫風、臉型、配色都可能漂移。建議先做一鏡對照測試鏡，同黃金參考集並排比較，合格先批量生成；唔好中途成集轉模型。',
    testShot:'對照測試鏡：用第一集代表鏡同一個提示詞＋參考圖喺新模型生成一次，逐項 QC（臉型／髮型／服裝／配色／畫風／比例）合格先用。'};
}
function selectGoldenReferences(episodes){
  const eps=episodes||[]; if(!eps.length)return [];
  const first=eps[0]; const scenes=first.scenes||[];
  if(!scenes.length)return [{episode:1,sceneIndex:0,label:'第一集定版後抽代表鏡'}];
  const picks=[0,Math.floor(scenes.length/2),scenes.length-1];
  const closeup=scenes.findIndex(s=>/近景|特寫/.test(s.shotSize||''));
  if(closeup>=0&&!picks.includes(closeup))picks.push(closeup);
  return [...new Set(picks)].map(i=>({episode:1,sceneIndex:scenes[i].index,
    frame:scenes[i].frame||'',action:scenes[i].action||'',
    label:'黃金參考 · EP01 鏡 '+scenes[i].index}));
}
const QC_ITEMS=[['face','臉型'],['hair','髮型'],['outfit','服裝'],['palette','配色'],
 ['style','畫風'],['proportions','比例']];
function scoreShotQC(qc){
  qc=qc||{}; const values={pass:2,minor:1,retake:0};
  const scored=QC_ITEMS.filter(([k])=>qc[k] in values);
  if(!scored.length)return {score:null,needsRetake:false,scored:0,
    label:'未評分'};
  const raw=scored.reduce((a,[k])=>a+values[qc[k]],0);
  const score=Math.round(raw/(scored.length*2)*100);
  const needsRetake=scored.some(([k])=>qc[k]==='retake')||score<70;
  return {score,needsRetake,scored:scored.length,
    label:score>=90?'優秀':score>=70?'合格（輕微偏差可接受）':'低分，入重拍佇列'};
}
function fixPromptForShot(scene,characters,bible){
  return 'Retake with stronger identity lock. '+anchorText(characters)+
   (bible?' '+styleRecipeText(bible):'')+
   ' Attach character turnaround + expression reference images. Reduce camera movement amplitude, '+
   'avoid extreme close-up, keep outfit main colour and hairstyle identical to golden reference. '+
   'Shot action: '+(scene.action||'');
}
function retakeQueue(scenes,characters,bible){
  return (scenes||[]).map(s=>({scene:s,qc:scoreShotQC(s.driftQc)}))
    .filter(x=>x.qc.needsRetake)
    .map(x=>({index:x.scene.index,score:x.qc.score,
      fixPrompt:fixPromptForShot(x.scene,characters,bible),
      advice:'加強錨點提示詞＋加參考圖＋降運鏡幅度，先重拍關鍵幀合格先出影片'}));
}
function consistencyDashboard(project){
  const eps=project.kind==='series'&&project.series?project.series.episodes:
    [{index:1,title:project.title,scenes:project.scenes||[]}];
  const perEpisode=eps.map(ep=>{ const scores=(ep.scenes||[])
      .map(s=>scoreShotQC(s.driftQc)).filter(x=>x.score!=null);
    return {episode:ep.index,title:ep.title,
      avg:scores.length?Math.round(scores.reduce((a,x)=>a+x.score,0)/scores.length):null,
      scored:scores.length,retakes:scores.filter(x=>x.needsRetake).length}; });
  const itemTotals={}; QC_ITEMS.forEach(([k])=>itemTotals[k]={minor:0,retake:0});
  eps.forEach(ep=>(ep.scenes||[]).forEach(s=>{ QC_ITEMS.forEach(([k])=>{
    const v=s.driftQc&&s.driftQc[k]; if(v==='minor')itemTotals[k].minor++;
    if(v==='retake')itemTotals[k].retake++; }); }));
  const worstItem=Object.entries(itemTotals)
    .sort((a,b)=>(b[1].retake*2+b[1].minor)-(a[1].retake*2+a[1].minor))[0];
  return {perEpisode,itemTotals,
    worstItem:worstItem&&(worstItem[1].retake||worstItem[1].minor)?
      {key:worstItem[0],zh:(QC_ITEMS.find(x=>x[0]===worstItem[0])||[])[1],
       ...worstItem[1]}:null,
    honestNote:'誠實講：生成模型唔保證 100% 唔漂移。本系統做預防（凍結配方＋錨點＋參考圖）、偵測（逐鏡 QC）同重拍閉環，唔承諾零漂移。'};
}
const GENERATION_STRATEGY=[
 '先關鍵幀後影片：關鍵幀 QC 合格先出影片，唔好直接文生影片全集',
 '首尾幀鎖定：本鏡關鍵幀做首幀、下一鏡做尾幀，轉場同角色都穩啲',
 '大特寫減少：臉部大特寫最易漂移，重要對白用中近景代替',
 '複雜動作拆鏡：一個鏡頭一個主要動作，唔好同時轉身＋揮手＋跑',
 '同一場景批量同批生成：同一模型、同一版本、同一 seed 範圍一次過出',
 '全系列同一模型同一版本；轉模型先做對照測試鏡',
 '本地 ComfyUI 進階：LoRA 鎖角色、IP-Adapter 餵參考圖、ControlNet 鎖姿勢／構圖（留意模型授權同硬件）'
];


/* ---------- ComfyUI deep integration (v1.2.0) ----------
   Honest architecture: this website cannot embed ComfyUI itself.
   It connects to the user's own ComfyUI service (localhost:8188 or LAN PC). */
const COMFY_WORKFLOWS=[
 {id:'keyframe',zh:'關鍵幀生圖',en:'Keyframe image',vram:'6GB+ VRAM（SDXL）／4GB（SD1.5）',
  nodes:['CheckpointLoaderSimple','CLIPTextEncode','KSampler','VAEDecode','SaveImage'],
  models:['用戶自己嘅 checkpoint（唔捆綁模型檔）'],license:'ComfyUI GPL-3.0；模型授權以模型頁為準'},
 {id:'ipadapter',zh:'角色一致 IP-Adapter＋參考圖',en:'Character consistency IP-Adapter',vram:'8GB+ VRAM',
  nodes:['IPAdapterUnifiedLoader','IPAdapter','LoadImage','KSampler'],
  models:['IP-Adapter 模型＋CLIP Vision（用戶自備）'],license:'ComfyUI GPL-3.0；IP-Adapter 授權以原項目為準'},
 {id:'controlnet-pose',zh:'姿勢控制 ControlNet OpenPose',en:'Pose ControlNet',vram:'8GB+ VRAM',
  nodes:['ControlNetLoader','OpenposePreprocessor','ControlNetApplyAdvanced'],
  models:['ControlNet OpenPose 模型（用戶自備）'],license:'ComfyUI GPL-3.0；ControlNet 模型授權以原項目為準'},
 {id:'style-lora',zh:'畫風 LoRA',en:'Style LoRA',vram:'6GB+ VRAM',
  nodes:['LoraLoader','CLIPTextEncode','KSampler'],
  models:['用戶自己訓練／下載嘅 LoRA（留意授權）'],license:'LoRA 授權逐個查；唔好用未授權角色 LoRA 商用'},
 {id:'img2vid-wan',zh:'圖生影片 Wan',en:'Image-to-video Wan',vram:'12GB+ VRAM（量化版較低，速度慢）',
  nodes:['WanImageToVideo','KSampler','VAEDecode','SaveAnimatedWEBP'],
  models:['Wan 模型（用戶自備，檔案大）'],license:'Wan Apache-2.0；ComfyUI GPL-3.0'},
 {id:'animatediff',zh:'動畫插幀 AnimateDiff',en:'AnimateDiff',vram:'8GB+ VRAM',
  nodes:['ADE_AnimateDiffLoaderWithContext','KSampler','VHS_VideoCombine'],
  models:['AnimateDiff motion module（用戶自備）'],license:'AnimateDiff Apache-2.0；ComfyUI GPL-3.0'},
 {id:'interpolate',zh:'補幀',en:'Frame interpolation',vram:'6GB+ VRAM',
  nodes:['RIFE VFI / FILM VFI（自訂節點）'],models:['RIFE／FILM 模型（用戶自備）'],
  license:'節點同模型授權以原項目為準'},
 {id:'upscale',zh:'超解像',en:'Upscale',vram:'6GB+ VRAM',
  nodes:['UpscaleModelLoader','ImageUpscaleWithModel'],
  models:['Real-ESRGAN 等放大模型（用戶自備）'],license:'模型授權以原項目為準'},
 {id:'inpaint',zh:'局部重繪 Inpaint',en:'Inpainting',vram:'6GB+ VRAM',
  nodes:['LoadImage','VAEEncodeForInpaint','KSampler'],
  models:['Inpainting checkpoint（用戶自備）'],license:'模型授權以原項目為準'},
 {id:'rembg',zh:'去背',en:'Background removal',vram:'4GB+ VRAM／CPU 可行',
  nodes:['RMBG / BRIA_RMBG（自訂節點）'],models:['去背模型（用戶自備）'],
  license:'模型授權以原項目為準，商用前查清'}
];
function comfyWorkflowTemplate(id){
  const meta=COMFY_WORKFLOWS.find(w=>w.id===id)||COMFY_WORKFLOWS[0];
  // API-format workflow JSON skeleton with placeholders the platform fills.
  const wf={
   '1':{class_type:'CheckpointLoaderSimple',inputs:{ckpt_name:'{{checkpoint}}'}},
   '2':{class_type:'CLIPTextEncode',inputs:{text:'{{prompt}}',clip:['1',1]}},
   '3':{class_type:'CLIPTextEncode',inputs:{text:'{{negative}}',clip:['1',1]}},
   '4':{class_type:'EmptyLatentImage',inputs:{width:'{{width}}',height:'{{height}}',batch_size:1}},
   '5':{class_type:'KSampler',inputs:{seed:'{{seed}}',steps:24,cfg:7,
     sampler_name:'euler',scheduler:'normal',denoise:1,
     model:['1',0],positive:['2',0],negative:['3',0],latent_image:['4',0]}},
   '6':{class_type:'VAEDecode',inputs:{samples:['5',0],vae:['1',2]}},
   '7':{class_type:'SaveImage',inputs:{filename_prefix:'anistage_{{shot}}',images:['6',0]}}
  };
  if(id==='ipadapter'){ wf['8']={class_type:'IPAdapterUnifiedLoader',
      inputs:{model:['1',0],preset:'PLUS (high strength)'}};
    wf['9']={class_type:'LoadImage',inputs:{image:'{{reference_image}}'}};
    wf['10']={class_type:'IPAdapter',inputs:{model:['8',0],ipadapter:['8',1],
      image:['9',0],weight:'{{ipadapter_weight}}',start_at:0,end_at:1}};
    wf['5'].inputs.model=['10',0]; }
  if(id==='style-lora'){ wf['8']={class_type:'LoraLoader',
    inputs:{model:['1',0],clip:['1',1],lora_name:'{{lora}}',
      strength_model:'{{lora_weight}}',strength_clip:'{{lora_weight}}'}};
    wf['5'].inputs.model=['8',0]; wf['2'].inputs.clip=['8',1]; wf['3'].inputs.clip=['8',1]; }
  if(id==='controlnet-pose'){ wf['8']={class_type:'ControlNetLoader',
      inputs:{control_net_name:'{{controlnet}}'}};
    wf['9']={class_type:'LoadImage',inputs:{image:'{{pose_image}}'}};
    wf['10']={class_type:'ControlNetApplyAdvanced',inputs:{positive:['2',0],negative:['3',0],
      control_net:['8',0],image:['9',0],strength:0.8,start_percent:0,end_percent:1}};
    wf['5'].inputs.positive=['10',0]; wf['5'].inputs.negative=['10',1]; }
  if(id==='inpaint'){ wf['8']={class_type:'LoadImage',inputs:{image:'{{reference_image}}'}};
    wf['9']={class_type:'VAEEncodeForInpaint',inputs:{pixels:['8',0],vae:['1',2],
      mask:['8',1],grow_mask_by:6}};
    wf['5'].inputs.latent_image=['9',0]; wf['5'].inputs.denoise=0.75; }
  if(['img2vid-wan','animatediff','interpolate','upscale','rembg'].includes(id)){
    wf['_note']={class_type:'AniStageNote',inputs:{text:
      meta.zh+'：呢個係參數骨架，實際節點名視乎你 ComfyUI 版本同自訂節點包；'+
      '喺自己 ComfyUI 匯入後按提示換節點／模型，唔好直接當成保證可跑。所需節點：'+
      meta.nodes.join('、')}};
  }
  return {id:meta.id,name:meta.zh,meta,workflow:wf};
}
function fillComfyWorkflow(template,params){
  params=params||{};
  const defaults={checkpoint:'model.safetensors',prompt:'',negative:'',width:1024,height:1024,
    seed:42,shot:'shot',reference_image:'reference.png',pose_image:'pose.png',
    ipadapter_weight:0.8,lora:'style.safetensors',lora_weight:0.8,
    controlnet:'controlnet-openpose.safetensors'};
  const values=Object.assign({},defaults,params);
  let text=JSON.stringify(template.workflow||template);
  Object.keys(values).forEach(k=>{
    text=text.split('{{'+k+'}}').join(String(values[k]).replace(/"/g,'\\"')); });
  // numeric placeholders that were quoted become numbers where appropriate
  const parsed=JSON.parse(text);
  const numericKeys=['width','height','seed','weight','strength_model','strength_clip'];
  Object.values(parsed).forEach(node=>{ if(!node||!node.inputs)return;
    Object.keys(node.inputs).forEach(k=>{ if(numericKeys.includes(k)&&
      typeof node.inputs[k]==='string'&&node.inputs[k]!==''&&!isNaN(Number(node.inputs[k])))
      node.inputs[k]=Number(node.inputs[k]); }); });
  return parsed;
}
function comfyParamsFromProject(project,scene,assets){
  const pr=shotPrompt(project,scene,assets||[]);
  const bible=project.styleBible&&project.styleBible.frozen?project.styleBible.recipe:{};
  const fmt=FORMATS[project.ratio]||FORMATS['16:9'];
  return {prompt:pr.image,negative:pr.negative,seed:Number(bible.seed)||42,
    width:fmt.w,height:fmt.h,shot:'EP_shot'+scene.index,
    ipadapter_weight:0.8,lora_weight:0.8,
    reference_image:'anistage-reference.png'};
}
const COMFY_SUSPICIOUS=['exec','eval','subprocess','os.system','shell','download','http://','https://',
 'api_key','password','token','webhook','curl','wget','powershell','rm -rf'];
function inspectComfyWorkflow(jsonText){
  const warnings=[]; let parsed=null;
  try{ parsed=typeof jsonText==='string'?JSON.parse(jsonText):jsonText; }
  catch(e){ return {ok:false,warnings:['JSON 格式唔啱，唔會匯入。'],nodes:[]}; }
  const text=JSON.stringify(parsed).toLowerCase();
  COMFY_SUSPICIOUS.forEach(k=>{ if(text.includes(k))
    warnings.push('發現可疑字眼「'+k+'」：可能涉及外部連線／執行程式，請喺自己 ComfyUI 逐個節點檢查先匯入。'); });
  const nodes=Object.values(parsed).map(n=>n&&n.class_type).filter(Boolean);
  const unknown=nodes.filter(n=>!/^[A-Za-z0-9_]+$/.test(n));
  if(unknown.length)warnings.push('有節點名稱格式異常：'+unknown.join('、'));
  return {ok:warnings.length===0,warnings,nodes,
    note:'本平台唔會執行你貼上嘅任意程式碼；工作流只會送去你自己填嘅 ComfyUI 位址執行。'};
}
function comfyQueueReducer(state,action){
  state=state||{jobs:[]}; const jobs=JSON.parse(JSON.stringify(state.jobs||[]));
  const find=id=>jobs.find(j=>j.id===id);
  switch(action.type){
   case 'enqueue': jobs.push({id:action.id,shotIndex:action.shotIndex,
     workflowId:action.workflowId,status:'queued',promptId:null,error:'',retries:0}); break;
   case 'submitted': {const j=find(action.id); if(j){j.status='running';j.promptId=action.promptId||null;} break;}
   case 'done': {const j=find(action.id); if(j){j.status='done';j.image=action.image||'';} break;}
   case 'failed': {const j=find(action.id); if(j){j.status='failed';j.error=action.error||'失敗';} break;}
   case 'retry': {const j=find(action.id); if(j&&j.status==='failed'){
     j.status='queued';j.error='';j.retries=(j.retries||0)+1;} break;}
   case 'cancel': {const j=find(action.id); if(j&&['queued','running'].includes(j.status))
     j.status='cancelled'; break;}
   case 'clear-done': return {jobs:jobs.filter(j=>j.status!=='done')};
  }
  return {jobs};
}
function parseComfySystemStats(json){
  if(!json||typeof json!=='object')return {ok:false,error:'回覆格式唔啱'};
  const sys=json.system||{}; const devices=json.devices||[];
  const gpu=devices[0]||{};
  return {ok:true,os:sys.os||'',python:sys.python_version||'',
    gpuName:gpu.name||'未報告',vramTotal:gpu.vram_total||0,vramFree:gpu.vram_free||0,
    vramFreeGB:gpu.vram_free?Math.round(gpu.vram_free/1073741824*10)/10:null};
}
function comfyConnectionError(err,base){
  return '連唔到 ComfyUI（'+base+'）：'+(err&&err.message?err.message:err)+
   '。檢查：ComfyUI 開咗未、位址埠號啱唔啱、啟動有冇加 --enable-cors-header、防火牆有冇擋。'+
   '連唔到唔會假裝成功；你可以匯出交接包／工作流 JSON，喺自己 ComfyUI 手動執行。';
}


/* ---------- ComfyUI 傻瓜模式：講要求，系統處理 ---------- */
const COMFY_PRESETS=[
 {id:'preset-consistent',zh:'角色一致生圖',desc:'用參考圖鎖住角色外貌，唔使識節點',workflowId:'ipadapter'},
 {id:'preset-img2vid',zh:'圖生影片',desc:'關鍵幀變郁動畫面',workflowId:'img2vid-wan'},
 {id:'preset-polish',zh:'補幀超解像',desc:'畫面更順更清',workflowId:'interpolate'},
 {id:'preset-keyframe',zh:'一鍵關鍵幀',desc:'按劇本同畫風自動生圖',workflowId:'keyframe'},
 {id:'preset-pose',zh:'指定動作姿勢',desc:'行路、揮手等動作跟參考姿勢',workflowId:'controlnet-pose'}
];
function comfyPickWorkflow(request,opts){
 opts=opts||{}; const r=String(request||'');
 const hasRef=!!opts.hasReference;
 if(/補幀|唔順|卡頓|interpolat/i.test(r))return {workflowId:'interpolate',reason:'你想畫面更順，系統揀咗補幀配方。'};
 if(/超解像|放大|高清|模糊|upscal/i.test(r))return {workflowId:'upscale',reason:'你想畫面更清，系統揀咗超解像配方。'};
 if(/去背|透明背景|摳圖|rembg/i.test(r))return {workflowId:'rembg',reason:'你想去背景，系統揀咗去背配方。'};
 if(/局部|改一忽|重繪|inpaint/i.test(r))return {workflowId:'inpaint',reason:'你想改畫面一部分，系統揀咗局部重繪配方。'};
 if(/一樣|同上一集|唔好變樣|唔好變樣/i.test(r)&&!/圖生影片|影片|video/i.test(r))
   return {workflowId:'ipadapter',reason:'你想角色同之前一樣，系統用參考圖鎖住外貌，動作要求會一齊寫入提示詞。'};
 if(/郁|影片|行路|跑|動作.*片|圖生影片|animate|video/i.test(r)&&!/姿勢|pose/i.test(r))
   return {workflowId:'img2vid-wan',reason:'你想畫面郁起嚟，系統揀咗圖生影片配方（Wan）。'};
 if(/姿勢|pose|行路動作|揮手|企姿/i.test(r))return {workflowId:'controlnet-pose',reason:'你指定咗動作姿勢，系統揀咗姿勢控制配方。'};
 if(/一樣|同上一集|唔好變樣|一致|參考圖|same character/i.test(r)||hasRef)
   return {workflowId:'ipadapter',reason:'你想角色同之前一樣，系統用參考圖鎖住外貌。'};
 if(/畫風|風格|lora/i.test(r))return {workflowId:'style-lora',reason:'你想統一畫風，系統揀咗畫風配方。'};
 return {workflowId:'keyframe',reason:'系統用一鍵關鍵幀配方幫你生圖，唔使你揀節點。'};
}
function comfyAutoParams(vramGB,workflowId){
 const v=Number(vramGB)||0;
 if(v>0&&v<6)return {width:768,height:432,steps:20,modelSize:'細模型（慳記憶體）',plain:'你部機顯示記憶體較細，系統自動用細尺寸快速版，唔使你調。',cloudFallback:true};
 if(v>=6&&v<10)return {width:1024,height:576,steps:28,modelSize:'標準模型',plain:'系統按你部機能力自動揀咗標準尺寸。',cloudFallback:false};
 if(v>=10)return {width:1280,height:720,steps:32,modelSize:'大模型（畫質優先）',plain:'你部機夠力，系統自動用高畫質尺寸。',cloudFallback:false};
 return {width:1024,height:576,steps:28,modelSize:'標準模型（未偵測到顯示記憶體）',plain:'未偵測到顯示記憶體，先用標準尺寸；太慢可一鍵降尺寸。',cloudFallback:false};
}
function comfyTranslateError(msg){
 const m=String(msg||'');
 if(/out of memory|CUDA.*memory|VRAM|allocation/i.test(m))
  return {plain:'顯示記憶體唔夠，幅圖太大部機頂唔順。',fix:'lower-resolution',fixLabel:'一鍵降尺寸重試'};
 if(/not found|No such file|checkpoint.*missing|model.*missing|does not exist/i.test(m))
  return {plain:'缺咗一個模型檔，系統未搵到要下載嗰個。',fix:'download-list',fixLabel:'睇下載清單（放邊個資料夾）'};
 if(/Failed to fetch|NetworkError|ECONNREFUSED|連唔到|timeout/i.test(m))
  return {plain:'連唔到你部機嘅 ComfyUI，可能未開或者位址唔啱。',fix:'connection-checklist',fixLabel:'開連線檢查清單'};
 if(/node.*not|Unknown node|class_type/i.test(m))
  return {plain:'缺咗一個功能組件（節點），要裝返先用到呢個配方。',fix:'health-check',fixLabel:'一鍵體檢睇缺咩'};
 if(/prompt.*invalid|validation|400/i.test(m))
  return {plain:'送出嘅要求有部分唔啱，系統會幫你用預設配方再試。',fix:'use-preset',fixLabel:'用預設配方重試'};
 return {plain:'生成出咗問題，原文已保留俾進階用戶睇；你可以一鍵用預設配方重試，或者轉免費雲端路線。',fix:'use-preset',fixLabel:'用預設配方重試',raw:m};
}
const COMFY_MODEL_FOLDERS={
 checkpoint:{folder:'models/checkpoints',zh:'主模型放呢度'},
 ipadapter:{folder:'models/ipadapter',zh:'角色一致模型放呢度'},
 clip_vision:{folder:'models/clip_vision',zh:'參考圖理解模型放呢度'},
 controlnet:{folder:'models/controlnet',zh:'姿勢控制模型放呢度'},
 lora:{folder:'models/loras',zh:'畫風模型放呢度'},
 upscale:{folder:'models/upscale_models',zh:'超解像模型放呢度'}
};
function comfyHealthCheck(input){
 input=input||{}; const items=[];
 const stats=input.stats;
 items.push(stats&&stats.ok
  ?{id:'running',ok:true,plain:'ComfyUI 已開，連得到。'+(stats.gpuName?'顯示卡：'+stats.gpuName:'')}
  :{id:'running',ok:false,plain:'未連到 ComfyUI：先開咗佢，或者撳下面一鍵安裝助手。',fix:'installer'});
 const vram=stats&&stats.vramFreeGB;
 if(vram!=null)items.push(vram>=4
  ?{id:'vram',ok:true,plain:'顯示記憶體夠用（可用約 '+vram+'GB），系統會自動調尺寸。'}
  :{id:'vram',ok:false,plain:'顯示記憶體較少（可用約 '+vram+'GB），系統會自動降尺寸；搞唔掂可轉免費雲端 Key 路線。',fix:'cloud-fallback'});
 const available=new Set(input.availableNodes||[]);
 (input.requiredWorkflows||['keyframe','ipadapter']).forEach(wid=>{
  const wf=COMFY_WORKFLOWS.find(w=>w.id===wid); if(!wf)return;
  const missing=(wf.nodes||[]).filter(n=>available.size&&!available.has(n.split(' ')[0]));
  items.push(missing.length
   ?{id:'nodes-'+wid,ok:false,plain:'「'+wf.zh+'」缺功能組件：'+missing.join('、')+'。去 ComfyUI Manager 搜尋安裝，唔使自己寫程式。',fix:'manager'}
   :{id:'nodes-'+wid,ok:true,plain:'「'+wf.zh+'」功能組件齊全（或未提供清單時以實際生成為準）。'});
 });
 items.push({id:'models',ok:true,plain:'模型檔唔會由本平台捆綁或靜默下載；缺模型時體檢會話你知放邊個資料夾。',
  folders:Object.values(COMFY_MODEL_FOLDERS)});
 const ok=items.every(i=>i.ok);
 return {ok,items,cloudFallback:!ok||(vram!=null&&vram<4),
  plain:ok?'體檢通過：撳預設配方卡就可以生成，唔使見節點圖。':'有項目要處理，逐項跟白話清單做就得；或者轉免費雲端 Key 路線，唔會卡死。'};
}
function comfyInstallerScript(platform){
 const head='REM AniStage Studio ComfyUI 一鍵安裝助手（內容公開可檢視）\n'+
  'REM 只做：下載官方 ComfyUI + 用啟動參數開。唔會靜默執行，要你自己撳。\n'+
  'REM 誠實講：瀏覽器唔可以代你安裝軟件，呢步要你撳一次。\n';
 if(platform==='mac')return {filename:'install-comfyui.command',content:
  '#!/bin/bash\n# AniStage Studio ComfyUI 一鍵安裝助手（內容公開可檢視）\n'+
  '# 只做：下載官方 ComfyUI + 用啟動參數開。唔會靜默執行，要你自己撳。\n'+
  '# 誠實講：瀏覽器唔可以代你安裝軟件，呢步要你撳一次。\n'+
  'set -e\ncd "$HOME"\n'+
  'if [ ! -d ComfyUI ]; then git clone https://github.com/comfyanonymous/ComfyUI.git; fi\n'+
  'cd ComfyUI\npython3 -m pip install -r requirements.txt\n'+
  'echo "而家啟動 ComfyUI（只限自己部機，唔好暴露互聯網）"\n'+
  'python3 main.py --enable-cors-header\n'};
 return {filename:'install-comfyui.bat',content:head+
  '@echo off\r\ncd /d %USERPROFILE%\r\n'+
  'if not exist ComfyUI git clone https://github.com/comfyanonymous/ComfyUI.git\r\n'+
  'cd ComfyUI\r\npython -m pip install -r requirements.txt\r\n'+
  'echo 而家啟動 ComfyUI（只限自己部機，唔好暴露互聯網）\r\n'+
  'python main.py --enable-cors-header\r\npause\r\n'};
}
function comfyPlainStatus(status){
 return {queued:'排隊中',running:'生成中…',done:'完成 ✓',failed:'出咗問題（有白話修法）',cancelled:'已取消'}[status]||status;
}
function comfyCloudFallbackAdvice(vramGB){
 const v=Number(vramGB)||0;
 if(v>0&&v<4)return {suggest:true,plain:'你部機顯示記憶體較少，唔使死撐 ComfyUI：轉免費雲端 Key 路線（Groq／Cloudflare／OpenRouter 免費層）一樣做到劇本同生圖，唔使搞節點。'};
 return {suggest:false,plain:'本機夠力可以用 ComfyUI 傻瓜模式；想更快可同時用免費雲端 Key 路線。'};
}

/* ---------- 開源資源中心：連接用戶自己安裝，唔捆綁程式碼 ---------- */
/* 避 GPL 傳染：本站只連接用戶自己安裝嘅服務／匯出交接包，唔抄碼、唔捆綁。 */
const OSS_CATEGORIES=['引擎','一致性','低 VRAM','工具','授權警示'];
function oss(name,cat,use,license,vram,difficulty,url,mapsTo,warning){
 return {name,category:cat,use,license,vram,difficulty,url,mapsTo,warning:warning||'',
  integration:'用戶自己安裝，本平台連接佢嘅服務或匯出交接包；唔捆綁程式碼入網站。'};}
const OPEN_SOURCE_RESOURCES=[
 oss('ComfyUI','引擎','節點式生圖／影片引擎，本平台傻瓜模式背後就係連佢','GPL-3.0','6GB+（視乎模型）','傻瓜（用本平台）／進階（自己砌節點）','https://github.com/comfyanonymous/ComfyUI','ComfyUI 中心、關鍵幀、重拍','GPL：只連接用戶自己安裝，唔抄碼入站'),
 oss('Wan2.1 / Wan2.2','引擎','圖生影片／文生影片，開源影片主力','Apache-2.0','12GB+（量化版較低）','進階','https://github.com/Wan-Video/Wan2.2','圖生影片、逐鏡交接包','模型檔大；授權以模型頁為準'),
 oss('LTX-Video','引擎','快速影片生成，較輕量','Apache-2.0','8GB+','進階','https://github.com/Lightricks/LTX-Video','圖生影片後備路線',''),
 oss('CogVideoX','引擎','文生影片研究模型','Apache-2.0','12GB+','進階','https://github.com/THUDM/CogVideo','影片交接包',''),
 oss('AnimateDiff','引擎','令 SD 圖動起嚟、插幀動畫','Apache-2.0','8GB+','進階','https://github.com/guoyww/AnimateDiff','動畫插幀、補幀',''),
 oss('Open-Sora','引擎','開源文生影片訓練／推理','Apache-2.0','24GB+（推理視乎版本）','進階','https://github.com/hpcaitech/Open-Sora','影片路線參考','硬件要求高，一般用戶唔建議'),
 oss('StoryDiffusion','一致性','長序列角色一致，啱多集故事','Apache-2.0','12GB+','進階','https://github.com/HVision-NKU/StoryDiffusion','一致性守門、多集角色鎖定',''),
 oss('InstantID','一致性','一張相鎖臉，角色唔變樣','Apache-2.0','8GB+','進階','https://github.com/InstantID/InstantID','角色錨點、黃金參考集','唔好用未授權真人相；兒童相片唔好公開'),
 oss('IP-Adapter','一致性','用參考圖鎖角色／畫風','以原項目為準','8GB+','傻瓜（經 ComfyUI 配方）','https://github.com/tencent-ailab/IP-Adapter','角色一致生圖配方',''),
 oss('ControlNet','一致性','姿勢／構圖控制（OpenPose 等）','Apache-2.0','8GB+','傻瓜（經 ComfyUI 配方）','https://github.com/lllyasviel/ControlNet','指定動作姿勢配方',''),
 oss('WanGP','低 VRAM','低顯示記憶體跑 Wan 等影片模型','以原項目為準','約 6–8GB 可試（視乎量化）','進階','https://github.com/deepbeepmeep/WanGP','冇大卡用戶影片路線',''),
 oss('ComfyUI-WanVideoWrapper','低 VRAM','ComfyUI 入面跑 Wan，慳記憶體選項多','Apache-2.0','約 8GB+（視乎量化）','進階','https://github.com/kijai/ComfyUI-WanVideoWrapper','ComfyUI 圖生影片',''),
 oss('ComfyUI-LTXVideo','低 VRAM','ComfyUI 入面跑 LTX-Video','以原項目為準','8GB+','進階','https://github.com/Lightricks/ComfyUI-LTXVideo','ComfyUI 快速影片',''),
 oss('FFmpeg','工具','剪接、合成、轉格式、燒字幕','LGPL／GPL（視乎編譯）','CPU 即可','傻瓜（交接指令）／進階','https://ffmpeg.org','輸出、字幕燒入、合成','唔捆綁入站；用戶自己安裝'),
 oss('Whisper','工具','語音轉文字、字幕時間軸','MIT','CPU 可行／GPU 更快','進階','https://github.com/openai/whisper','多語字幕、配音 QC',''),
 oss('manga-image-translator','工具','漫畫翻譯同排版','GPL-3.0','6GB+／CPU 慢','進階','https://github.com/zyddnys/manga-image-translator','漫畫版多語輸出參考','GPL：只連接／交接，唔抄碼入站'),
 oss('edge-tts','工具','免費 TTS 聲線交接','以原項目為準（查）','CPU 即可','進階','https://github.com/rany2/edge-tts','多語配音交接','服務條款同商用要查清'),
 oss('ToonCrafter','授權警示','插幀動畫效果好，但 checkpoint 非商業','⚠️ checkpoint 非商業','12GB+','進階','https://github.com/Doubiiu/ToonCrafter','只作研究參考','⚠️ 非商業授權，唔好用嚟賣錢／商用發布'),
 oss('HunyuanVideo','授權警示','騰訊影片模型，效果強','⚠️ 授權條款要查','24GB+','進階','https://github.com/Tencent/HunyuanVideo','只作參考','⚠️ 用前逐條查授權同地區限制'),
 oss('FLUX.1 dev','授權警示','生圖質素高','⚠️ dev 版非商業授權要查','12GB+（量化較低）','進階','https://github.com/black-forest-labs/flux','生圖參考','⚠️ dev 非商業；schnell 等版本授權唔同，逐個查'),
 oss('AGPL 項目（一般原則）','授權警示','網絡服務都要開源嘅強 copyleft','⚠️ AGPL','—','—','https://www.gnu.org/licenses/agpl-3.0.html','全站原則','⚠️ 唔好抄 AGPL 碼入站；只可連接用戶自己安裝或借鑑模式')
];
function ossByCategory(cat){return OPEN_SOURCE_RESOURCES.filter(r=>r.category===cat);}
function ossWarnings(){return OPEN_SOURCE_RESOURCES.filter(r=>r.warning);}

/* ---------- 零基礎優先：完全唔識嘅人係預設用戶 ---------- */
const PLAIN_TERMS=[['API Key','AI 通行證'],['API','AI 連接'],['節點圖','（系統自動處理）'],
 ['節點','功能組件'],['CFG','（系統自動調）'],['sampler','（系統自動調）'],
 ['seed','畫面編號'],['LoRA','畫風配方'],['IP-Adapter','參考圖鎖樣'],
 ['ControlNet','姿勢控制'],['checkpoint','主模型'],['VRAM','顯示記憶體'],
 ['workflow','配方'],['prompt','俾 AI 嘅描述'],['token','用量單位']];
function plainify(text,pro){
 let s=String(text==null?'':text); if(pro)return s;
 for(const [jargon,plain] of PLAIN_TERMS)s=s.split(jargon).join(plain);
 return s;}
function recommendChoice(stepKey,draft){
 draft=draft||{};
 const R={
  kind:{value:'single',reason:'第一次做，單集最易完成；熟咗先做多集系列。'},
  audience:{value:'adult',reason:'成年人模式功能完整；俾小朋友或長者睇先改。'},
  purpose:{value:'story',reason:'故事／繪本節奏溫暖，最易講好一個故事。'},
  mood:{value:'warm',reason:'溫暖治癒最百搭，唔易出錯。'},
  voiceLang:{value:'yue',reason:'廣東話係預設，香港觀眾最親切。'},
  subtitle:{value:'zh-Hant',reason:'繁體中文字幕，香港觀眾睇得明。'},
  music:{value:'local',reason:'本機簡單配樂免費即時，唔使搵版權音樂。'},
  route:{value:'local-first',reason:'先免費本機樣片，確認先花錢，唔驚浪費。'},
  duration:{value:30,reason:'30 秒約 6 鏡，第一次做啱啱好。'},
  format:{value:'16:9',reason:'橫版啱 YouTube 同電視；手機直版先揀 9:16。'},
  style:{value:'picture-book',reason:'繪本風溫暖易明，角色唔易變樣。'},
  bgSetting:{value:'modern-hk',reason:'現代香港最貼地，觀眾易代入。'},
  bgFeeling:{value:'warm',reason:'溫暖感動最百搭。'},
  bgEnding:{value:'happy',reason:'圓滿結局觀眾最滿足；多集先揀每集懸念。'}
 };
 return R[stepKey]||{value:null,reason:'系統會用最穩陣嘅預設，你之後隨時改得。'};}
function plainError(err){
 const m=String(err&&err.message?err.message:err||'');
 if(/fetch|network|連唔到|ECONNREFUSED/i.test(m))
  return {plain:'連唔到嗰個服務，可能未開或者網絡問題。唔使驚，你嘅作品仲喺度。',next:'檢查後再試，或者用免費本機路線繼續'};
 if(/401|403|key|auth/i.test(m))
  return {plain:'AI 通行證可能填錯或者過期。',next:'去通行證中心檢查，或者轉免費路線'};
 if(/429|quota|rate/i.test(m))
  return {plain:'今日免費額度用完喇，唔係你做錯。',next:'等陣再試，或者轉本機路線繼續'};
 if(/memory|VRAM/i.test(m))
  return {plain:'部機頂唔順咁大嘅畫面。',next:'一鍵降尺寸再試'};
 return {plain:'出咗少少問題，唔係你做錯，你嘅作品仲喺度。',next:'撳返轉頭再試，或者用範例繼續'};}
const NOVICE_CHECKLIST=[
 '開站見到大掣「60 秒試做」，唔使睇說明',
 '跟住撳三下出到樣片（範例故事→確認→播放）',
 '自己做：一次一問，每步有範例一撳套用，唔識揀撳「幫我揀推薦」',
 '講故事可以用語音輸入，唔使打字',
 '進度白話：第幾步共幾步，隨時返轉頭',
 '刪錯有回收站，唔驚撳錯',
 '錯誤講人話俾下一步，唔彈英文錯誤碼',
 '花錢步驟大字警告，免費路線永遠有路行',
 '全程唔使識任何術語（一般模式零術語）'];
function moveToTrash(projects,trash,id){
 const p=(projects||[]).find(x=>x.id===id);
 return {projects:(projects||[]).filter(x=>x.id!==id),
  trash:p?[{...p,deletedAt:Date.now()},...(trash||[])]:[...(trash||[])]};}
function restoreFromTrash(projects,trash,id){
 const p=(trash||[]).find(x=>x.id===id);
 const rest=p?{...p}:null; if(rest)delete rest.deletedAt;
 return {projects:rest?[rest,...(projects||[])]:[...(projects||[])],
  trash:(trash||[]).filter(x=>x.id!==id)};}
/* Higgsfield 借鑑：運鏡預設卡庫（借鑑模式唔抄系統，唔學積分過期） */
function cam(id,zh,icon,use,en){return {id,zh,icon,use,promptEn:en};}
const CAMERA_PRESETS=[
 cam('dolly-in','慢慢推近','🎥','感人／重要一句對白','slow dolly push-in'),
 cam('dolly-out','慢慢拉遠','🌅','結尾／孤獨感','slow dolly pull-out'),
 cam('orbit','環繞主角','🔄','英雄登場／展示角色','orbit around subject'),
 cam('crash-zoom','急推特寫','💥','驚訝／笑點','crash zoom in'),
 cam('fpv','FPV 穿梭','🚀','飛翔／追逐','FPV drone fly-through'),
 cam('bullet-time','子彈時間','⏸️','動作定格一刻','bullet time freeze orbit'),
 cam('crane-up','升起俯瞰','🏗️','大場面開場','crane up reveal'),
 cam('crane-down','降落貼近','🛬','由全景入故事','crane down to subject'),
 cam('handheld','手持紀錄片','📹','真實／緊張','handheld documentary shake'),
 cam('tracking','跟住行','🚶','主角行路','tracking shot following subject'),
 cam('pan-left','向左掃','⬅️','介紹環境','pan left'),
 cam('pan-right','向右掃','➡️','介紹環境','pan right'),
 cam('tilt-up','由下掃上','⬆️','高大建築／仰望','tilt up'),
 cam('tilt-down','由上掃下','⬇️','揭曉地面物件','tilt down'),
 cam('static','固定唔郁','🧱','對白／冷笑話','static locked-off shot'),
 cam('whip-pan','快速橫掃轉場','💨','轉場／喜劇','whip pan transition'),
 cam('zoom-slow','慢慢放大','🔍','懸念加深','slow zoom in'),
 cam('zoom-out','慢慢縮細','🔭','抽離／結局','slow zoom out'),
 cam('arc','半圓弧移動','🌙','浪漫／對峙','arc shot'),
 cam('truck','橫移跟拍','↔️','並排走路','trucking lateral move'),
 cam('pedestal','垂直升降','🛗','揭示全貌','pedestal up'),
 cam('dutch','傾斜鏡頭','📐','不安／混亂','dutch angle tilt'),
 cam('over-shoulder','過肩鏡頭','👥','兩人對話','over-the-shoulder shot'),
 cam('pov','主角視角','👀','代入感','first-person POV'),
 cam('aerial','高空航拍','🦅','城市／大自然','aerial drone shot'),
 cam('low-angle','低角度仰拍','🦸','主角威風','low angle hero shot'),
 cam('high-angle','高角度俯拍','🐜','主角渺小','high angle shot'),
 cam('rack-focus','焦點轉移','🎯','由物件轉去人物','rack focus shift'),
 cam('spin','旋轉鏡頭','🌀','暈眩／魔法','spinning camera'),
 cam('push-through','穿過物件','🚪','穿門／入夢境','push through doorway'),
 cam('snorricam','綁身跟隨','🎒','主角表情特寫移動','snorricam body-mounted'),
 cam('steadicam','穩定跟隨','🎬','長鏡頭行走','steadicam follow')
];
const CAMERA_BODY_PRESETS=[
 {id:'modern',zh:'現代清晰',use:'一般短片最穩陣',promptEn:'modern digital cinema look, clean and sharp'},
 {id:'film35',zh:'35mm 菲林',use:'電影感／懷舊',promptEn:'35mm film grain, cinematic halation'},
 {id:'film8',zh:'8mm 家用菲林',use:'回憶／家庭紀念',promptEn:'8mm home movie, warm grain, light leaks'},
 {id:'dv',zh:'DV 錄影帶',use:'千禧年代／紀錄片',promptEn:'DV camcorder look, interlaced video texture'}
];
function applyCameraPreset(scene,presetId,bodyId){
 const pr=CAMERA_PRESETS.find(x=>x.id===presetId)||CAMERA_PRESETS[0];
 const body=CAMERA_BODY_PRESETS.find(x=>x.id===bodyId)||CAMERA_BODY_PRESETS[0];
 return {...scene,camera:pr.zh,cameraEn:pr.promptEn+', '+body.promptEn,
  cameraPreset:pr.id,cameraBody:body.id};}
/* 角色身份卡：多角度參考整理成身份包（借鑑 Soul ID 概念，唔抄系統） */
function identityCard(character){
 const c=character||{};
 const anchors=typeof characterAnchors==='function'?characterAnchors(c):[];
 const refs=[];
 if(c.refImage)refs.push('正面參考圖');
 if(c.turnaroundRef)refs.push('三視圖');
 if(c.expressionRef)refs.push('表情表');
 if(c.poseRef)refs.push('姿勢表');
 return {name:c.name||'未命名角色',anchors,refs,
  packText:'角色身份卡：'+(c.name||'')+'｜不可變錨點：'+anchors.join('、')+
   '｜參考圖：'+(refs.length?refs.join('、'):'未有（去角色設計加）')+
   '｜逐鏡自動帶入，唔使逐鏡重填。',
  ready:anchors.length>=3&&refs.length>=1};}

/* ---------- 逐步引導精靈：一步一步引導用家使用 ---------- */
const GUIDE_STEPS=[
 {id:'idea',zh:'講故事想法',tab:'script',now:'講一句你想講嘅故事',why:'有咗想法，系統先幫你寫劇本',press:'喺首頁打一句，或者撳範例故事',example:'一隻怕水嘅小鴨學游水'},
 {id:'format',zh:'揀時長格式風格',tab:'script',now:'揀片長、橫直版同畫風',why:'決定有幾多鏡、邊度播最啱',press:'唔識揀撳「幫我揀推薦」',example:'30 秒、橫版、繪本風'},
 {id:'character',zh:'定角色',tab:'character',now:'定主角個樣同性格',why:'定好先唔會逐鏡變樣',press:'填名稱同不可變特徵，或者套用範例角色',example:'小晴：短黑髮＋黃色外套'},
 {id:'script',zh:'劇本',tab:'script',now:'睇劇本，改到啱心水',why:'劇本係成條片嘅骨',press:'逐場睇，唔啱就改或者用改寫中心',example:'範例劇本可直接改'},
 {id:'board',zh:'分鏡',tab:'board',now:'睇每一鏡點拍',why:'分鏡決定畫面同節奏',press:'撳運鏡預設卡一撳套用',example:'環繞主角＋35mm 菲林'},
 {id:'frames',zh:'關鍵幀',tab:'frames',now:'出每一鏡嘅代表畫面',why:'先睇畫面啱唔啱，先出影片慳錢',press:'撳生成關鍵幀，免費本機先試',example:'範例關鍵幀即時生成'},
 {id:'animatic',zh:'樣片',tab:'animate',now:'播放樣片睇節奏',why:'樣片免費，確認先出高清',press:'撳播放，唔啱返上一步改',example:'60 秒試做就係呢步'},
 {id:'voice',zh:'配音字幕',tab:'voice',now:'加廣東話配音同字幕',why:'有聲有字，觀眾先投入',press:'揀聲線逐句試聽',example:'廣東話預設聲線'},
 {id:'export',zh:'輸出',tab:'export',now:'匯出影片同發布包',why:'完成！拎去分享',press:'揀平台撳匯出，唔自動上載',example:'YouTube 發布包範例'}
];
function guideProgress(project){
 const p=project||{}; const scenes=p.scenes||[];
 const done={
  idea:!!(p.idea&&p.idea.trim()),format:!!(p.duration&&p.ratio&&p.style),
  character:!!((p.characters||[]).length&&(p.characters[0].name)),
  script:scenes.length>0,board:scenes.length>0&&scenes.some(s=>s.camera),
  frames:scenes.some(s=>s.frame),animatic:!!p.animaticPlayed,
  voice:!!(p.voiceDone||scenes.some(s=>s.dialogue||s.narration)),
  export:!!p.exported};
 const steps=GUIDE_STEPS.map((g,i)=>({...g,index:i,done:!!done[g.id]}));
 const current=steps.find(s=>!s.done)||steps[steps.length-1];
 return {steps,current,doneCount:steps.filter(s=>s.done).length,total:steps.length,
  plain:'去到第 '+(current.index+1)+' 步，共 '+steps.length+' 步：'+current.zh};}
const SPECIAL_GUIDES={
 'free-key':{zh:'申請免費 AI 通行證',steps:['揀免費唔綁卡供應商（Groq／Cloudflare／OpenRouter）','去官網註冊帳戶','建立通行證並複製','返嚟貼上（只存你部裝置）','撳測試連線，成功就用得']},
 'local-agent':{zh:'連接本地 Agent',steps:['安裝 Ollama 或 LM Studio','下載一個細模型','開啟服務','返嚟填位址（預設已填好）','撳測試連線']},
 'comfyui':{zh:'連接 ComfyUI',steps:['下載安裝助手腳本，自己撳一次','等 ComfyUI 開好','返嚟撳一鍵體檢','跟白話清單補缺嘅嘢','撳預設配方卡生成']},
 'novel-series':{zh:'小說分集',steps:['貼上或匯入小說（只存裝置）','睇系統建議分多少集連理由','揀集數大卡或自訂','睇分集表，可合併拆分','逐集開製作']},
 'rewrite':{zh:'改寫劇本',steps:['揀改寫模式','勾選要鎖定唔准改嘅段落','撳改寫，逐段對照','逐段接受或拒絕','唔啱可回復舊版本']},
 'languages':{zh:'多語輸出',steps:['揀要邊啲語言版','逐句對照主版檢查','逐版試聽配音','匯出字幕同發布包','打勾語言 QC 先標完成']}
};
const NOVICE_MISSIONS=[
 {id:'animatic',zh:'出到第一條樣片',hint:'撳 60 秒試做，跟住撳三下'},
 {id:'character',zh:'定好一個角色',hint:'去角色設計填名稱同特徵'},
 {id:'export',zh:'匯出一次作品',hint:'去輸出頁撳匯出，唔會自動上載'}];
function missionProgress(project){
 const g=guideProgress(project);
 const done={animatic:g.steps[6].done||g.steps[5].done,character:g.steps[2].done,export:g.steps[8].done};
 return NOVICE_MISSIONS.map(m=>({...m,done:!!done[m.id],
  encouragement:done[m.id]?'做得好！完成咗 ✓':'慢慢嚟，唔排名唔扣分'}));}
/* 引導主動問集數：大卡選項＋製作量估算 */
function episodeCountOptions(episodeDuration){
 const dur=Number(episodeDuration)||60;
 const shotsPerEp=Math.max(3,Math.round(dur/5));
 return [3,6,12,24].map(n=>({count:n,
  zh:n===3?'3 集短篇':n===6?'6 集':n===12?'12 集一季':'24 集長篇',
  fit:n===3?'短故事、第一次試做':n===6?'中篇故事':n===12?'一季連續劇':'長篇小說改編',
  totalMinutes:Math.round(n*dur/60*10)/10,totalShots:n*shotsPerEp,
  effort:n<=3?'約一個下午':n<=6?'約幾日業餘時間':n<=12?'約幾星期業餘時間':'長期連載，逐集慢慢做'}))
  .concat([{count:0,zh:'唔知，幫我建議',fit:'系統按原文長度建議',totalMinutes:null,totalShots:null,effort:'之後隨時加減集數'}]);}
function suggestEpisodeCountWithReason(sourceText,episodeDuration){
 const sug=suggestEpisodes(sourceText,episodeDuration);
 return {...sug,reason:sug.totalChars
  ?'原文約 '+sug.totalChars+' 字，每集約 '+sug.charsPerEpisode+' 字（'+(episodeDuration||60)+' 秒），所以建議約 '+sug.suggested+' 集；你可以改，之後加減集數系統自動重排。'
  :'未有原文，先用 3 集短篇試做，之後隨時加集。'};}
function resizeEpisodes(episodes,targetCount){
 const eps=JSON.parse(JSON.stringify(episodes||[]));
 const n=Math.max(1,Math.min(200,Number(targetCount)||eps.length||1));
 let removed=[];
 if(eps.length>n){removed=eps.splice(n);}
 while(eps.length<n){const i=eps.length+1;
  eps.push({id:'ep'+Date.now()+'-'+i,index:i,title:'第 '+i+' 集',synopsis:'',hook:'',
   cliffhanger:'',recap:'',nextPreview:'',estShots:12,estDuration:60,status:'todo',
   sourceRange:'',sourceText:'',scenes:[]});}
 eps.forEach((e,i)=>e.index=i+1);
 return {episodes:eps,removed:removed.length,
  plain:removed.length?'已減至 '+n+' 集（移除 '+removed.length+' 集，分集表已重排，唔使重做）'
   :'已調整至 '+n+' 集，分集表已重排，唔使重做'};}

/* ---------- 平台決定畫面尺寸：唔使用戶識比例術語 ---------- */
function plat(id,zh,icon,ratio,w,h,safe,sub,cover,hint){
 return {id,zh,icon,ratio,width:w,height:h,safe,subtitleSize:sub,coverSize:cover,durationHint:hint};}
const PLATFORM_PRESETS=[
 plat('youtube','YouTube 長片','▶️','16:9',1920,1080,{top:5,bottom:8,left:5,right:5},'標準','1280×720','長片不限；開頭 5 秒要吸引'),
 plat('shorts','YouTube Shorts','📱','9:16',1080,1920,{top:12,bottom:22,left:6,right:14},'大字','1080×1920','60 秒內（平台上限以官網為準）'),
 plat('reels','Instagram Reels','📸','9:16',1080,1920,{top:12,bottom:22,left:6,right:14},'大字','1080×1920','90 秒內較易睇完'),
 plat('tiktok','TikTok','🎵','9:16',1080,1920,{top:12,bottom:22,left:6,right:14},'大字','1080×1920','頭 3 秒定生死'),
 plat('xiaohongshu','小紅書','📕','3:4',1080,1440,{top:8,bottom:16,left:6,right:6},'大字','1080×1440（3:4）或 1080×1920（9:16）','封面標題要大字清楚'),
 plat('bilibili','Bilibili','📺','16:9',1920,1080,{top:5,bottom:8,left:5,right:5},'標準','1146×717','中長片都得'),
 plat('facebook','Facebook','👍','4:5',1080,1350,{top:8,bottom:14,left:6,right:6},'大字','1080×1350（4:5）或 1080×1080（1:1）','靜音都睇得明，字幕要大'),
 plat('whatsapp','WhatsApp 分享','💬','9:16',720,1280,{top:8,bottom:14,left:6,right:6},'大字','720×1280 細檔','檔案細啲，傳得快'),
 plat('classroom','課室／教會投影','⛪','16:9',1920,1080,{top:6,bottom:10,left:6,right:6},'特大字幕','1920×1080','後排都睇到，字幕特大'),
 plat('unknown','唔知，幫我揀','🤖','9:16',1080,1920,{top:12,bottom:22,left:6,right:14},'大字','雙版封面','預設直版＋橫版雙版，邊度都放得')
];
function platformPlan(selected){
 let ids=(selected||[]).filter(id=>PLATFORM_PRESETS.some(p=>p.id===id));
 if(!ids.length||ids.includes('unknown'))ids=['shorts','youtube'];
 const chosen=ids.map(id=>PLATFORM_PRESETS.find(p=>p.id===id));
 const versions=[]; const seen=new Set();
 for(const p of chosen){ if(seen.has(p.ratio))continue; seen.add(p.ratio);
  versions.push({ratio:p.ratio,width:p.width,height:p.height,
   platforms:chosen.filter(x=>x.ratio===p.ratio).map(x=>x.zh),
   safe:p.safe,subtitleSize:p.subtitleSize,coverSize:p.coverSize});}
 const primary=chosen[0];
 return {selected:ids,primaryRatio:primary.ratio,versions,
  subtitleSize:chosen.some(p=>p.subtitleSize==='特大字幕')?'特大字幕':'大字',
  durationHints:chosen.map(p=>p.zh+'：'+p.durationHint),
  plain:'已按平台定好尺寸：'+versions.map(v=>v.ratio+'（'+v.width+'×'+v.height+'，'+v.platforms.join('／')+'）').join('；')+
   '。字幕用'+(chosen.some(p=>p.subtitleSize==='特大字幕')?'特大字':'大字')+'，重要畫面唔好貼邊，避開平台按鈕位。'};}
function safeMarginAdvice(scene,plan){
 const s=scene||{}; const v=(plan&&plan.versions&&plan.versions[0])||{safe:{top:10,bottom:20}};
 const tips=[];
 if(/特寫|近景/.test(s.shotSize||''))tips.push('近景／特寫：臉唔好貼上下邊，預留安全邊距');
 if(s.dialogue||s.narration)tips.push('有對白：字幕唔好放最底 '+v.safe.bottom+'%（平台按鈕位）');
 tips.push('重要物件放畫面中間安全區（上下各留 '+v.safe.top+'%／'+v.safe.bottom+'%）');
 return tips;}
/* Higgsfield 借鑑深化：運鏡疊加、槽位輸入、範本重製、成本貼掣 */
const CAMERA_PRESETS_EXTRA=[
 ['dolly-zoom','背景拉伸','🌀','眩暈／震撼','dolly zoom vertigo effect'],
 ['tilt-shift','微縮模型感','🏘️','城市變玩具','tilt-shift miniature effect'],
 ['speed-ramp','快慢變速','⏩','動作高潮','speed ramp slow motion'],
 ['freeze','定格一刻','🧊','重要瞬間','freeze frame moment'],
 ['match-cut','形狀轉場','🔗','兩場景呼應','match cut transition'],
 ['through-mirror','穿鏡','🪞','夢境／回憶','through mirror transition'],
 ['underwater','水底視角','🌊','水下世界','underwater camera'],
 ['top-down','正上方俯拍','🍽️','桌面／地圖','top-down overhead shot'],
 ['worm-eye','蟲眼仰拍','🐛','巨大感','worm eye view'],
 ['long-lens','長焦壓縮','🔭','人群／街道','long lens compression'],
 ['wide-distort','廣角誇張','🐡','搞笑近臉','wide angle distortion close-up'],
 ['orbit-fast','快速環繞','🎠','熱血登場','fast 360 orbit'],
 ['push-face','推入面部','😮','情緒爆發','push into face close-up'],
 ['pull-reveal','拉開揭曉','🎁','原來咁大場面','pull back reveal'],
 ['follow-behind','背後跟隨','🎒','出發旅程','follow from behind'],
 ['side-track','側面跟拍','🏃','跑步並排','side tracking run'],
 ['crane-orbit','升起環繞','🚁','史詩結尾','crane orbit rise'],
 ['shake-impact','撞擊震動','💥','打鬥／地震','impact camera shake'],
 ['slow-pan','慢掃風景','🏞️','治癒風景','slow panoramic sweep'],
 ['zoom-punch','拳擊式急推','🥊','笑點／驚嚇','punch-in zoom']
].map(x=>cam(x[0],x[1],x[2],x[3],x[4]));
CAMERA_PRESETS.push(...CAMERA_PRESETS_EXTRA);
function applyCameraStack(scene,presetIds,bodyId){
 const ids=(presetIds||[]).slice(0,4);
 if(!ids.length)return applyCameraPreset(scene,'static',bodyId);
 const prs=ids.map(id=>CAMERA_PRESETS.find(x=>x.id===id)).filter(Boolean);
 const body=CAMERA_BODY_PRESETS.find(x=>x.id===bodyId)||CAMERA_BODY_PRESETS[0];
 return {...scene,camera:prs.map(p=>p.zh).join(' → '),
  cameraEn:prs.map((p,i)=>'step '+(i+1)+': '+p.promptEn).join(', ')+', '+body.promptEn,
  cameraPreset:prs[0].id,cameraStack:prs.map(p=>p.id),cameraBody:body.id};}
function buildSlotPrompt(slots){
 slots=slots||{};
 const parts=[];
 if(slots.character)parts.push('角色：'+slots.character);
 if(slots.scene)parts.push('場景：'+slots.scene);
 if(slots.prop)parts.push('道具：'+slots.prop);
 if(slots.action)parts.push('動作：'+slots.action);
 if(slots.mood)parts.push('氣氛：'+slots.mood);
 return {zh:parts.join('；'),en:[slots.character,slots.scene,slots.prop,slots.action,slots.mood]
   .filter(Boolean).join(', '),
  plain:parts.length?'已砌好描述，唔使寫長文。':'填任何一格都得，唔使填晒。'};}
function remakeTemplate(template,replacements){
 const t=JSON.parse(JSON.stringify(template||{})); const r=replacements||{};
 if(r.title)t.title=r.title;
 if(r.idea)t.idea=r.idea;
 if(r.character&&t.characters&&t.characters[0])
  t.characters[0]={...t.characters[0],name:r.character};
 if(r.scene&&t.assets){const sc=t.assets.find(a=>a.type==='scene');
  if(sc)sc.name=r.scene;}
 t.sample=false; t.remadeFrom=(template&&template.title)||'範本';
 return t;}
function costButtonLabel(route){
 if(route==='paid')return '生成（⚠️ 會用你自己帳戶嘅錢，先睇成本估算）';
 if(route==='free-cloud')return '生成（免費額度，唔綁卡）';
 return '生成（本機免費，唔使錢）';}

/* ---------- 故事背景創意訪談 ---------- */
const STORY_BG_QUESTIONS=[
 {key:'setting',zh:'故事發生喺邊度／咩年代／咩世界？',type:'choice',options:[
  ['modern-hk','🏙 現代香港','街坊、茶餐廳、港鐵'],['ancient','🏯 古代','武俠、宮廷、鄉村'],
  ['future','🚀 未來','科技、太空、機械人'],['fantasy','🧙 奇幻世界','魔法、精靈、冒險'],
  ['school','🎒 校園','同學、老師、成長'],['work','💼 職場','同事、夢想、奮鬥'],
  ['bible','📖 聖經時代','跟經文背景，唔亂加'],['other','✍️ 其他／自己寫','下面填'] ]},
 {key:'protagonist',zh:'主角係邊個？佢最想要咩？',type:'text',
  examples:['小晴想幫婆婆完成心願','怕水小鴨想學識游水','少年想贏一次球賽']},
 {key:'obstacle',zh:'佢遇到咩困難／邊個係對手？',type:'text',
  examples:['驚水又怕俾人笑','時間唔夠，燈塔就快熄','對手好強，自己冇信心']},
 {key:'helper',zh:'邊個幫佢？（朋友／家人／導師）',type:'text',
  examples:['好朋友陪佢練習','婆婆一句說話點醒佢','教練教佢唔好放棄']},
 {key:'feeling',zh:'想觀眾睇完有咩感受？',type:'choice',options:[
  ['warm','☀️ 溫暖感動',''],['hope','🌱 有希望',''],['funny','😄 開心笑',''],
  ['brave','💪 勇敢面對',''],['think','🤔 反思人生',''],['excited','⚡ 熱血興奮',''] ]},
 {key:'ending',zh:'結局方向？',type:'choice',options:[
  ['happy','🎉 圓滿結局',''],['twist','🔀 反轉結局',''],['open','🌅 開放結局','俾觀眾諗'],
  ['cliffhanger','🪝 每集懸念','多集最啱']]},
 {key:'theme',zh:'主題訊息係咩？（一句話）',type:'text',
  examples:['勇敢係驚都行前一步','愛係陪伴','唔好睇小自己']},
 {key:'taboo',zh:'有咩禁忌唔想出現？',type:'text',
  examples:['唔好有暴力','唔好嚇小朋友','唔好改經文原意']}
];
function emptyBackground(){return {setting:'',protagonist:'',obstacle:'',helper:'',
 feeling:'',ending:'',theme:'',taboo:''};}
function backgroundCard(bg){
 bg=Object.assign(emptyBackground(),bg||{});
 const label=(key,val)=>{const q=STORY_BG_QUESTIONS.find(x=>x.key===key);
  const o=q&&q.options&&q.options.find(x=>x[0]===val);return o?o[1].replace(/^\S+\s/,''):val;};
 const rows=[['背景世界',label('setting',bg.setting)],['主角想要',bg.protagonist],
  ['困難／對手',bg.obstacle],['邊個幫佢',bg.helper],['觀眾感受',label('feeling',bg.feeling)],
  ['結局方向',label('ending',bg.ending)],['主題訊息',bg.theme],['禁忌',bg.taboo]]
  .filter(r=>r[1]);
 return {rows,text:rows.map(r=>r[0]+'：'+r[1]).join('\n'),
  plain:rows.length?'故事背景卡已整理，之後劇本／角色／場景會自動沿用。':'未填背景都得，之後隨時補。'};}
function extractStoryBackground(text){
 const s=String(text||''); const bg=emptyBackground();
 const has=re=>re.test(s);
 if(has(/聖經|耶穌|摩西|以色列|伯利恆|耶路撒冷/))bg.setting='bible';
 else if(has(/太空|未來|機械人|星球|宇宙飛船/))bg.setting='future';
 else if(has(/魔法|精靈|巫師|龍|奇幻|王國/))bg.setting='fantasy';
 else if(has(/古代|武俠|江湖|皇帝|宮廷|唐朝|宋朝/))bg.setting='ancient';
 else if(has(/學校|校園|同學|老師|課室/))bg.setting='school';
 else if(has(/公司|職場|同事|老闆|辦公室/))bg.setting='work';
 else if(has(/香港|茶餐廳|港鐵|街坊|屋邨|天星小輪/))bg.setting='modern-hk';
 const sentences=s.split(/[。！？\n]/).map(x=>x.trim()).filter(x=>x.length>3);
 const find=re=>{const hit=sentences.find(x=>re.test(x));return hit?hit.slice(0,80):'';};
 bg.protagonist=find(/想|希望|夢想|目標|要搵|要救|學識/);
 bg.obstacle=find(/但係|但是|困難|驚|怕|對手|阻止|唔夠|失敗|危險/);
 bg.helper=find(/朋友|婆婆|爺爺|媽媽|爸爸|老師|教練|陪|幫手|幫助/);
 bg.theme=find(/勇敢|愛|希望|唔好放棄|堅持|原諒|信心/);
 if(has(/反轉|原來|竟然/))bg.ending='twist';
 else if(has(/下一集|未完|懸念/))bg.ending='cliffhanger';
 else if(has(/最後|終於|成功|完成/))bg.ending='happy';
 if(has(/感動|溫暖|眼淚/))bg.feeling='warm';
 else if(has(/搞笑|大笑|笑到/))bg.feeling='funny';
 else if(has(/勇敢|唔放棄/))bg.feeling='brave';
 return {background:bg,found:Object.values(bg).filter(Boolean).length,
  plain:'已由你嘅故事／小說自動抽取背景資料，請確認啱唔啱，唔啱就改；唔使逐條答。'};}
function applyBackgroundToBible(bible,bg){
 const card=backgroundCard(bg); const b={...(bible||{})};
 if(card.text)b.world=(b.world?b.world+'\n':'')+card.text;
 return b;}

/* ---------- 音樂 MV 模式 v1.3.0 ---------- */
const MV_SECTIONS=[
 {id:'intro',zh:'前奏',en:'Intro',share:.08,energy:'low',camera:'緩慢推近',shotSize:'遠景'},
 {id:'verse',zh:'主歌',en:'Verse',share:.30,energy:'mid',camera:'平移跟拍',shotSize:'中景'},
 {id:'chorus',zh:'副歌',en:'Chorus',share:.32,energy:'high',camera:'環繞主角',shotSize:'中近景'},
 {id:'bridge',zh:'橋段',en:'Bridge',share:.16,energy:'mid',camera:'靜止凝視',shotSize:'近景'},
 {id:'outro',zh:'尾奏',en:'Outro',share:.14,energy:'low',camera:'緩慢拉遠',shotSize:'遠景'}];
const MV_SECTION_TAG=/^\s*[\[【(（]\s*(前奏|主歌|副歌|橋段|尾奏|間奏|intro|verse|chorus|bridge|outro|pre-?chorus)\s*[\]】)）]\s*$/i;
function mvSectionId(tag){ const s=String(tag||'').toLowerCase();
 if(/前奏|intro/.test(s))return 'intro'; if(/副歌|chorus/.test(s))return 'chorus';
 if(/橋段|bridge/.test(s))return 'bridge'; if(/尾奏|outro/.test(s))return 'outro'; return 'verse'; }
function parseLyrics(text){ const lines=[]; let section='verse';
 String(text||'').split(/\r?\n/).forEach(raw=>{ const line=raw.trim(); if(!line)return;
  const m=line.match(MV_SECTION_TAG); if(m){section=mvSectionId(m[1]);return;}
  lines.push({text:line.slice(0,120),section}); });
 return lines; }
function estimateBpmFromOnsets(onsets){ const t=(onsets||[]).filter(x=>isFinite(x)).sort((a,b)=>a-b);
 if(t.length<4)return {bpm:0,confidence:'low',plain:'節拍唔夠明顯，估唔到速度；你可以自己填，或者用預設每 4 秒一鏡。'};
 const gaps=[]; for(let i=1;i<t.length;i++){const g=t[i]-t[i-1]; if(g>=.25&&g<=1.5)gaps.push(g);}
 if(gaps.length<3)return {bpm:0,confidence:'low',plain:'節拍唔夠明顯，估唔到速度；你可以自己填，或者用預設每 4 秒一鏡。'};
 gaps.sort((a,b)=>a-b); const med=gaps[Math.floor(gaps.length/2)];
 let bpm=Math.round(60/med); while(bpm<60)bpm*=2; while(bpm>180)bpm=Math.round(bpm/2);
 return {bpm,confidence:gaps.length>=12?'mid':'low',
  plain:'估算速度約每分鐘 '+bpm+' 拍（本機估算，唔係專業分析；唔啱可以自己改）。'}; }
function energyProfile(energies){ const e=(energies||[]).map(x=>Math.max(0,Number(x)||0));
 if(!e.length)return {avg:0,peak:0,plain:'未有聲音資料。'};
 const avg=e.reduce((a,b)=>a+b,0)/e.length, peak=Math.max(...e);
 return {avg:Math.round(avg*1000)/1000,peak:Math.round(peak*1000)/1000,
  plain:'已喺你部裝置分析聲音強弱（唔上傳）：平均強度 '+(avg*100).toFixed(0)+'%，最高 '+(peak*100).toFixed(0)+'%。副歌通常較響，鏡頭會跟住加強。'}; }
function mvSectionPlan(durationSec,energies){ const d=Math.max(5,Number(durationSec)||60);
 let t=0; const plan=MV_SECTIONS.map((s,i)=>{ const sec=i===MV_SECTIONS.length-1?
   Math.round((d-t)*10)/10:Math.round(d*s.share*10)/10;
  const row={id:s.id,zh:s.zh,en:s.en,start:Math.round(t*10)/10,seconds:sec,
   end:Math.round((t+sec)*10)/10,energy:s.energy,camera:s.camera,shotSize:s.shotSize};
  t+=sec; return row; });
 if(energies&&energies.length){ const n=energies.length;
  plan.forEach(row=>{ const a=Math.floor(row.start/d*n),b=Math.max(a+1,Math.floor(row.end/d*n));
   const seg=energies.slice(a,b); row.measuredEnergy=seg.length?
    Math.round(seg.reduce((x,y)=>x+y,0)/seg.length*1000)/1000:0; }); }
 return plan; }
function lyricCues(lines,durationSec,plan){ const d=Math.max(5,Number(durationSec)||60);
 const secs=plan||mvSectionPlan(d); const bySec={};
 (lines||[]).forEach(l=>{(bySec[l.section]=bySec[l.section]||[]).push(l);});
 const cues=[];
 secs.forEach(sec=>{ const ls=bySec[sec.id]||[]; if(!ls.length)return;
  const each=sec.seconds/ls.length;
  ls.forEach((l,i)=>cues.push({text:l.text,section:sec.id,
   start:Math.round((sec.start+i*each)*10)/10,
   end:Math.round((sec.start+(i+1)*each)*10)/10})); });
 const orphan=(lines||[]).filter(l=>!secs.some(s=>s.id===l.section));
 orphan.forEach((l,i)=>cues.push({text:l.text,section:l.section,start:0,end:d}));
 return cues.sort((a,b)=>a.start-b.start); }
function adjustLyricCue(cues,i,start,end){ const c=(cues||[]).map(x=>({...x}));
 if(!c[i])return c; c[i].start=Math.max(0,Math.round(Number(start)*10)/10);
 c[i].end=Math.max(c[i].start+.3,Math.round(Number(end)*10)/10); return c; }
function buildMvSrt(cues){ return (cues||[]).map((c,i)=>
 (i+1)+'\n'+fmtSrtTime(c.start)+' --> '+fmtSrtTime(c.end)+'\n'+c.text+'\n').join('\n'); }
function mvStoryboard(opts){ opts=opts||{}; const d=Math.max(5,Number(opts.duration)||60);
 const bpm=Number(opts.bpm)||0; const beat=bpm?60/bpm:0;
 const plan=opts.plan||mvSectionPlan(d,opts.energies);
 const lines=opts.lyricLines||[]; const cues=opts.cues||lyricCues(lines,d,plan);
 const hero=(opts.character&&opts.character.name)||'主角';
 const locked=(opts.character&&(opts.character.locked||opts.character.appearance))||'';
 const bg=opts.background||{}; const setting=bg.settingText||bg.setting||'故事世界';
 const scenes=[]; let idx=1;
 plan.forEach(sec=>{ const shotLen=sec.energy==='high'?(beat?Math.max(2,beat*4):3):
   sec.energy==='low'?(beat?Math.max(4,beat*8):6):(beat?Math.max(3,beat*6):4);
  const count=Math.max(1,Math.round(sec.seconds/shotLen));
  const each=Math.round(sec.seconds/count*10)/10;
  for(let i=0;i<count;i++){ const start=Math.round((sec.start+i*each)*10)/10;
   const cue=cues.find(c=>start>=c.start-.01&&start<c.end);
   scenes.push({index:idx++,beat:sec.zh,section:sec.id,start,
    seconds:i===count-1?Math.round((sec.end-start)*10)/10:each,
    shotSize:sec.shotSize,camera:sec.camera,speed:sec.energy==='high'?'快':'慢',
    action:'@'+hero+' 喺'+setting+'，跟住音樂節奏'+
     (sec.id==='chorus'?'做最有力量嘅動作，畫面最精彩':
      sec.id==='intro'?'慢慢出場，介紹世界':sec.id==='outro'?'望向遠方，溫柔收尾':
      sec.id==='bridge'?'靜落嚟諗嘢，情緒轉折':'邊行邊唱出心事')+
     (locked?'（身份卡鎖定：'+locked+'，每鏡同一個樣）':''),
    dialogue:cue?cue.text:'',subtitle:cue?cue.text:'',
    sfx:'音樂（用戶上載，本機）',lipSync:!!cue,assetRefs:[hero],
    review:'pending',reviewComment:''}); } });
 return {scenes,plan,cues,
  plain:'已按前奏／主歌／副歌／橋段／尾奏分鏡，鏡頭切換跟節拍'+
   (bpm?'（約每分鐘 '+bpm+' 拍估算）':'（未估到節拍，用預設節奏）')+
   '；歌詞逐句做字幕，時間可以逐句改。'}; }
const MV_FREE_MUSIC_SOURCES=[
 {name:'Pixabay Music',url:'https://pixabay.com/music/',note:'免費音樂庫，逐首睇授權條款'},
 {name:'Free Music Archive',url:'https://freemusicarchive.org/',note:'唔同授權都有，揀 CC 授權要跟署名要求'},
 {name:'Incompetech',url:'https://incompetech.com/music/royalty-free/',note:'Kevin MacLeod 作品，多數要署名'},
 {name:'Bensound',url:'https://www.bensound.com/',note:'免費版要署名，商用睇條款'}];
const MV_COPYRIGHT_RULES=[
 '只用你自己作曲／演唱，或者已經取得授權嘅音樂',
 '唔好上載未授權嘅流行歌曲去做 MV 再公開發布',
 '本平台唔提供下載他人歌曲、去人聲盜用伴奏嘅功能',
 '用免費音樂庫都要逐首睇授權，要署名就喺片尾寫明',
 '音樂檔案只喺你部裝置處理，唔會上傳去任何伺服器'];
function mvGuideSteps(){ return [
 '第 1 步：上載你自己嘅音樂（mp3／wav／m4a，只喺你部裝置）',
 '第 2 步：歌詞點安排？貼上歌詞／自己寫／純音樂冇歌詞',
 '第 3 步：講故事背景、主角同畫風，揀放邊個平台定尺寸',
 '第 4 步：系統喺本機聽節奏，估速度同邊段最響',
 '第 5 步：自動按段落分鏡，歌詞逐句字幕，時間可改',
 '第 6 步：連音樂睇樣片，啱就輸出 MV']; }

/* v1.4.0 相片動畫/錄旁白/賀卡/漫畫/影片API直連 */
const PHOTO_MOTIONS=[['zoom-in','慢慢推近','主體放大，好似行近佢'],['zoom-out','慢慢拉遠','睇到成個環境'],
 ['pan-left','向左移','掃過風景'],['pan-right','向右移','掃過風景'],['float','輕輕浮動','夢幻感'],
 ['parallax','前後層次郁','前景背景唔同速度，有立體感'],['blink-smile','眨眼微笑（交接AI）','要圖生影片AI先做到自然表情']];
function photoMotionPlan(motion,seconds){ const m=PHOTO_MOTIONS.find(x=>x[0]===motion)||PHOTO_MOTIONS[0];
 return {motion:m[0],zh:m[1],seconds:clamp(Number(seconds)||5,2,30),
  localEffect:m[0]==='blink-smile'?'handoff':'canvas',
  plain:m[0]==='blink-smile'?'眨眼微笑要圖生影片 AI（自己 Key 或本地 ComfyUI），本機只出交接包，唔扮做到。':
   '本機即時做到：'+m[1]+'，唔使 Key 唔使錢。',
  consent:'肖像同意提醒：相入面有人，要得到佢同意先好公開發布；小朋友相要家長同意。唔好用嚟冒充真人講嘢。'}; }
function narrationAlign(lines,totalSec){ const ls=(lines||[]).filter(Boolean);
 if(!ls.length)return []; const weights=ls.map(l=>Math.max(2,String(l).length));
 const sum=weights.reduce((a,b)=>a+b,0); let t=0;
 return ls.map((l,i)=>{const sec=totalSec*weights[i]/sum;const r={text:l,start:Math.round(t*10)/10,
  end:Math.round((t+sec)*10)/10};t+=sec;return r;}); }
const FESTIVALS=[['birthday','生日'],['cny','農曆新年'],['christmas','聖誕'],['mothers','母親節'],
 ['fathers','父親節'],['midautumn','中秋'],['newyear','新年'],['thanks','感謝／祝福']];
function greetingPlan(festival,name,message){ const f=FESTIVALS.find(x=>x[0]===festival)||FESTIVALS[0];
 const who=String(name||'朋友').slice(0,30), msg=String(message||'祝你身體健康，日日開心！').slice(0,120);
 return {festival:f[0],zh:f[1],ratio:'9:16',width:1080,height:1920,whatsapp:true,
  scenes:[{beat:'開場',action:f[1]+'主題畫面慢慢推近，彩帶飄落',subtitle:'送俾 '+who,seconds:3},
   {beat:'祝福',action:'主角捧住蛋糕／禮物行出嚟，笑住揮手',subtitle:msg,seconds:5},
   {beat:'結尾',action:'煙花／星光背景，大字祝福定格',subtitle:f[1]+'快樂，'+who+'！',seconds:3}],
  plain:'WhatsApp 直版尺寸 1080×1920，填名同祝福語就出到，唔使識設計。'}; }
function comicPanels(scenes,perPage){ const pp=clamp(Number(perPage)||4,1,6); const pages=[];
 (scenes||[]).forEach((s,i)=>{ const pg=Math.floor(i/pp);
  if(!pages[pg])pages[pg]={page:pg+1,panels:[]};
  pages[pg].panels.push({index:s.index,action:expandRefs(s.action,[]),
   bubble:s.dialogue||s.subtitle||'',caption:s.beat||''}); });
 return pages; }
function comicSvg(panel,w,h){ const esc2=x=>String(x||'').replace(/[<>&"]/g,'');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+
 '<rect width="100%" height="100%" fill="#fdf6e3" stroke="#222" stroke-width="6"/>'+
 '<text x="24" y="48" font-size="28" font-family="sans-serif">'+esc2(panel.caption)+'</text>'+
 (panel.bubble?'<ellipse cx="'+(w/2)+'" cy="130" rx="'+(w/2-40)+'" ry="62" fill="#fff" stroke="#222" stroke-width="4"/>'+
 '<text x="'+(w/2)+'" y="140" font-size="30" text-anchor="middle" font-family="sans-serif">'+esc2(panel.bubble.slice(0,24))+'</text>':'')+
 '<text x="24" y="'+(h-30)+'" font-size="22" font-family="sans-serif">'+esc2(String(panel.action).slice(0,36))+'</text></svg>'; }
const VIDEO_API_PROVIDERS=[
 {id:'fal',zh:'fal.ai',endpoint:'https://queue.fal.run/fal-ai/kling-video/v1/standard/image-to-video',
  note:'自己申請 Key，按秒收費，申請前去官網睇價'},
 {id:'replicate',zh:'Replicate',endpoint:'https://api.replicate.com/v1/predictions',
  note:'自己申請 Key，按模型收費，申請前去官網睇價'}];
function videoApiRequest(providerId,scene,prompt){ const pv=VIDEO_API_PROVIDERS.find(x=>x.id===providerId)||VIDEO_API_PROVIDERS[0];
 const body=pv.id==='fal'?{prompt:prompt,duration:String(Math.min(10,scene.seconds||5)),aspect_ratio:'16:9'}
  :{version:'REPLACE_WITH_MODEL_VERSION',input:{prompt:prompt,duration:Math.min(10,scene.seconds||5)}};
 return {provider:pv.id,url:pv.endpoint,method:'POST',body,
  costWarning:'⚠️ 花錢警告：呢步會用你自己嘅 Key 向 '+pv.zh+' 發出請求，費用由你帳戶承擔。實際價以供應商為準，唔填假價；先設用量上限。',
  fallback:'失敗會保留逐鏡交接包，可以改用本地 ComfyUI 或其他平台，唔會唔見分鏡。'}; }

/* v1.5.0 時間軸/封面AB/白板/產品廣告/協作分享 */
const TRANSITIONS=[['cut','直接切','最乾淨'],['fade','淡入淡出','溫柔'],['slide','滑入','活潑'],
 ['zoom','推近轉場','有衝擊'],['wipe','抹走','復古']];
function timelineTrim(scenes,i,seconds){ const c=JSON.parse(JSON.stringify(scenes||[]));
 if(c[i])c[i].seconds=clamp(Number(seconds)||c[i].seconds,1,60);
 let t=0;c.forEach((s,j)=>{s.index=j+1;s.start=Math.round(t*10)/10;t+=s.seconds;}); return c; }
function timelineSplit(scenes,i){ const c=JSON.parse(JSON.stringify(scenes||[])); const s=c[i];
 if(!s||s.seconds<2)return c; const half=Math.round(s.seconds/2*10)/10;
 const a={...s,seconds:half},b={...s,seconds:Math.round((s.seconds-half)*10)/10,
  action:s.action+'（下半）',dialogue:''};
 c.splice(i,1,a,b); let t=0;c.forEach((x,j)=>{x.index=j+1;x.start=Math.round(t*10)/10;t+=x.seconds;});
 return c; }
function timelineSpeed(scenes,i,speed){ const sp=clamp(Number(speed)||1,.25,4);
 const c=JSON.parse(JSON.stringify(scenes||[]));
 if(c[i]){c[i].seconds=Math.round(c[i].seconds/sp*10)/10;c[i].speed=sp+'x';}
 let t=0;c.forEach((s,j)=>{s.index=j+1;s.start=Math.round(t*10)/10;t+=s.seconds;}); return c; }
function karaokeCues(text,start,end){ const chars=String(text||'').split('').filter(x=>x.trim());
 if(!chars.length)return []; const each=(end-start)/chars.length;
 return chars.map((ch,i)=>({char:ch,start:Math.round((start+i*each)*100)/100,
  end:Math.round((start+(i+1)*each)*100)/100})); }
function coverVariants(title,hook){ const t=String(title||'未命名').slice(0,24);
 const h=String(hook||'睇到最後有驚喜').slice(0,24);
 return [{id:'A',zh:'大字衝擊',title:t,sub:h,layout:'主角大特寫＋頂部大字',palette:'深底黃字'},
  {id:'B',zh:'好奇懸念',title:h,sub:t,layout:'主角望鏡頭＋問號',palette:'淺底紅字'},
  {id:'C',zh:'溫暖故事',title:t,sub:'一個關於勇氣嘅故事',layout:'全景＋底部字幕帶',palette:'暖橙奶白'}]; }
function whiteboardPlan(topic,points){ const pts=(points||[]).filter(Boolean).slice(0,6);
 return {topic:String(topic||'教學主題').slice(0,60),ratio:'16:9',
  scenes:[{beat:'開場問題',action:'白板寫低問題：'+topic,subtitle:'今日一齊諗吓',seconds:5},
   ...pts.map((pt,i)=>({beat:'重點 '+(i+1),action:'手繪逐筆寫出：'+pt+'，旁邊畫簡單圖示',
    subtitle:pt,seconds:8})),
   {beat:'總結',action:'白板圈起全部重點，寫低一句總結',subtitle:'記住呢幾點就得',seconds:5}],
  plain:'白板講解：逐點手繪出現，啱課堂同教學片；大字、慢節奏，長者都跟到。'}; }
function productAdPlan(product,selling,price){ const name=String(product||'產品').slice(0,30);
 return {product:name,ratio:'9:16',disclosure:'廣告內容要清楚標示；唔好誇大功效，價錢同優惠要真實。',
  scenes:[{beat:'痛點鈎子',action:'主角遇到煩惱，'+name+' 出現',subtitle:'成日遇到呢個問題？',seconds:3},
   {beat:'示範',action:'近鏡示範點用 '+name,subtitle:String(selling||'簡單易用').slice(0,40),seconds:6},
   {beat:'行動呼籲',action:'產品定格加大字價錢',subtitle:(price?'HK$'+price+' · ':'')+'㩒連結了解',seconds:3}]}; }
function shareEncode(project){ const clean=stripSecrets(JSON.parse(JSON.stringify(project||{})));
 delete clean.mv; const json=JSON.stringify(clean);
 const b64=typeof Buffer!=='undefined'?Buffer.from(json,'utf8').toString('base64')
  :btoa(unescape(encodeURIComponent(json)));
 return b64.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function shareDecode(code){ try{ const b64=String(code||'').replace(/-/g,'+').replace(/_/g,'/');
  const json=typeof Buffer!=='undefined'?Buffer.from(b64,'base64').toString('utf8')
   :decodeURIComponent(escape(atob(b64)));
  return {ok:true,project:stripSecrets(JSON.parse(json))};
 }catch(e){ return {ok:false,error:'連結唔完整或者唔係項目連結，請叫對方重新複製。'}; } }
const SHARE_WARNING='⚠️ 連結即權限：邊個有呢條連結，邊個就睇到成個項目內容。唔好公開貼出嚟；入面唔含 Key（已剔除）。我哋冇後端，呢個唔係即時協作，係檔案式分享，對方改完要再傳返嚟。';

/* v1.6.0 塗鴉/綠幕/超解像補幀/批量佇列/發佈提醒 */
function chromaKeyPixel(r,g,b,key,tolerance){ const k=key||[0,255,0];
 const dist=Math.sqrt((r-k[0])**2+(g-k[1])**2+(b-k[2])**2);
 return dist<=(tolerance||90)?0:255; }
function doodlePlan(style){ const map={bounce:'上下彈跳',wiggle:'左右搖擺',spin:'慢慢轉圈',grow:'由細變大'};
 return {style:style||'bounce',zh:map[style]||map.bounce,
  plain:'你畫嘅塗鴉會'+(map[style]||map.bounce)+'，變成動畫一鏡，唔使識畫畫都得。'}; }
function upscalePlan(kind){ if(kind==='interpolate')return {kind,zh:'補幀（令動作順滑）',
   local:'本機樣片已按 fps 播放；真補幀用 ComfyUI RIFE 節點或交接包。',
   comfy:'ComfyUI：RIFE VFI 節點，逐鏡處理，VRAM 需求中等。'};
 return {kind:'upscale',zh:'超解像（令畫面清啲）',
  local:'本機只放大唔會變清，唔扮 AI 超解像；真效果用 ComfyUI 超解像模型或自己 Key。',
  comfy:'ComfyUI：Upscale Model 節點（例如 4x 模型），逐鏡處理，注意授權。'}; }
function batchQueueReducer(queue,action){ const q=(queue||[]).map(x=>({...x}));
 if(action.type==='add')q.push({id:'b'+(q.length+1)+'-'+Date.now(),title:action.title||'未命名',
  status:'排隊中',progress:0});
 if(action.type==='start'){const j=q.find(x=>x.id===action.id);if(j)j.status='處理中';}
 if(action.type==='progress'){const j=q.find(x=>x.id===action.id);
  if(j){j.progress=clamp(Number(action.progress)||0,0,100);
   if(j.progress>=100)j.status='完成';}}
 if(action.type==='remove')return q.filter(x=>x.id!==action.id);
 if(action.type==='clear-done')return q.filter(x=>x.status!=='完成');
 return q; }
function publishReminder(platform,when,title){ return {platform:platform||'YouTube',
  when:when||'',title:String(title||'').slice(0,60),
  plain:'本機提醒：到時提你自己上載，唔會自動上載、唔收集你帳號密碼。'}; }
function dueReminders(list,nowIso){ const now=new Date(nowIso||Date.now()).getTime();
 return (list||[]).filter(r=>r.when&&new Date(r.when).getTime()<=now); }

/* v1.7.0 文件變動畫/繪本朗讀/聖經故事/互動分支/回憶相簿 */
function docToScenes(text,maxScenes){ const units=splitUnits(String(text||''))
 .filter(u=>u.trim().length>4).slice(0,clamp(Number(maxScenes)||12,1,30));
 return units.map((u,i)=>({index:i+1,beat:'段落 '+(i+1),
  action:'畫面呈現：'+u.trim().slice(0,80),dialogue:'',subtitle:u.trim().slice(0,60),
  seconds:clamp(Math.round(u.length/12),3,10),shotSize:'中景',camera:'緩慢推近',
  speed:'慢',sfx:'',assetRefs:[],review:'pending'})); }
const DOC_FORMAT_NOTE='txt／md／貼上文章：本機即時拆解。Word／PPT／PDF：瀏覽器本機抽唔到完整排版，請先喺原程式另存為 txt 或複製文字貼上；唔扮支援，唔上傳去第三方轉檔。';
function pictureBookPages(scenes){ return (scenes||[]).map((s,i)=>({page:i+1,
 text:s.subtitle||s.dialogue||s.action,readAloud:true,
 plain:'第 '+(i+1)+' 頁：大字顯示，撳朗讀聽廣東話讀出嚟，小朋友跟住睇。'})); }
function bibleStoryPlan(passage,verseText){ return {passage:String(passage||'').slice(0,40),
  verse:String(verseText||'').slice(0,300),locked:true,church:true,ads:false,
  rules:['經文原句鎖定：改寫中心唔准郁，逐字核對先出片',
   '教會模式零廣告：連示範位都唔顯示',
   '戲劇化對白要標明係改編，唔冒充經文原話',
   '譯本要用有權使用嘅版本（例如公版和合本），現代譯本要授權'],
  scenes:[{beat:'經文開場',action:'柔和光線，經文大字出現',subtitle:String(verseText||'').slice(0,60),seconds:6},
   {beat:'故事演繹',action:'按經文次序演繹場景，細節跟原文',subtitle:'',seconds:20},
   {beat:'反思結尾',action:'安靜畫面，一句反思問題',subtitle:String(passage||''),seconds:6}]}; }
function branchGraph(nodes){ const list=(nodes||[]).map((n,i)=>({id:n.id||('n'+(i+1)),
  title:n.title||('節點 '+(i+1)),text:n.text||'',
  choices:(n.choices||[]).map(c=>({label:c.label,to:c.to}))}));
 const ids=new Set(list.map(n=>n.id));
 const broken=list.flatMap(n=>n.choices.filter(c=>!ids.has(c.to))
  .map(c=>n.id+' → '+c.to));
 return {nodes:list,broken,ok:broken.length===0,
  plain:broken.length?'有選擇指向唔存在嘅節點，請修正先匯出。':'分支完整，可以匯出互動 HTML，觀眾㩒選擇決定結局。'}; }
function interactiveHtml(title,graph){ const data=JSON.stringify(graph.nodes)
  .replace(/</g,'\\u003c');
 return '<!DOCTYPE html><html lang="zh-Hant-HK"><head><meta charset="utf-8">'+
 '<meta name="viewport" content="width=device-width,initial-scale=1"><title>'+
 String(title||'互動動畫').replace(/[<>&"]/g,'')+'</title>'+
 '<style>body{font-family:sans-serif;max-width:640px;margin:40px auto;padding:20px;line-height:1.8}'+
 'button{display:block;width:100%;padding:16px;margin:12px 0;font-size:1.1em;border-radius:14px;cursor:pointer}</style></head><body>'+
 '<h1>'+String(title||'互動動畫').replace(/[<>&"]/g,'')+'</h1><div id="app"></div>'+
 '<script>var NODES='+data+';function show(id){var n=NODES.find(function(x){return x.id===id})||NODES[0];'+
 'var h="<h2>"+n.title+"</h2><p>"+n.text+"</p>";'+
 'n.choices.forEach(function(c){h+="<button onclick=\\"show(\'"+c.to+"\')\\">"+c.label+"</button>"});'+
 'if(!n.choices.length)h+="<p>— 結局 —</p><button onclick=\\"show(NODES[0].id)\\">再玩一次</button>";'+
 'document.getElementById("app").innerHTML=h}show(NODES[0].id);<\/script></body></html>'; }
function memoryAlbumPlan(count,theme){ const n=clamp(Number(count)||10,1,60);
 return {photos:n,theme:String(theme||'回憶').slice(0,30),secondsPerPhoto:4,
  totalSeconds:n*4,transitions:['淡入淡出','緩慢推近','滑入'],
  plain:n+' 張相，每張 4 秒，連音樂同字幕變回憶相簿動畫；相只喺你部裝置。'}; }

/* v1.8.0 音效庫/多人配音/口述影像/標題標籤/範本庫 */
const SFX_LIBRARY=[
 {id:'pop',zh:'啵一聲',freq:520,type:'sine',dur:.15},
 {id:'ding',zh:'叮一聲',freq:1320,type:'sine',dur:.4},
 {id:'whoosh',zh:'呼嘯聲',freq:300,type:'sawtooth',dur:.35},
 {id:'drum',zh:'鼓聲',freq:90,type:'triangle',dur:.3},
 {id:'sparkle',zh:'閃爍聲',freq:1760,type:'sine',dur:.5},
 {id:'doorbell',zh:'門鐘',freq:880,type:'sine',dur:.6}];
const SFX_SOURCES=[
 {name:'Pixabay Sound Effects',url:'https://pixabay.com/sound-effects/',note:'免費音效，逐個睇授權'},
 {name:'Freesound',url:'https://freesound.org/',note:'唔同授權，揀 CC0 最穩陣'}];
function voiceRoles(scenes){ const roles={};
 (scenes||[]).forEach(s=>{ const m=String(s.dialogue||'').match(/^([^：:]{1,12})[：:]/);
  const role=m?m[1]:'旁白'; (roles[role]=roles[role]||[]).push(
   {index:s.index,line:String(s.dialogue||s.subtitle||'').replace(/^[^：:]{1,12}[：:]/,'')}); });
 return Object.entries(roles).map(([role,lines])=>({role,lines,
  plain:role+'：共 '+lines.length+' 句，錄好音檔傳返嚟合併。'})); }
function audioDescription(scenes){ return (scenes||[]).map(s=>({index:s.index,
  text:'畫面：'+expandRefs(s.action,[])+'。'+(s.dialogue?'對白：'+s.dialogue+'。':''),
  plain:'口述影像俾視障朋友聽畫面發生咩事，逐鏡朗讀或匯出文字。'})); }
function titleTagHelper(idea,platform){ const base=String(idea||'動畫故事').slice(0,30);
 const tags=['#動畫','#廣東話','#AI動畫','#香港創作'];
 if(/小朋友|兒童|繪本/.test(base))tags.push('#兒童故事','#親子');
 if(/聖經|教會/.test(base))tags.push('#聖經故事','#主日學');
 if(platform==='xiaohongshu')tags.push('#動畫短片');
 return {titles:[base,base+'｜睇到最後有驚喜','用 AI 做咗條動畫：'+base],
  tags,description:base+'\n用逐幀工坊製作，AI 生成內容已披露。\n'+tags.join(' '),
  plain:'標題三款揀一款，標籤唔好堆太多，唔好用誤導字眼。'}; }
function templatePack(project,name){ const clean=stripSecrets(JSON.parse(JSON.stringify(project||{})));
 delete clean.mv; clean.scenes=(clean.scenes||[]).map(s=>({...s,frame:undefined}));
 return {kind:'anistage-template',name:String(name||clean.title||'範本').slice(0,40),
  version:VERSION,project:clean,
  plain:'範本檔案唔含 Key 同音樂，可以傳俾朋友匯入用。'}; }
function templateUnpack(obj){ if(!obj||obj.kind!=='anistage-template'||!obj.project)
  return {ok:false,error:'唔係逐幀工坊範本檔案。'};
 return {ok:true,project:stripSecrets(obj.project)}; }

/* v1.9.0 追更包/內容安全/數據動畫/虛擬主播/雲端備份引導 */
function seriesFollowPack(project){ const eps=(project&&project.series&&project.series.episodes)||[];
 return {title:(project&&project.title)||'系列',episodes:eps.length,
  checklist:['每集封面統一風格，標明第幾集','集尾加下集預告同訂閱提示',
   '發佈時間固定，話俾觀眾知幾時更新','上集回顧一句，唔使觀眾翻睇',
   '留言區置頂下一集日期'],
  schedule:eps.map((e,i)=>({episode:i+1,title:e.title,status:e.status})),
  plain:'追更包：封面、預告、固定時間，觀眾先會追落去。'}; }
const SAFETY_PATTERNS=[
 [/自殺|自殘|割腕/,'涉及自傷內容：唔好詳細描寫方法，加入求助資訊，考慮唔發布'],
 [/色情|裸露|性行為/,'涉及色情內容：兒童受眾絕對唔可以，成人內容要跟平台政策'],
 [/賭博|下注|穩賺|保證回報/,'涉及賭博／投資承諾：唔好保證回報，要加風險提示'],
 [/仇恨|歧視|打死|殺死/,'涉及暴力／仇恨字眼：檢查係咪故事需要，唔好煽動'],
 [/身份證|信用卡|密碼|電話號碼/,'可能含個人資料：發布前刪走，唔好公開']];
function contentSafetyCheck(text,audience){ const s=String(text||'');
 const hits=SAFETY_PATTERNS.filter(([re])=>re.test(s)).map(([,msg])=>msg);
 if(audience==='kids'&&/恐怖|鬼|血/.test(s))hits.push('兒童受眾：恐怖／血腥畫面要刪走或改溫和');
 return {ok:hits.length===0,hits,
  plain:hits.length?'發布前檢查發現要留意嘅地方，逐項改好先發布。':
   '本機關鍵字檢查未發現明顯問題；呢個唔係專業審核，發布責任喺你度，唔肯定就俾多個人睇。'}; }
function dataChartPlan(rows,kind){ const data=(rows||[]).map(r=>({label:String(r.label||'').slice(0,20),
  value:Number(r.value)||0})).filter(r=>r.label);
 const max=Math.max(1,...data.map(r=>r.value));
 return {kind:kind||'bar',data:data.map(r=>({...r,pct:Math.round(r.value/max*100)})),
  scenes:data.map((r,i)=>({index:i+1,beat:'數據 '+(i+1),
   action:(kind==='map'?'地圖標記逐個亮起：':kind==='timeline'?'時間線逐點推進：':'柱形逐支升起：')+r.label,
   subtitle:r.label+'：'+r.value,seconds:3,shotSize:'全景',camera:'靜止',speed:'慢',
   sfx:'叮一聲',assetRefs:[],review:'pending'})),
  plain:'數據要真實有來源，圖表唔好截斷座標誤導觀眾；地圖／時間線同理標明來源年份。'}; }
function virtualPresenterPlan(name,script){ return {name:String(name||'小主播').slice(0,20),
  lines:String(script||'').split('\n').map(x=>x.trim()).filter(Boolean),
  identity:'虛擬主播係原創角色，唔好冒充真人；用真人樣貌聲音要取得同意。',
  scenes:String(script||'').split('\n').map(x=>x.trim()).filter(Boolean).map((line,i)=>({
   index:i+1,beat:'主播講解',action:'虛擬主播望鏡頭講，旁邊出重點字卡',
   dialogue:line,subtitle:line,seconds:clamp(Math.round(line.length/8),3,12),
   shotSize:'中近景',camera:'靜止',speed:'慢',sfx:'',assetRefs:[],review:'pending',lipSync:true}))}; }
const CLOUD_BACKUP_STEPS=[
 '匯出項目 JSON（唔含 Key）同範本檔案',
 '上載去你自己嘅雲端（Google Drive／iCloud／OneDrive），用你自己帳號',
 '檔名加日期，例如 anistage-backup-2026-12-19.json',
 'Key 唔好放雲端文件；換裝置重新喺 Key 中心輸入',
 '本平台冇後端，唔會自動同步去我哋伺服器；備份由你自己管理'];

/* v2.0.0 範本/旅遊/招聘宣傳/字幕翻譯配音/舊相修復 */
const LIFE_TEMPLATES=[
 {id:'wedding',zh:'婚禮',beats:['童年相遇','成長故事','相識相戀','求婚一刻','婚禮祝福'],
  note:'三生三世／由細到大敘事，相片加旁白最感動；肖像同意要齊。'},
 {id:'banquet',zh:'壽宴',beats:['壽星介紹','人生回顧','家人祝福','切蛋糕','大合照'],
  note:'大字幕、慢節奏，長者睇得舒服。'},
 {id:'graduation',zh:'畢業',beats:['入學第一日','校園回憶','師友情誼','畢業典禮','未來展望'],
  note:'同學相要得到同意先公開。'}];
function lifeTemplatePlan(id,names){ const t=LIFE_TEMPLATES.find(x=>x.id===id)||LIFE_TEMPLATES[0];
 return {id:t.id,zh:t.zh,note:t.note,names:String(names||'').slice(0,60),
  scenes:t.beats.map((b,i)=>({index:i+1,beat:b,
   action:b+'：相片慢慢推近，柔和音樂',subtitle:(names?names+' · ':'')+b,
   seconds:6,shotSize:'中景',camera:'緩慢推近',speed:'慢',sfx:'',assetRefs:[],review:'pending'}))}; }
function travelPlan(destination,days){ const d=clamp(Number(days)||3,1,14);
 const place=String(destination||'目的地').slice(0,30);
 const scenes=[{index:1,beat:'出發',action:'地圖飛向'+place,subtitle:'去'+place+'啦！',seconds:4,
  shotSize:'全景',camera:'推近',speed:'快',sfx:'',assetRefs:[],review:'pending'}];
 for(let i=1;i<=d;i++)scenes.push({index:i+1,beat:'第 '+i+' 日',
  action:place+' 第 '+i+' 日行程亮點，相片加地標動畫',subtitle:'Day '+i,
  seconds:8,shotSize:'全景',camera:'平移',speed:'慢',sfx:'',assetRefs:[],review:'pending'});
 scenes.push({index:d+2,beat:'回程',action:'夕陽下揮手道別',subtitle:'下次再嚟',seconds:4,
  shotSize:'遠景',camera:'拉遠',speed:'慢',sfx:'',assetRefs:[],review:'pending'});
 return {destination:place,days:d,scenes,
  plain:'旅遊行程動畫：地圖開場、逐日亮點、回程收尾；相片自己上載，唔好用未授權旅遊相。'}; }
function promoPlan(kind,org,detail){ const map={recruit:'招聘',event:'活動宣傳'};
 return {kind,zh:map[kind]||'宣傳',org:String(org||'機構').slice(0,40),
  disclosure:'招聘／活動資料要真實：職位、日期、地點、聯絡方法唔好誇大；唔好歧視性要求。',
  scenes:[{index:1,beat:'鈎子',action:'大字問題開場',subtitle:kind==='recruit'?'想加入我哋？':'一齊嚟玩啦！',
   seconds:3,shotSize:'中景',camera:'推近',speed:'快',sfx:'',assetRefs:[],review:'pending'},
   {index:2,beat:'詳情',action:'逐項字卡出現',subtitle:String(detail||'詳情見內文').slice(0,60),
    seconds:8,shotSize:'中景',camera:'靜止',speed:'慢',sfx:'',assetRefs:[],review:'pending'},
   {index:3,beat:'行動呼籲',action:org+' 標誌定格',subtitle:'㩒連結報名／申請',seconds:3,
    shotSize:'近景',camera:'靜止',speed:'慢',sfx:'',assetRefs:[],review:'pending'}]}; }
const SUBTITLE_TRANSLATE_NOTE='上載影片只喺本機播放同抽時間軸；自動轉寫翻譯要用戶自己 Key（例如 Groq Whisper 免費層）或本地 Whisper，傳送前預覽，誠實標示準確度，唔扮即時翻譯。配音用瀏覽器朗讀或自己 Key TTS。';
function oldPhotoPlan(){ return {local:'本機濾鏡：提高對比、輕微上色、銳化，即時預覽，唔係 AI 修復。',
  handoff:'真修復／上色：ComfyUI 修復工作流或自己 Key 圖生圖，交接包逐張處理。',
  consent:'舊相有人像，公開前考慮家人同意；唔好用修復相冒充歷史證據。'}; }

/* v2.1.0 長片精華輕量/兒童創作/寵物配音 */
function highlightPlan(transcript,targetSec){ const units=splitUnits(String(transcript||''))
 .filter(u=>u.trim().length>6);
 const scored=units.map((u,i)=>({u,i,score:(/重要|記住|所以|結果|第一次|終於|笑|喊|感動/.test(u)?3:0)+
  Math.min(2,u.length/60)}));
 const target=clamp(Number(targetSec)||60,15,300);
 const picked=scored.sort((a,b)=>b.score-a.score).slice(0,Math.max(3,Math.round(target/8)))
  .sort((a,b)=>a.i-b.i);
 return {scenes:picked.map((x,i)=>({index:i+1,beat:'精華 '+(i+1),
   action:'原片精華片段動畫化包裝，大字字幕',subtitle:x.u.trim().slice(0,50),
   dialogue:x.u.trim().slice(0,80),seconds:Math.round(target/Math.max(1,picked.length)),
   shotSize:'中景',camera:'推近',speed:'快',sfx:'',assetRefs:[],review:'pending'})),
  division:'分工講清：呢度只做動畫化精華＋字幕包裝；深度剪輯（多機位、精細調色、長片重剪）請用《精剪工坊 EssenceCut Studio》，唔重複造輪。'}; }
const KIDS_CREATE_RULES=['家長／教師陪同先用','零廣告，連示範位都唔顯示',
 '收起 Key 中心同發布連結','大掣大字，唔排名唔扣分，答錯冇懲罰',
 '唔收集小朋友個人資料，作品只存裝置'];
function kidsCreatePlan(){ return {audience:'kids',ads:false,rules:KIDS_CREATE_RULES,
  starters:['我嘅寵物去冒險','彩虹橋上面有咩','小機械人學煮飯','海底學校一日']}; }
const PET_VOICES=[['cat','貓貓聲',900],['dog','狗狗聲',300],['bird','雀仔聲',1800],['rabbit','兔仔聲',1200]];
function petVoicePlan(pet,name,lines){ const pv=PET_VOICES.find(x=>x[0]===pet)||PET_VOICES[0];
 return {pet:pv[0],zh:pv[1],freq:pv[2],name:String(name||'小寵物').slice(0,20),
  scenes:String(lines||'').split('\n').map(x=>x.trim()).filter(Boolean).map((line,i)=>({
   index:i+1,beat:'寵物講嘢',action:pv[1]+'主角望鏡頭，嘴巴郁下郁下',
   dialogue:line,subtitle:line,seconds:4,shotSize:'近景',camera:'靜止',speed:'慢',
   sfx:pv[1],assetRefs:[],review:'pending',lipSync:true})),
  note:'寵物聲係本機合成趣聲加字幕，唔係真寵物講嘢；唔好用嚟冒充真人。'}; }

/* v2.2.0 素材庫中心 */
const MATERIAL_SOURCES={
 sfx:[{name:'Pixabay Sound Effects',url:'https://pixabay.com/sound-effects/',license:'Pixabay 授權，逐個睇條款',commercial:'多數可商用，唔好原封轉售'},
  {name:'Freesound',url:'https://freesound.org/',license:'唔同 CC 授權，揀 CC0 最穩陣',commercial:'跟每項授權'}],
 music:[{name:'Pixabay Music',url:'https://pixabay.com/music/',license:'Pixabay 授權，逐首睇',commercial:'多數可商用'},
  {name:'Free Music Archive',url:'https://freemusicarchive.org/',license:'唔同 CC 授權，要署名就署名',commercial:'跟每首授權'},
  {name:'Incompetech',url:'https://incompetech.com/music/royalty-free/',license:'多數 CC BY 要署名',commercial:'署名後可商用'}],
 video:[{name:'Pexels Videos',url:'https://www.pexels.com/videos/',license:'Pexels 授權',commercial:'可商用，唔好賣原片'},
  {name:'Pixabay Videos',url:'https://pixabay.com/videos/',license:'Pixabay 授權',commercial:'多數可商用'},
  {name:'Coverr',url:'https://coverr.co/',license:'Coverr 授權，逐條睇',commercial:'跟條款'}],
 image:[{name:'Pexels Photos',url:'https://www.pexels.com/',license:'Pexels 授權',commercial:'可商用'},
  {name:'Unsplash',url:'https://unsplash.com/',license:'Unsplash 授權',commercial:'可商用，唔好賣原圖'}],
 overlay:[{name:'Pixabay 轉場／疊加搜尋',url:'https://pixabay.com/videos/search/overlay/',license:'Pixabay 授權',commercial:'多數可商用'}]};
const MATERIAL_NOTE='唔捆綁他人素材入程式；去來源網站自己下載再匯入，或者用自己 API Key 搜尋（Key 只存裝置）。每項素材記錄來源同授權，發布前逐項核對。';
function materialRecord(name,kind,source,license,tags){ return {id:'m'+Date.now(),
 name:String(name||'素材').slice(0,60),kind:kind||'image',
 source:String(source||'自己上載').slice(0,60),
 license:String(license||'自己擁有').slice(0,80),
 tags:String(tags||'').split(/[,，\s]+/).filter(Boolean).slice(0,8),favorite:false}; }
function materialSearch(list,query){ const q=String(query||'').trim().toLowerCase();
 if(!q)return list||[];
 return (list||[]).filter(m=>(m.name+' '+m.kind+' '+(m.tags||[]).join(' '))
  .toLowerCase().includes(q)); }
function licenseLedger(project){ const mats=(project&&project.materials)||[];
 return mats.map(m=>({name:m.name,kind:m.kind,source:m.source,license:m.license,
  line:m.name+'（'+m.kind+'）來源：'+m.source+'，授權：'+m.license})); }

/* v2.3.0 Key 槽位擴充：預設5最多20、用途分組、後備切換 */
const KEY_GROUPS=[
 {id:'writer',zh:'編劇'},{id:'image',zh:'生圖'},{id:'video',zh:'影片'},
 {id:'voice',zh:'旁白'},{id:'music',zh:'音樂音效'},{id:'materials',zh:'素材庫'},
 {id:'reviewer',zh:'審核'},{id:'local',zh:'本地 Agent'}];
const KEY_SLOT_DEFAULT=5,KEY_SLOT_MAX=20;
function keySlotCount(requested){ return clamp(Number(requested)||KEY_SLOT_DEFAULT,
 KEY_SLOT_DEFAULT,KEY_SLOT_MAX); }
function keyRouteOrder(slots,role){ const rank=k=>{ const pv=PROVIDERS.find(x=>x.id===k.provider);
  if(k.role==='local'||(pv&&pv.kind==='local'))return 0;
  if(pv&&pv.kind==='free')return 1; if(!k.unitPrice)return 2; return 3; };
 return (slots||[]).map((k,i)=>({k,i})).filter(x=>x.k&&(x.k.key||x.k.role==='local')&&
  (x.k.role===role||(x.k.roles||[]).includes(role)||role==='local'&&x.k.role==='local'))
  .sort((a,b)=>rank(a.k)-rank(b.k)||(a.k.unitPrice||0)-(b.k.unitPrice||0))
  .map(x=>x.i); }
function keyFallbackPlan(slots,role){ const order=keyRouteOrder(slots,role);
 return {order,plain:order.length?
  '免費／本地優先路由：先用第 '+(order[0]+1)+' 槽，額度用完或失敗自動轉後備'+
  (order.length>1?'（後備槽位：'+order.slice(1).map(i=>i+1).join('、')+'）':'')+'，唔中斷製作。':
  '呢個用途未設定 Key，本機基本功能照用。'}; }
function recommendedKeyCombo(){ return [
 {role:'local',zh:'本地 Agent（私隱優先，免費）'},
 {role:'writer',zh:'編劇：Groq 免費層'},
 {role:'image',zh:'生圖：Cloudflare Workers AI 免費額度'},
 {role:'voice',zh:'旁白：瀏覽器本機朗讀，唔使 Key'},
 {role:'video',zh:'影片：先樣片，之後自己 Key 或本地 ComfyUI'}]; }

/* v2.4.0 Concat 借鑑：特效預覽/關鍵幀曲線/本地AI模型引導/多軌/MCP匯出/4K分級 */
const EFFECT_CARDS=[
 {id:'fade',zh:'淡入淡出',kind:'transition',preview:'opacity 0→1'},
 {id:'slide',zh:'滑入',kind:'transition',preview:'translateX 100%→0'},
 {id:'zoom',zh:'推近',kind:'effect',preview:'scale 1→1.3'},
 {id:'shake',zh:'輕震',kind:'effect',preview:'translate ±4px'},
 {id:'glow',zh:'柔光',kind:'effect',preview:'brightness 1.2 blur'},
 {id:'bw',zh:'黑白回憶',kind:'effect',preview:'grayscale 100%'}];
function keyframeCurve(points,t){ const pts=(points||[]).slice().sort((a,b)=>a.t-b.t);
 if(!pts.length)return 0; if(t<=pts[0].t)return pts[0].v;
 if(t>=pts[pts.length-1].t)return pts[pts.length-1].v;
 for(let i=1;i<pts.length;i++){ if(t<=pts[i].t){ const a=pts[i-1],b=pts[i];
  const ratio=(t-a.t)/Math.max(.0001,b.t-a.t);
  const eased=ratio*ratio*(3-2*ratio);
  return Math.round((a.v+(b.v-a.v)*eased)*1000)/1000; } }
 return pts[pts.length-1].v; }
const KEYFRAME_TRACKS=['位置','縮放','透明度','音量'];
const LOCAL_AI_MODELS=[
 {id:'whisper',zh:'本地 AI 字幕（Whisper）',size:'約 75MB–1.5GB 按模型',use:'下載一次，離線轉寫字幕'},
 {id:'rembg',zh:'本地去背（rembg/U2Net）',size:'約 170MB',use:'下載一次，離線去背'},
 {id:'demucs',zh:'人聲分離（Demucs）',size:'約 300MB+',use:'分開人聲同伴奏；只處理自己有權音樂'}];
function multitrackPlan(scenes){ let t=0; const video=[],subtitle=[],audio=[];
 (scenes||[]).forEach(s=>{ video.push({index:s.index,start:t,end:t+s.seconds,label:s.beat||''});
  if(s.subtitle||s.dialogue)subtitle.push({index:s.index,start:t,end:t+s.seconds,
   label:(s.subtitle||s.dialogue).slice(0,20)});
  audio.push({index:s.index,start:t,end:t+s.seconds,label:s.sfx||'旁白/音樂'});
  t+=s.seconds; });
 return {tracks:[{id:'video',zh:'畫面軌',items:video},
  {id:'subtitle',zh:'字幕軌',items:subtitle},{id:'audio',zh:'聲音軌',items:audio}],
  total:t,plain:'多軌時間軸：畫面、字幕、聲音分開睇，邊度唔對齊一眼見到。'}; }
function mcpProjectExport(project){ const clean=stripSecrets(JSON.parse(JSON.stringify(project||{})));
 delete clean.mv;
 return {format:'anistage-mcp-project',version:VERSION,
  instructions:'俾 AI Agent（MCP）接力剪輯：scenes 係分鏡，改 action/dialogue/seconds 後匯入返逐幀工坊。唔含 Key。',
  project:clean}; }
function outputTiers(){ return [
 {id:'free',zh:'免費本機樣片',res:'720p',watermark:'無水印',cost:'免費'},
 {id:'hd',zh:'高清輸出',res:'1080p',watermark:'無水印',cost:'本機免費／AI 生成用自己 Key'},
 {id:'4k',zh:'4K 輸出',res:'2160p',watermark:'無水印',cost:'本機渲染慢；AI 生成按供應商收費'}]; }


/* v2.5.0 MoneyPrinterTurbo 借鑑（MIT，借鑑模式唔抄碼）：一鍵成片/批量變體/字幕樣式/TTS停頓/素材匹配/交接包 */
const ONECLICK_STEPS=[
 {id:'script',zh:'寫劇本',plain:'按主題自動寫好逐段旁白，唔啱可以逐句改。'},
 {id:'keywords',zh:'搵素材關鍵詞',plain:'逐段自動抽搜尋字，俾素材庫搵畫面。'},
 {id:'materials',zh:'配素材',plain:'自己素材庫有就自動配，冇就俾關鍵詞去免費來源下載。'},
 {id:'voice',zh:'配音',plain:'瀏覽器本機朗讀免費試聽；想要靚聲用自己 Key 或錄自己聲。'},
 {id:'subtitle',zh:'字幕',plain:'逐句字幕加樣式，逐字高亮跟住讀。'},
 {id:'music',zh:'配樂',plain:'本機簡單配樂或自己有權用嘅音樂，音量自動壓低唔蓋人聲。'},
 {id:'preview',zh:'出樣片',plain:'免費本機樣片先睇，滿意先出高清，唔浪費額度。'}];
const KEYWORD_DICT=[['海邊','beach ocean'],['海','ocean sea'],['山','mountain'],['城市','city street'],
 ['香港','hong kong city'],['學校','school classroom'],['小朋友','children playing'],['兒童','children'],
 ['貓','cat'],['狗','dog'],['寵物','pet'],['食物','food cooking'],['煮飯','cooking kitchen'],
 ['旅行','travel journey'],['飛機','airplane travel'],['火車','train'],['森林','forest nature'],
 ['雨','rain'],['雪','snow winter'],['生日','birthday party'],['婚禮','wedding'],
 ['運動','sports exercise'],['跑步','running'],['游水','swimming'],['音樂','music concert'],
 ['讀書','reading book'],['工作','office work'],['家庭','family home'],['夜晚','night city lights'],
 ['日出','sunrise'],['日落','sunset'],['太空','space stars'],['機械人','robot'],
 ['聖經','bible church'],['教會','church'],['農場','farm'],['花','flowers garden']];
function extractKeywords(text,topic){ const src=String(text||'')+' '+String(topic||'');
 const hits=KEYWORD_DICT.filter(([zh])=>src.includes(zh)).map(([,en])=>en);
 const en=(src.match(/[A-Za-z][A-Za-z ]{2,30}/g)||[]).map(x=>x.trim().toLowerCase()).slice(0,2);
 const out=[...new Set([...hits,...en])].slice(0,3);
 return out.length?out:['animation story background']; }
function oneClickPlan(topic,opts){ const o=opts||{};
 const duration=clamp(Number(o.duration)||60,15,600);
 const ratio=o.ratio||'9:16';
 const proj={idea:cleanIdea(topic)||'一個小角色嘅一日',duration,ratio,
  style:o.style||'flat-mg',voiceLang:o.voiceLang||'yue',
  characters:o.characters||[{name:'主角'}]};
 const gen=generateScript(proj);
 const scenes=gen.scenes.map(sc=>({...sc,
  keywords:extractKeywords(sc.action+' '+sc.dialogue,topic),
  material:null,clip:null}));
 return {topic:proj.idea,duration,ratio,style:proj.style,steps:ONECLICK_STEPS,
  scenes,subtitleStyle:o.subtitleStyle||'bold-yellow',
  music:o.music||'本機輕快配樂（自動壓低唔蓋人聲）',
  plain:'一鍵成片：輸入主題，系統逐步寫劇本、配素材、配音、字幕、配樂、出樣片；每步都可以改，唔使識術語。素材要自己有權用，唔好用未授權片段公開發布。'}; }
const VARIANT_HOOKS=['問題開場：你有冇試過……','數字開場：3 個你唔知嘅事','故事開場：嗰一日，主角……',
 '對比開場：以前同而家','懸念開場：最後一刻先知答案','共鳴開場：係咪好似你？'];
const VARIANT_PLATFORMS=[{id:'shorts',zh:'Shorts/Reels/TikTok',ratio:'9:16',duration:45},
 {id:'youtube',zh:'YouTube',ratio:'16:9',duration:120},
 {id:'xiaohongshu',zh:'小紅書',ratio:'3:4',duration:60},
 {id:'facebook',zh:'Facebook',ratio:'1:1',duration:60}];
function batchVariants(topic,count,opts){ const n=clamp(Number(count)||3,1,12);
 const base=(opts&&opts.duration)||60;
 return Array.from({length:n},(_,i)=>{ const pf=VARIANT_PLATFORMS[i%VARIANT_PLATFORMS.length];
  const duration=i===0?base:pf.duration;
  return {id:'v'+(i+1),title:String(topic||'主題').slice(0,30)+'（變體 '+(i+1)+'）',
   hook:VARIANT_HOOKS[i%VARIANT_HOOKS.length],platform:pf.zh,ratio:pf.ratio,duration,
   plan:oneClickPlan(topic,{duration,ratio:pf.ratio,style:opts&&opts.style})}; }); }
function taskHistoryReducer(history,action){ const h=(history||[]).map(x=>({...x}));
 if(action.type==='add')h.unshift({id:'t'+Date.now()+'-'+h.length,title:action.title||'未命名任務',
  kind:action.kind||'oneclick',status:action.status||'完成',at:action.at||new Date().toISOString(),
  detail:action.detail||''});
 if(action.type==='remove')return h.filter(x=>x.id!==action.id);
 if(action.type==='clear')return [];
 return h.slice(0,50); }
const SUBTITLE_STYLES=[
 {id:'bold-yellow',zh:'粗體黃字黑邊',font:'"Noto Sans TC",sans-serif',size:34,color:'#ffe600',stroke:'#000',strokeWidth:6,bg:'transparent',highlight:'#ff7a00'},
 {id:'clean-white',zh:'清爽白字',font:'"Noto Sans TC",sans-serif',size:30,color:'#ffffff',stroke:'#222',strokeWidth:4,bg:'rgba(0,0,0,.45)',highlight:'#7ee0ff'},
 {id:'kids-round',zh:'兒童圓體大字',font:'"Baloo","Noto Sans TC",sans-serif',size:40,color:'#fff',stroke:'#e5533d',strokeWidth:7,bg:'transparent',highlight:'#ffd23f'},
 {id:'serif-elegant',zh:'優雅襯線',font:'"Noto Serif TC",serif',size:30,color:'#fff8e7',stroke:'#333',strokeWidth:3,bg:'rgba(0,0,0,.35)',highlight:'#ffb020'},
 {id:'neon',zh:'霓虹夜市',font:'"Noto Sans TC",sans-serif',size:32,color:'#00ffd5',stroke:'#12002e',strokeWidth:5,bg:'transparent',highlight:'#ff2ea6'}];
function subtitleStyleById(id){ return SUBTITLE_STYLES.find(s=>s.id===id)||SUBTITLE_STYLES[0]; }
function subtitleStyleCss(id){ const s=subtitleStyleById(id);
 return 'font-family:'+s.font+';font-size:'+s.size+'px;font-weight:800;color:'+s.color+
  ';-webkit-text-stroke:'+Math.max(1,Math.round(s.strokeWidth/3))+'px '+s.stroke+
  ';text-shadow:2px 2px 0 '+s.stroke+',-1px -1px 0 '+s.stroke+
  ';background:'+s.bg+';padding:4px 12px;border-radius:10px;line-height:1.35;text-align:center'; }
function wordHighlight(text,progress){ const chars=[...String(text||'')];
 const lit=Math.round(clamp(Number(progress)||0,0,1)*chars.length);
 return chars.map((ch,i)=>({ch,lit:i<lit})); }
function parseTtsPauses(text){ const src=String(text||'');
 const parts=src.split(/\[pause(?::([\d.]+))?\]/i);
 const segments=[]; let totalPause=0;
 for(let i=0;i<parts.length;i+=2){ const t=(parts[i]||'').trim();
  const pause=i+1<parts.length?clamp(Number(parts[i+1])||0.6,0.1,5):0;
  if(t||pause){segments.push({text:t,pauseAfter:pause}); totalPause+=pause;} }
 return {segments,totalPause:Math.round(totalPause*10)/10,
  plainText:segments.map(s=>s.text).join(' '),
  guide:'喺想停頓嘅地方打 [pause]（預設停 0.6 秒）或者 [pause:1.5]（停 1.5 秒），朗讀會跟住停，字幕時間自動計埋。'}; }
function ttsPreviewPlan(scenes){ const lines=(scenes||[]).map(sc=>{
  const raw=String(sc.dialogue||sc.subtitle||'').replace(/^[^：:]{1,12}[：:]/,'');
  const parsed=parseTtsPauses(raw);
  const speakSec=Math.max(1,Math.round(parsed.plainText.length/4.5*10)/10);
  return {index:sc.index,text:raw,segments:parsed.segments,
   estSeconds:Math.round((speakSec+parsed.totalPause)*10)/10}; }).filter(l=>l.text);
 return {lines,totalSeconds:Math.round(lines.reduce((a,l)=>a+l.estSeconds,0)*10)/10,
  plain:'完整試聽：逐句朗讀連停頓，唔啱就改劇本或加 [pause] 再試。'}; }
function seededShuffle(list,seed){ const arr=(list||[]).slice(); let s=Number(seed)||42;
 const rnd=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648;};
 for(let i=arr.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
 return arr; }
function matchMaterials(scenes,materials,opts){ const o=opts||{};
 const mode=o.mode==='sequential'?'sequential':'random';
 const fit=o.fit==='letterbox'?'letterbox':'fill';
 const transition=o.transition||'淡入淡出';
 const pool=(materials||[]).filter(m=>['video','image'].includes(m.kind));
 const ordered=mode==='random'?seededShuffle(pool,o.seed):pool.slice();
 return (scenes||[]).map((sc,i)=>{
  const keywords=sc.keywords||extractKeywords(sc.action+' '+sc.dialogue,'');
  const scored=ordered.map(m=>({m,score:keywords.reduce((a,k)=>
   a+((m.name+' '+(m.tags||[]).join(' ')).toLowerCase()
    .split(/\s+/).some(w=>k.toLowerCase().includes(w)&&w.length>2)?1:0),0)}))
   .sort((a,b)=>b.score-a.score);
  const pick=scored.length&&scored[0].score>0?scored[0].m:
   (ordered.length?ordered[i%ordered.length]:null);
  const clipDur=pick?clamp(Number(pick.duration)||sc.seconds,1,120):sc.seconds;
  const speed=Math.round(clamp(clipDur/Math.max(1,sc.seconds),0.5,2)*100)/100;
  return {...sc,keywords,material:pick?{id:pick.id,name:pick.name,source:pick.source,license:pick.license}:null,
   clip:{seconds:sc.seconds,sourceSeconds:clipDur,speed,transition,fit,
    fitZh:fit==='fill'?'裁切填滿畫面':'留邊唔裁切',
    plain:pick?('用「'+pick.name+'」，'+(fit==='fill'?'裁切填滿':'留邊')+'，速度 ×'+speed+'，轉場「'+transition+'」')
     :('未有自己素材：去素材庫用關鍵詞「'+keywords.join(' / ')+'」搵免費授權片段下載匯入。')}}; }); }
function settingsExport(settings,project){ const clean=stripSecrets(JSON.parse(JSON.stringify(
 {settings:settings||{},project:project?{title:project.title,style:project.style,
  ratio:project.ratio,duration:project.duration,subtitleStyle:project.subtitleStyle}:null})));
 return {kind:'anistage-settings',version:VERSION,...clean,
  plain:'設定檔案唔含任何 Key，可以傳去另一部裝置匯入；Key 要喺嗰部裝置重新輸入。'}; }
function settingsImport(obj){ if(!obj||obj.kind!=='anistage-settings')
  return {ok:false,error:'唔係逐幀工坊設定檔案。'};
 const clean=stripSecrets(obj);
 return {ok:true,settings:clean.settings||{},project:clean.project||null}; }
function handoffPack(project,settings){ const clean=stripSecrets(JSON.parse(JSON.stringify(project||{})));
 delete clean.mv;
 const scenes=(clean.scenes||[]).map(sc=>({index:sc.index,seconds:sc.seconds,
  action:sc.action,dialogue:sc.dialogue,subtitle:sc.subtitle,
  keywords:sc.keywords||extractKeywords(sc.action+' '+sc.dialogue,clean.idea),
  material:sc.material||null,clip:sc.clip||null}));
 return {format:'anistage-handoff',version:VERSION,
  title:clean.title||'未命名',ratio:clean.ratio||'9:16',duration:clean.duration||60,
  style:clean.style,subtitleStyle:clean.subtitleStyle||'bold-yellow',
  settings:settingsExport(settings||{},clean).settings,scenes,
  licenseLedger:licenseLedger(clean),
  instructions:'俾用戶自己 Agent／桌面工具接力：按 scenes 逐段生成或剪輯，keywords 係素材搜尋字，clip 係時長/速度/轉場/裁切。唔含 Key；素材授權見 licenseLedger，發布前逐項核對。'}; }
function cliHandoffText(project){ const pack=handoffPack(project,{});
 const lines=['# 逐幀工坊 CLI 交接（俾自己桌面工具／Agent 用，唔含 Key）',
  '# 1. 將 anistage-handoff.json 放喺工作資料夾',
  '# 2. 逐段按 keywords 搵自己有權用嘅素材，按 clip.seconds 裁切、clip.speed 調速',
  '# 3. 用 FFmpeg 合併（範例，自己改路徑）：',
  'ffmpeg -f concat -safe 0 -i clips.txt -c:v libx264 -c:a aac output.mp4',
  '# 分鏡清單：'];
 pack.scenes.forEach(sc=>lines.push('# 第'+sc.index+'段 '+sc.seconds+'秒 關鍵詞:'+
  sc.keywords.join(',')+' 字幕:'+String(sc.subtitle||sc.dialogue||'').slice(0,40)));
 lines.push('# 素材授權逐項核對先發布；唔好用未授權片段。');
 return lines.join('\n'); }


/* MoneyPrinterTurboEasy 借鑑（無明確授權，唔抄碼唔下載 exe）：免安裝即用/參數預設/文案黃金鏈路 */
const PRESET_PROFILES=[
 {id:'kids-story',zh:'兒童故事',rate:0.9,pitch:1.15,ratio:'16:9',subtitleStyle:'kids-round',plain:'慢啲、聲線活潑、大字幕，小朋友跟到。'},
 {id:'shorts-fast',zh:'短片快節奏',rate:1.15,pitch:1.0,ratio:'9:16',subtitleStyle:'bold-yellow',plain:'語速快、直版、粗體黃字，手機碌到都停低睇。'},
 {id:'elder-calm',zh:'長者慢讀',rate:0.8,pitch:0.95,ratio:'16:9',subtitleStyle:'clean-white',plain:'慢慢讀、大字、橫版電視睇。'},
 {id:'product-ad',zh:'產品廣告',rate:1.05,pitch:1.0,ratio:'9:16',subtitleStyle:'bold-yellow',plain:'頭三秒鈎子、賣點逐項、結尾行動呼籲。'},
 {id:'church-teach',zh:'教會教學',rate:0.92,pitch:1.0,ratio:'16:9',subtitleStyle:'serif-elegant',plain:'溫和語速、優雅字幕、投影大畫面，零廣告。'}];
function presetProfile(id){ return PRESET_PROFILES.find(x=>x.id===id)||PRESET_PROFILES[1]; }
function goldenCopyChain(product,audience){ const name=String(product||'產品').slice(0,30);
 const who=String(audience||'你').slice(0,20);
 return {product:name,chain:['吸引注意','建立信任','引導行動'],
  scenes:[
   {index:1,beat:'吸引注意',action:'大字問題加產品特寫，頭三秒鈎住',dialogue:who+'，係咪成日遇到呢個煩惱？[pause:0.4]睇下'+name+'點幫你。',subtitle:'係咪成日遇到呢個煩惱？',seconds:4,shotSize:'近景',camera:'急推近',speed:'快',sfx:'叮一聲',assetRefs:[],review:'pending',lipSync:true},
   {index:2,beat:'建立信任',action:'真實使用畫面加用家心聲，唔誇大',dialogue:'好多用家用完都話方便咗。[pause]資料同效果以真實為準，唔好誇大承諾。',subtitle:'真實用家，唔誇大',seconds:8,shotSize:'中景',camera:'跟拍',speed:'慢',sfx:'',assetRefs:[],review:'pending',lipSync:true},
   {index:3,beat:'引導行動',action:'產品定格加連結提示',dialogue:'㩒下面連結了解更多，啱先買，唔啱唔使勉強。',subtitle:'㩒連結了解更多',seconds:4,shotSize:'近景',camera:'靜止',speed:'慢',sfx:'',assetRefs:[],review:'pending',lipSync:true}],
  plain:'文案黃金鏈路：吸引注意→建立信任→引導行動。信任段唔好作假見證、唔好保證效果；價格優惠要真實。'}; }
const EASY_RISK_NOTE='唔好下載來源不明 exe：可能夾帶廣告、惡意程式或共用內置 Key（限速、封號、安全風險，Key 唔係你嘅隨時失效）。逐幀工坊開連結即用、唔使安裝，用戶自己 Key 只存自己裝置。';


return {VERSION,PRESET_PROFILES,presetProfile,goldenCopyChain,EASY_RISK_NOTE,ONECLICK_STEPS,extractKeywords,oneClickPlan,VARIANT_HOOKS,VARIANT_PLATFORMS,batchVariants,taskHistoryReducer,SUBTITLE_STYLES,subtitleStyleById,subtitleStyleCss,wordHighlight,parseTtsPauses,ttsPreviewPlan,seededShuffle,matchMaterials,settingsExport,settingsImport,handoffPack,cliHandoffText,EFFECT_CARDS,KEYFRAME_TRACKS,keyframeCurve,LOCAL_AI_MODELS,multitrackPlan,mcpProjectExport,outputTiers,KEY_GROUPS,KEY_SLOT_DEFAULT,KEY_SLOT_MAX,keySlotCount,keyRouteOrder,keyFallbackPlan,recommendedKeyCombo,MATERIAL_SOURCES,MATERIAL_NOTE,materialRecord,materialSearch,licenseLedger,highlightPlan,KIDS_CREATE_RULES,kidsCreatePlan,PET_VOICES,petVoicePlan,LIFE_TEMPLATES,lifeTemplatePlan,travelPlan,promoPlan,SUBTITLE_TRANSLATE_NOTE,oldPhotoPlan,seriesFollowPack,contentSafetyCheck,dataChartPlan,virtualPresenterPlan,CLOUD_BACKUP_STEPS,SFX_LIBRARY,SFX_SOURCES,voiceRoles,audioDescription,titleTagHelper,templatePack,templateUnpack,docToScenes,DOC_FORMAT_NOTE,pictureBookPages,bibleStoryPlan,branchGraph,interactiveHtml,memoryAlbumPlan,chromaKeyPixel,doodlePlan,upscalePlan,batchQueueReducer,publishReminder,dueReminders,TRANSITIONS,timelineTrim,timelineSplit,timelineSpeed,karaokeCues,coverVariants,whiteboardPlan,productAdPlan,shareEncode,shareDecode,SHARE_WARNING,PHOTO_MOTIONS,photoMotionPlan,narrationAlign,FESTIVALS,greetingPlan,comicPanels,comicSvg,VIDEO_API_PROVIDERS,videoApiRequest,MV_SECTIONS,parseLyrics,estimateBpmFromOnsets,energyProfile,mvSectionPlan,lyricCues,adjustLyricCue,buildMvSrt,mvStoryboard,MV_FREE_MUSIC_SOURCES,MV_COPYRIGHT_RULES,mvGuideSteps,adVisible,STORY_BG_QUESTIONS,emptyBackground,backgroundCard,extractStoryBackground,applyBackgroundToBible,PLATFORM_PRESETS,platformPlan,safeMarginAdvice,applyCameraStack,buildSlotPrompt,remakeTemplate,costButtonLabel,GUIDE_STEPS,guideProgress,SPECIAL_GUIDES,NOVICE_MISSIONS,missionProgress,episodeCountOptions,suggestEpisodeCountWithReason,resizeEpisodes,PLAIN_TERMS,plainify,recommendChoice,plainError,NOVICE_CHECKLIST,moveToTrash,restoreFromTrash,CAMERA_PRESETS,CAMERA_BODY_PRESETS,applyCameraPreset,identityCard,OSS_CATEGORIES,OPEN_SOURCE_RESOURCES,ossByCategory,ossWarnings,COMFY_WORKFLOWS,COMFY_PRESETS,comfyPickWorkflow,comfyAutoParams,comfyTranslateError,COMFY_MODEL_FOLDERS,comfyHealthCheck,comfyInstallerScript,comfyPlainStatus,comfyCloudFallbackAdvice,comfyWorkflowTemplate,fillComfyWorkflow,comfyParamsFromProject,inspectComfyWorkflow,comfyQueueReducer,parseComfySystemStats,comfyConnectionError,defaultStyleRecipe,freezeStyleBible,styleRecipeText,characterAnchors,anchorText,checkModelSwitch,selectGoldenReferences,QC_ITEMS,scoreShotQC,fixPromptForShot,retakeQueue,consistencyDashboard,GENERATION_STRATEGY,SHOT_SIZES,CAMERA_ANGLES,FOCAL_FEELS,COMPOSITIONS,LIGHTINGS,COLOR_TONES,sceneEmotion,rhythmData,colorScript,continuityRules,storyboardSuggestions,applyStoryboardSuggestion,moveShot,CHARACTER_SPEC_FIELDS,characterSpecScore,silhouetteCheck,childSafetyCheck,characterPromptPack,consistencyChecklist,REF_MODEL_GUIDE,buildReferencePack,COST_MODELS,estimateCostRange,PUBLISH_PLATFORMS,buildPublishPack,LANG_VERSIONS,langPreset,localizeText,spokenSeconds,deriveLanguageLines,checkLanguageLines,languageCues,buildSrtFromLines,buildVttFromLines,buildBilingualSrt,exportFileName,languageQcComplete,voicesForLang,buildLocalizePrompt,parseLocalizeResponse,languagePackManifest,REWRITE_MODES,estimateScriptDuration,rewriteSegmentsLocal,rewriteSegmentLocal,checkRewriteLocks,diffSegment,applyRewriteDecisions,pushScriptVersion,restoreScriptVersion,buildRewritePrompt,parseRewriteResponse,EP_STATUS,EP_STATUS_ZH,countChars,detectChapters,suggestEpisodes,splitSentences,splitUnits,chunkByTarget,chunkByCount,makeEpisodes,planEpisodes,splitAtOffsets,moveEpisode,mergeEpisodes,splitEpisode,episodeScriptSkeleton,affectedEpisodes,continuityCheck,seriesStats,buildSeriesCsv,buildSeriesScriptPack,buildSeriesPromptPack,exportSeriesJson,STYLES,FORMATS,estimate,splitShots,generateScript,styleById,expandRefs,assetByRef,shotPrompt,buildSrt,buildCsv,fmtSrtTime,guessProvider,PROVIDERS,TEMPLATES,parseEditCommand,stripSecrets,totalSeconds,clamp};
});
