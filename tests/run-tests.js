/* AniStage Studio tests — node tests/run-tests.js */
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../js/core.js'),I=require('../js/i18n.js');
let pass=0,fail=0;
const ok=(name,cond)=>{if(cond){pass++;console.log('  ✓ '+name);}else{fail++;console.log('  ✗ '+name);}};

console.log('estimate / split');
[15,30,60,120,300].forEach(d=>{const e=C.estimate(d);ok(d+'s estimate shots>1',e.shots>1&&e.clips===e.shots);});
[15,30,60,120,300,47].forEach(d=>{const s=C.splitShots(d);const sum=s.reduce((a,x)=>a+x.seconds,0);
  ok(d+'s split sums to duration ('+sum+')',Math.abs(sum-d)<0.11);});
ok('split custom count',C.splitShots(60,10).length===10);

console.log('script generation');
const p={title:'測試',idea:'小鴨學游水',duration:60,ratio:'16:9',style:'picture-book',voiceLang:'yue',
 characters:[{name:'小鴨',appearance:'黃色',outfit:'紅圍巾',locked:'紅圍巾不可變'}],assets:[]};
const sc=C.generateScript(p);
ok('scenes generated',sc.scenes.length===C.estimate(60).shots);
ok('scene seconds sum',Math.abs(C.totalSeconds(sc.scenes)-60)<0.11);
ok('cantonese dialogue present',sc.scenes.some(s=>s.dialogue.length>0));
const scEn=C.generateScript({...p,voiceLang:'en'});
ok('english dialogue',/[A-Za-z]/.test(scEn.scenes[0].dialogue));

console.log('prompts / assets @refs');
const assets=[{type:'scene',name:'池塘',appearance:'荷葉木橋',locked:'位置固定'}];
ok('expandRefs',C.expandRefs('去 @池塘 玩',assets).includes('荷葉木橋'));
ok('expandRefs unknown kept',C.expandRefs('@不存在',assets)==='@不存在');
const pr=C.shotPrompt(p,{...sc.scenes[0],assetRefs:['@池塘'],actionTag:'揮手',expression:'開心',mouth:'A 張口'},assets);
ok('image prompt has style+ratio',pr.image.includes('picture book')&&pr.image.includes('16:9'));
ok('video prompt has tags',pr.video.includes('揮手')&&pr.video.includes('開心'));
ok('negative prompt',pr.negative.includes('morphing'));
ok('first frame note',pr.firstFrame.includes('首幀'));

console.log('srt / csv');
const srt=C.buildSrt(sc.scenes);
ok('srt timestamps',/00:00:00,000 -->/.test(srt));
ok('fmtSrtTime',C.fmtSrtTime(3661.5)==='01:01:01,500');
const csv=C.buildCsv(sc.scenes,p,assets);
ok('csv header+rows',csv.includes('鏡號')&&csv.split('\r\n').length===sc.scenes.length+1);

console.log('provider guess / secrets');
ok('guess openrouter',C.guessProvider('sk-or-abc').id==='openrouter');
ok('guess groq',C.guessProvider('gsk_abc').id==='groq');
ok('guess openai',C.guessProvider('sk-abc').id==='openai');
ok('guess unknown custom',C.guessProvider('xyz').id==='custom');
ok('providers local first',C.PROVIDERS[0].kind==='local');
const stripped=C.stripSecrets({title:'x',apiKey:'SECRET',nested:{token:'T',keep:1}});
ok('stripSecrets',!JSON.stringify(stripped).includes('SECRET')&&stripped.nested.keep===1);

console.log('natural language edits');
let r=C.parseEditCommand('主角換紅色外套',{...p,scenes:sc.scenes});
ok('nl outfit',r.applied.length>0&&r.project.characters[0].outfit.includes('紅色外套'));
r=C.parseEditCommand('第3鏡慢啲',{...p,scenes:JSON.parse(JSON.stringify(sc.scenes))});
ok('nl shot slow',r.project.scenes[2].speed==='slow');
r=C.parseEditCommand('全片改水彩風',{...p,scenes:sc.scenes});
ok('nl style',r.project.style==='watercolour');
r=C.parseEditCommand('第2鏡改5秒',{...p,scenes:JSON.parse(JSON.stringify(sc.scenes))});
ok('nl shot seconds',r.project.scenes[1].seconds===5);
r=C.parseEditCommand('xyzzy 無意義',{...p,scenes:sc.scenes});
ok('nl unhandled honest',r.applied.length===0&&r.unhandled.length>0);

console.log('i18n parity');
const langs=I.LANGS;const base=Object.keys(I.DICT['zh-Hant']).sort();
langs.forEach(l=>{const keys=Object.keys(I.DICT[l]).sort();
  ok(l+' key parity ('+keys.length+')',JSON.stringify(keys)===JSON.stringify(base));
  ok(l+' no empty strings',keys.every(k=>I.DICT[l][k].trim().length>0));});

