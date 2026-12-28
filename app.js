'use strict';
const $=id=>document.getElementById(id),{fields}=KosherSearch;
const labels={...fields,name8:'תאריך 1 בתעודה',name9:'תאריך 2 בתעודה',name10:'סיווג / מידע נוסף',name11:'פרט נוסף 1',name12:'פרט נוסף 2',name14:'פרט נוסף 3',name15:'פרט נוסף 4'};
const {cleanText}=KosherAPI;
const validityNote='תוקף האישור לא אומת. יש לבדוק את התאריכים ומשמעותם מול התעודה המקורית.';
const status=t=>$('status').textContent=t;
let activeParams=null,nextOffset=null,controller=null,generation=0,displayed=0;
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
Object.entries(fields).forEach(([key,title])=>{const wrap=el('div'),lab=el('label',title),input=el('input');lab.htmlFor=key;input.id=key;input.maxLength=100;wrap.append(lab,input);$('filters').append(wrap)});
$('query').maxLength=200;
function busy(value){$('search').disabled=value;$('sort').disabled=value;$('more').disabled=value;$('form').setAttribute('aria-busy',String(value))}
function paramsFromForm(){const p=new URLSearchParams();const query=cleanText($('query').value).trim();$('query').value=query;if(query)p.set('q',query);Object.keys(fields).forEach(k=>{const value=cleanText($(k).value).trim();$(k).value=value;if(value)p.set(k,value)});if(!p.size)return null;p.set('sort',$('sort').value);return p}
async function search(append=false){
 const params=append?activeParams:paramsFromForm();if(!params){if(displayed===0)$('heading').textContent='מוכנים לחיפוש';status('הזינו שם מוצר או לפחות מסנן אחד'+(displayed?' · התוצאות הקודמות עדיין מוצגות.':''));return}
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
function renderCard(r){const c=el('article',undefined,'card');c.append(el('span','רשומה במאגר • נדרשת התאמה','badge'),el('h3',r.name4||r.name5||'ללא שם'));const grid=el('div',undefined,'details');Object.entries(labels).forEach(([k,title])=>{if(!r[k])return;const item=el('div');item.append(el('b',title),el('span',r[k]));grid.append(item)});c.append(grid,el('p',validityNote,'notice'));if(r.description)c.append(el('p',r.description,'notes'));const copy=el('button','העתקת פרטי הרשומה','secondary');copy.onclick=async()=>{try{await navigator.clipboard.writeText(Object.entries({...labels,description:'הערות ותנאי האישור'}).filter(([k])=>r[k]).map(([k,label])=>`${label}: ${r[k]}`).concat(validityNote).join('\n'));copy.textContent='הועתק ✓'}catch{status('ההעתקה חסומה בדפדפן זה. אפשר לסמן ולהעתיק את הטקסט.')}};c.append(copy);$('results').append(c)}
$('form').onsubmit=e=>{e.preventDefault();search()};$('more').onclick=()=>{if(nextOffset!==null)search(true)};$('sort').onchange=()=>{if(activeParams)search()};
let ocrGeneration=0;
$('clear').onclick=()=>{generation++;ocrGeneration++;if(controller)controller.abort();controller=null;busy(false);$('form').reset();clearPhotos();$('ocrText').value='';$('ocrPanel').hidden=true;ocrSourceCount=0;ocrStale=false;renderOcrLines();activeParams=null;nextOffset=null;displayed=0;$('results').replaceChildren();$('more').hidden=true;$('heading').textContent='מוכנים לחיפוש';status('החיפוש נוקה')};
$('source').textContent='החיפוש מתבצע ישירות במאגר הממשלתי. עדכניות הרשומות תלויה בעדכון המקור.';
KosherAPI.source(AbortSignal.timeout(20000)).then(d=>{if(d.last_modified)$('source').textContent=`עדכון אחרון של המקור: ${d.last_modified.slice(0,10)} · חיפוש ישיר באמצעות API ממשלתי, ללא עותק מקומי.`}).catch(()=>{});
let ocrLoading;
function loadOCR(){if(!ocrLoading)ocrLoading=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=resolve;s.onerror=()=>{ocrLoading=null;s.remove();reject(Error('OCR load failed'))};document.head.append(s)});return ocrLoading}
let selectedPhotos=[],photoBusy=false,ocrSourceCount=0,ocrStale=false;
function markOcrStale(){if(!$('ocrText').value)return;ocrStale=true;renderOcrLines()}
function renderOcrLines(){
 $('ocrLines').replaceChildren();
 $('ocrState').textContent=ocrSourceCount?`הטקסט חולץ מ־${ocrSourceCount} תמונות.`:'';
 if(ocrStale)$('ocrState').textContent+=' רשימת התמונות השתנתה מאז החילוץ; הטקסט הקודם נשמר. אפשר לחלץ שוב.';
 $('extractAgain').hidden=!ocrStale;
 cleanText($('ocrText').value).split(/\r?\n/).map(line=>line.trim()).filter(Boolean).forEach(line=>{
  const row=el('div',undefined,'ocr-line'),text=el('span',line),button=el('button','חפשו את השורה','secondary');button.type='button';
  button.onclick=()=>{$('query').value=cleanText(line);search();$('query').focus()};row.append(text,button);$('ocrLines').append(row);
 });
}
$('ocrText').oninput=renderOcrLines;
$('extractAgain').onclick=()=>{if(selectedPhotos.length)$('readImages').click();else status('בחרו תמונה כדי לחלץ טקסט מחדש.')};
function photoControls(disabled){
 photoBusy=disabled;
 ['takePhoto','pickImages','camera','images','readImages','extractAgain'].forEach(id=>$(id).disabled=disabled);
 for(const button of $('previews').querySelectorAll('button'))button.disabled=disabled;
}
function clearPhotos(){
 for(const photo of selectedPhotos)URL.revokeObjectURL(photo.url);
 selectedPhotos=[];$('camera').value='';$('images').value='';renderPhotos();
}
function renderPhotos(){
 $('previews').replaceChildren();$('photosPanel').hidden=selectedPhotos.length===0;
 $('photoCount').textContent=`${selectedPhotos.length} מתוך 5 תמונות`;
 selectedPhotos.forEach((photo,index)=>{
  const figure=el('figure',undefined,'photo'),img=el('img');img.src=photo.url;img.alt=`תצוגה מקדימה של תמונה ${index+1}`;
  const remove=el('button','הסרת תמונה','secondary');remove.type='button';remove.disabled=photoBusy;remove.setAttribute('aria-label',`הסרת תמונה ${index+1}`);
  remove.onclick=()=>{URL.revokeObjectURL(photo.url);selectedPhotos.splice(index,1);ocrGeneration++;markOcrStale();renderPhotos()};
  figure.append(img,el('figcaption',photo.file.name||`צילום ${index+1}`),remove);$('previews').append(figure);
 });
}
function addPhotos(input){
 const files=Array.from(input.files||[]);input.value='';if(!files.length||photoBusy)return;
 if(selectedPhotos.length+files.length>5){status('אפשר לבחור עד 5 תמונות בסך הכול. הסירו תמונה לפני הוספת תמונות נוספות.');return}
 if(files.some(f=>!f.type.startsWith('image/')||f.size>15*1024*1024)){status('בחרו קובצי תמונה בלבד, עד 15MB לתמונה. מומלץ JPG או PNG.');return}
 ocrGeneration++;markOcrStale();
 files.forEach(file=>selectedPhotos.push({file,url:URL.createObjectURL(file)}));renderPhotos();
 status('התמונות נוספו. אפשר להוסיף צילום נוסף או ללחוץ על חילוץ טקסט מהתמונות.');
}
$('takePhoto').onclick=()=>$('camera').click();$('pickImages').onclick=()=>$('images').click();
$('camera').onchange=()=>addPhotos($('camera'));$('images').onchange=()=>addPhotos($('images'));
$('readImages').onclick=async()=>{
 if(!selectedPhotos.length||photoBusy)return;
 const files=selectedPhotos.map(p=>p.file),current=++ocrGeneration;let worker;photoControls(true);
 try{
  status('מכין זיהוי טקסט בעברית ובאנגלית. בפעם הראשונה ההורדה עשויה להימשך מעט…');await loadOCR();if(current!==ocrGeneration)return;
  worker=await Tesseract.createWorker('heb+eng',1,{logger:m=>{if(current===ocrGeneration&&m.status==='recognizing text')status(`מזהה טקסט… ${Math.round((m.progress||0)*100)}%`)}});
  const texts=[];
  for(const file of files){if(current!==ocrGeneration)return;const result=await worker.recognize(file);texts.push(cleanText(result.data.text).trim())}
  if(current!==ocrGeneration)return;
  $('ocrText').value=texts.filter(Boolean).join('\n\n');ocrSourceCount=files.length;ocrStale=false;$('ocrPanel').hidden=false;renderOcrLines();
  status($('ocrText').value?'הטקסט חולץ. העתיקו שם מוצר או יצרן לשדה החיפוש ובדקו התאמה לאריזה.':'לא זוהה טקסט ברור. נסו צילום קרוב ומואר יותר.');
 }catch{if(current===ocrGeneration)status('לא ניתן לחלץ טקסט. נסו תמונת JPG/PNG ברורה ובדקו חיבור לאינטרנט.')}
 finally{try{if(worker)await worker.terminate()}finally{photoControls(false)}}
};

