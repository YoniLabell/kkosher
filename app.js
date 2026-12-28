'use strict';
const $=id=>document.getElementById(id),{fields}=KosherSearch;
const labels={...fields,name8:'תאריך במקור (name8)',name9:'תאריך במקור (name9)',name10:'סיווג / מידע נוסף',name11:'מידע נוסף (name11)',name12:'מידע נוסף (name12)',name14:'מידע נוסף (name14)',name15:'מידע נוסף (name15)'};
const status=t=>$('status').textContent=t;
let activeParams=null,nextOffset=null,controller=null,generation=0,displayed=0;
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
Object.entries(fields).forEach(([key,title])=>{const wrap=el('div'),lab=el('label',title),input=el('input');lab.htmlFor=key;input.id=key;input.maxLength=100;wrap.append(lab,input);$('filters').append(wrap)});
$('query').maxLength=200;
function busy(value){$('search').disabled=value;$('sort').disabled=value;$('more').disabled=value;$('form').setAttribute('aria-busy',String(value))}
function paramsFromForm(){const p=new URLSearchParams();const query=$('query').value.trim();if(query)p.set('q',query);Object.keys(fields).forEach(k=>{if($(k).value.trim())p.set(k,$(k).value.trim())});if(!p.size)return null;p.set('sort',$('sort').value);return p}
async function search(append=false){
 const params=append?activeParams:paramsFromForm();if(!params){status('הזינו שם מוצר או לפחות מסנן אחד');return}
 if(controller)controller.abort();controller=new AbortController();const current=++generation,signal=controller.signal;
 const p=new URLSearchParams(params);p.set('offset',String(append?nextOffset:0));p.set('limit','30');busy(true);
 if(!append){$('results').replaceChildren();$('heading').textContent='מחפש במאגר…';$('more').hidden=true;displayed=0;nextOffset=null;activeParams=null}
 status('פונה למאגר הממשלתי…');const timer=setTimeout(()=>controller?.signal===signal&&controller.abort(),30000);
 try{const data=await KosherAPI.search(p,signal);if(current!==generation)return;
 activeParams=new URLSearchParams(params);nextOffset=data.next_offset;data.records.forEach(renderCard);displayed+=data.records.length;
 $('heading').textContent=`${data.total.toLocaleString('he-IL')} רשומות נמצאו · מוצגות ${displayed}`;$('more').hidden=nextOffset===null;
 status(data.total?`התקבלו נתונים מה־API ב־${new Date(data.retrieved_at).toLocaleTimeString('he-IL')}. יש להתאים את הרשומה לפרטי האריזה ולתנאי האישור.`:'לא נמצאו רשומות. נסו מילים שלמות אחרות או הסירו מסננים.');
 }catch(error){if(current!==generation)return;status(error.name==='AbortError'?'הבקשה ארכה יותר מדי זמן. נסו שוב.':(error instanceof TypeError?'לא ניתן להתחבר למאגר הממשלתי. בדקו חיבור לאינטרנט ונסו שוב.':error.message));if(!append)$('heading').textContent='החיפוש לא הושלם'}finally{clearTimeout(timer);if(current===generation){controller=null;busy(false)}}
}
function renderCard(r){const c=el('article',undefined,'card');c.append(el('span','רשומה במאגר • נדרשת התאמה','badge'),el('h3',r.name4||r.name5||'ללא שם'));const grid=el('div',undefined,'details');Object.entries(labels).forEach(([k,title])=>{if(!r[k])return;const item=el('div');item.append(el('b',title),el('span',r[k]));grid.append(item)});c.append(grid);if(r.description)c.append(el('p',r.description,'notes'));const copy=el('button','העתקת פרטי הרשומה','secondary');copy.onclick=async()=>{try{await navigator.clipboard.writeText(Object.entries(r).filter(([k,v])=>k!=='_id'&&v).map(([k,v])=>`${labels[k]||k}: ${v}`).join('\n'));copy.textContent='הועתק ✓'}catch{status('ההעתקה חסומה בדפדפן זה. אפשר לסמן ולהעתיק את הטקסט.')}};c.append(copy);$('results').append(c)}
$('form').onsubmit=e=>{e.preventDefault();search()};$('more').onclick=()=>{if(nextOffset!==null)search(true)};$('sort').onchange=()=>{if(activeParams)search()};
let ocrGeneration=0;
$('clear').onclick=()=>{generation++;ocrGeneration++;if(controller)controller.abort();controller=null;busy(false);$('form').reset();$('ocrText').value='';$('ocrPanel').hidden=true;activeParams=null;nextOffset=null;displayed=0;$('results').replaceChildren();$('more').hidden=true;$('heading').textContent='מוכנים לחיפוש';status('החיפוש נוקה')};
$('source').textContent='החיפוש מתבצע ישירות במאגר הממשלתי. עדכניות הרשומות תלויה בעדכון המקור.';
KosherAPI.source(AbortSignal.timeout(20000)).then(d=>{if(d.last_modified)$('source').textContent=`עדכון אחרון של המקור: ${d.last_modified.slice(0,10)} · חיפוש ישיר באמצעות API ממשלתי, ללא עותק מקומי.`}).catch(()=>{});
let ocrLoading;
function loadOCR(){if(!ocrLoading)ocrLoading=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=resolve;s.onerror=()=>{ocrLoading=null;s.remove();reject(Error('OCR load failed'))};document.head.append(s)});return ocrLoading}
$('images').onchange=async()=>{const files=[...$('images').files];if(files.length>5){status('אפשר לבחור עד 5 תמונות');$('images').value='';return}if(!files.length)return;let worker;const current=++ocrGeneration;$('images').disabled=true;try{status('מוריד מנוע זיהוי טקסט…');await loadOCR();if(current!==ocrGeneration)return;worker=await Tesseract.createWorker('heb+eng',1,{logger:m=>{if(current===ocrGeneration&&m.status==='recognizing text')status(`מזהה טקסט… ${Math.round((m.progress||0)*100)}%`)}});let texts=[];for(const file of files){if(current!==ocrGeneration)return;if(!file.type.startsWith('image/')||file.size>15*1024*1024)throw Error('invalid image');const result=await worker.recognize(file);texts.push(result.data.text)}if(current!==ocrGeneration)return;$('ocrText').value=texts.join('\n\n');$('ocrPanel').hidden=false;status('הזיהוי הסתיים. העתיקו מילים מזהות לשדה החיפוש. זיהוי טקסט עלול לטעות.')}catch{if(current===ocrGeneration)status('זיהוי התמונה נכשל. ודאו חיבור לאינטרנט ובחרו תמונת JPG/PNG ברורה עד 15MB. אפשר לחפש ידנית.')}finally{try{if(worker)await worker.terminate()}finally{$('images').disabled=false;$('images').value=''}}};