console.log('files / no CDN / secret scan');
const root=path.join(__dirname,'..');
['index.html','css/app.css','js/core.js','js/i18n.js','js/app.js','manifest.webmanifest','sw.js',
 'version.json','assets/icon.svg','assets/icon-192.png','assets/icon-512.png',
 'README.md','docs/PRODUCT_COMPARISON.md','docs/PLATFORM_RECOMMENDATION.md','docs/MONETIZATION.md',
 'docs/PRIVACY.md','docs/TERMS.md','LICENSE']
 .forEach(f=>ok('exists '+f,fs.existsSync(path.join(root,f))));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
ok('no external CDN in index',!/(src|href)="https?:\/\//.test(html));
const allJs=['js/core.js','js/i18n.js','js/app.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
ok('no CDN urls in js',!/cdn\.|unpkg|jsdelivr|googleapis/.test(allJs));
ok('no hardcoded keys',!/sk-[A-Za-z0-9]{20,}|gsk_[A-Za-z0-9]{20,}/.test(allJs+html));
const ver=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8'));
ok('version matches core',ver.version===C.VERSION);
ok('templates present',C.TEMPLATES.length>=6);
ok('styles >=10',C.STYLES.length>=10);

console.log('public version v1.1.0');
ok('version is 1.1.0',C.VERSION==='1.1.0'&&ver.version==='1.1.0');
ok('ad visible adult free',C.adVisible({audience:'adult'})===true);
ok('ad visible teen (non-personalised note in UI)',C.adVisible({audience:'teen'})===true);
['kids','senior','sen','church'].forEach(a=>ok('ad hidden '+a,C.adVisible({audience:a})===false));
ok('ad hidden church flag',C.adVisible({audience:'adult',church:true})===false);
ok('ad hidden focus',C.adVisible({audience:'adult',focus:true})===false);
ok('ad hidden closed',C.adVisible({audience:'adult',adClosed:true})===false);
ok('ad hidden ad-free demo',C.adVisible({audience:'adult',adFreeDemo:true})===false);
const pubFiles=['index.html','js/app.js','js/i18n.js','README.md','README.zh-CN.md','README.en.md',
 'docs/MONETIZATION.md','docs/PLATFORM_RECOMMENDATION.md','docs/PRODUCT_COMPARISON.md']
 .map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
ok('no personal-use wording left',!/Kenny|個人工作室|個人用|我嘅|个人用|Personal use, no ads/.test(pubFiles));
ok('public BYOK wording present',pubFiles.includes('公開免費')&&pubFiles.includes('BYOK'));
const priv=fs.readFileSync(path.join(root,'docs/PRIVACY.md'),'utf8');
const terms=fs.readFileSync(path.join(root,'docs/TERMS.md'),'utf8');
ok('privacy trilingual + key on device',priv.includes('私隱說明')&&priv.includes('私隐说明')&&priv.includes('Privacy')&&priv.includes('只存你部裝置'));
ok('terms trilingual + safety',terms.includes('條款')&&terms.includes('条款')&&terms.includes('Terms')&&terms.includes('冒充真人'));
ok('license all rights reserved',fs.readFileSync(path.join(root,'LICENSE'),'utf8').includes('All rights reserved'));
ok('og meta present, no fake og:url',html.includes('og:title')&&html.includes('og:image')&&!/property="og:url" content="https/.test(html));
ok('kids companion hides keys nav',allJs.includes("kids?'none':''")&&allJs.includes('kidsLock'));

console.log('local agents first-class');
const localIds=C.PROVIDERS.filter(p=>p.kind==='local').map(p=>p.id);
['ollama','lmstudio','jan','gpt4all','llamacpp','localai','koboldcpp','oobabooga','comfyui','a1111','whisper']
 .forEach(id=>ok('local provider '+id,localIds.includes(id)));
ok('all local before free/paid',C.PROVIDERS.findIndex(p=>p.kind!=='local')===localIds.length);
ok('local ports',C.PROVIDERS.find(p=>p.id==='ollama').base.includes('11434')&&C.PROVIDERS.find(p=>p.id==='comfyui').base.includes('8188')&&C.PROVIDERS.find(p=>p.id==='a1111').base.includes('7860'));
ok('local hw+size+no-upload note',C.PROVIDERS.filter(p=>p.kind==='local').every(p=>p.hw&&p.size&&p.free.includes('唔上傳')));
ok('local roles writer/image/voice covered',['writer','image','voice','reviewer'].every(r=>C.PROVIDERS.some(p=>p.kind==='local'&&p.roles.includes(r))));
ok('home local selling point i18n',I.DICT['zh-Hant'].localNote.includes('本地 AI Agent')&&I.DICT.en.localNote.includes('local AI agent'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
