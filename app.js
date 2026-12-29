'use strict';
const $=id=>document.getElementById(id),{fields}=KosherSearch;
const labels={...fields,name8:'תוקף האישור עד',name9:'תאריך הנפקה',name10:'סיווג / מידע נוסף',name11:'קוד ייצור',name12:'מידע נוסף למוצר',name14:'תאריך ייצור',name15:'תאריך אחרון לשיווק'};
const {cleanText}=KosherAPI;
const validityNote='יש לוודא התאמה בין פרטי האישור, תנאיו וסימון הכשרות לבין אריזת המוצר.';
const status=t=>{$('status').textContent=t;$('feedback').classList.toggle('is-error',/נכשל|לא ניתן|לא זמין|לא תקין/.test(t))};
let activeParams=null,nextOffset=null,controller=null,generation=0,displayed=0;
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
Object.entries(fields).forEach(([key,title])=>{const wrap=el('div'),lab=el('label',title),input=el('input');lab.htmlFor=key;input.id=key;input.maxLength=100;wrap.append(lab,input);$('filters').append(wrap)});
$('query').maxLength=200;
function busy(value){$('search').disabled=value;$('sort').disabled=value;$('more').disabled=value;$('form').setAttribute('aria-busy',String(value))}
function setMode(mode){
 const photo=mode==='photo';$('photoPane').hidden=!photo;$('textPane').hidden=photo;
 for(const [id,selected] of [['photoMode',photo],['textMode',!photo]]){$(id).setAttribute('aria-selected',String(selected));$(id).tabIndex=selected?0:-1}
}
$('photoMode').onclick=()=>setMode('photo');$('textMode').onclick=()=>{setMode('text');$('query').focus()};
for(const id of ['photoMode','textMode'])$(id).onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const next=e.key==='Home'?'photoMode':e.key==='End'?'textMode':id==='photoMode'?'textMode':'photoMode';$(next).click();$(next).focus()}};
for(const b of document.querySelectorAll('[data-example]'))b.onclick=()=>{$('query').value=b.dataset.example;search()};
$('clearFilters').onclick=()=>{Object.keys(fields).forEach(k=>$(k).value='');status('המסננים אופסו. אפשר לחפש שוב.')};
$('editSearch').onclick=()=>{setMode('text');$('query').focus();$('form').scrollIntoView({behavior:'smooth',block:'center'})};
$('retrySearch').onclick=()=>search();
function paramsFromForm(){const p=new URLSearchParams();const query=cleanText($('query').value).trim();$('query').value=query;if(query)p.set('q',query);Object.keys(fields).forEach(k=>{const value=cleanText($(k).value).trim();$(k).value=value;if(value)p.set(k,value)});if(!p.size)return null;p.set('sort',$('sort').value);return p}
async function search(append=false){
 setMode('text');
 const params=append?activeParams:paramsFromForm();if(!params){if(displayed===0)$('heading').textContent='מוכנים לחיפוש';status('הזינו שם מוצר או לפחות מסנן אחד'+(displayed?' · התוצאות הקודמות עדיין מוצגות.':''));return}
 if(controller)controller.abort();controller=new AbortController();const current=++generation,signal=controller.signal;
 const p=new URLSearchParams(params);p.set('offset',String(append?nextOffset:0));p.set('limit','30');busy(true);
 if(!append){$('results').replaceChildren();$('heading').textContent='מחפש במאגר…';$('more').hidden=true;displayed=0;nextOffset=null;activeParams=null}
 $('resultsSection').hidden=false;$('emptyState').hidden=true;$('spinner').hidden=false;$('stepNumber').textContent='03';$('stepTitle').textContent='מוצאים את המידע שלכם';$('resultQuery').textContent='תוצאות עבור '+(params.get('q')||'הפרטים שבחרתם');status('מחפשים במאגר הממשלתי…');const timer=setTimeout(()=>controller?.signal===signal&&controller.abort(),30000);
 try{const data=await KosherAPI.search(p,signal);if(current!==generation)return;
 activeParams=new URLSearchParams(params);nextOffset=data.next_offset;data.records.forEach(r=>renderCard(r,data.retrieved_at));displayed+=data.records.length;
 $('heading').textContent=`${data.total.toLocaleString('he-IL')} תוצאות לחיפוש שלכם`;$('more').hidden=nextOffset===null;
 if(!data.total){$('emptyState').hidden=false;$('emptyTitle').textContent='לא מצאנו התאמה הפעם';$('emptyMessage').textContent='נסו פחות מילים, את שם היבואן או את השם באנגלית. היעדר רשומה אינו קביעה לגבי כשרות המוצר.';$('retrySearch').hidden=true}
 if(!append)$('resultsSection').scrollIntoView({behavior:'smooth',block:'start'});
 status(data.total?`המידע התקבל. עכשיו משווים את הפרטים לאריזה שלכם.`:'לא נמצאו רשומות. נסו מילים שלמות אחרות או הסירו מסננים.');
 }catch(error){if(current!==generation)return;status(error.name==='AbortError'?'הבקשה ארכה יותר מדי זמן. נסו שוב.':(error instanceof TypeError?'לא ניתן להתחבר למאגר הממשלתי. בדקו חיבור לאינטרנט ונסו שוב.':error.message));if(!append){$('heading').textContent='החיפוש לא הושלם';$('emptyState').hidden=false;$('emptyTitle').textContent='החיבור התעכב';$('emptyMessage').textContent=error.name==='AbortError'?'המאגר לא ענה בזמן. אפשר לנסות שוב בעוד רגע.':error.message;$('retrySearch').hidden=false}}finally{clearTimeout(timer);if(current===generation){controller=null;busy(false);$('spinner').hidden=true}}
}
function renderCard(r,retrievedAt){
 const c=el('article',undefined,'card');
 c.append(el('span','רשומה במאגר אישורי הייבוא','badge'),el('h3',r.name4||r.name5||'מוצר ללא שם'));
 const summary=el('div',undefined,'card-summary');for(const v of [r.name1,r.name2])if(v)summary.append(el('span',v));c.append(summary);
 const supervision=el('div',undefined,'kosher-label');supervision.append(el('b','גוף כשרות'),el('span',r.name3||'לא צוין ברשומה'));c.append(supervision);
 const details=el('details'),toggle=el('summary','פרטי האישור והתאמה לאריזה');details.append(toggle);
 const grid=el('div',undefined,'details');Object.entries(labels).forEach(([key,title])=>{if(!r[key])return;const item=el('div');item.append(el('b',title),el('span',r[key]));grid.append(item)});
 details.append(grid,el('p',validityNote,'notice'));if(r.description)details.append(el('p',r.description,'notes'));
 const copy=el('button','העתקת פרטי האישור','secondary');copy.type='button';copy.onclick=async()=>{try{await navigator.clipboard.writeText(Object.entries({...labels,description:'הערות ותנאי האישור'}).filter(([key])=>r[key]).map(([key,label])=>`${label}: ${r[key]}`).concat(validityNote).join('\n'));copy.textContent='הועתק ✓'}catch{status('אפשר לסמן ולהעתיק את הפרטים ידנית. ההעתקה האוטומטית חסומה בדפדפן.')}};
 details.append(copy);c.append(details);const downloads=el('div',undefined,'card-download'),preview=el('button','תעודת הכשר · PDF','secondary');preview.type='button';preview.onclick=()=>KosherReport.open(r,retrievedAt);downloads.append(preview,el('span','כל המוצרים הכלולים בתעודה'));c.append(downloads);$('results').append(c);
}
$('form').onsubmit=e=>{e.preventDefault();search()};$('more').onclick=()=>{if(nextOffset!==null)search(true)};$('sort').onchange=()=>{if(activeParams)search()};
let ocrGeneration=0;
$('clear').onclick=()=>{generation++;ocrGeneration++;if(controller)controller.abort();controller=null;busy(false);$('spinner').hidden=true;$('form').reset();clearPhotos();$('ocrText').value='';$('ocrPanel').hidden=true;ocrSourceCount=0;ocrStale=false;renderOcrLines();activeParams=null;nextOffset=null;displayed=0;$('results').replaceChildren();$('more').hidden=true;$('heading').textContent='מוכנים לחיפוש';$('resultsSection').hidden=true;$('emptyState').hidden=true;$('spinner').hidden=true;$('stepNumber').textContent='01';$('stepTitle').textContent='מתחילים מהמוצר שלכם';setMode('photo');status('מוכנים למוצר הבא.')};
$('source').textContent='מקור המידע: המאגר הממשלתי של אישורי הייבוא.';
KosherAPI.source(AbortSignal.timeout(20000)).then(d=>{if(d.last_modified)$('source').textContent=`עדכון אחרון של המקור: ${d.last_modified.slice(0,10)} · המידע מתעדכן בהתאם לפרסום המאגר.`}).catch(()=>{});
let ocrLoading;
function loadOCR(){if(!ocrLoading)ocrLoading=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=resolve;s.onerror=()=>{ocrLoading=null;s.remove();reject(Error('OCR load failed'))};document.head.append(s)});return ocrLoading}
let selectedPhotos=[],photoBusy=false,ocrSourceCount=0,ocrStale=false,showAllLines=false;
function markOcrStale(){if(!$('ocrText').value)return;ocrStale=true;renderOcrLines()}
function renderOcrLines(){
 $('ocrLines').replaceChildren();
 $('ocrState').textContent=ocrSourceCount?`הטקסט חולץ מ־${ocrSourceCount} תמונות.`:'';
 if(ocrStale)$('ocrState').textContent+=' רשימת התמונות השתנתה מאז החילוץ; הטקסט הקודם נשמר. אפשר לחלץ שוב.';
 $('extractAgain').hidden=!ocrStale;
 const lines=cleanText($('ocrText').value).split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
 lines.slice(0,showAllLines?lines.length:8).forEach(line=>{
  const row=el('div',undefined,'ocr-line'),text=el('span',line),button=el('button','חיפוש ←','secondary');button.type='button';button.setAttribute('aria-label','חפשו את השורה');
  button.onclick=()=>{$('query').value=cleanText(line);Object.keys(fields).forEach(k=>$(k).value='');search()};row.append(text,button);$('ocrLines').append(row);
 });
 if(lines.length>8&&!showAllLines){const more=el('button',`הצגת ${lines.length-8} שורות נוספות`,'text-button');more.type='button';more.onclick=()=>{showAllLines=true;renderOcrLines()};$('ocrLines').append(more)}
}
$('ocrText').oninput=renderOcrLines;
$('extractAgain').onclick=()=>{if(selectedPhotos.length)$('readImages').click();else status('בחרו תמונה כדי לחלץ טקסט מחדש.')};
function photoControls(disabled){
 photoBusy=disabled;$('spinner').hidden=!disabled;$('stepNumber').textContent=disabled||!$('ocrPanel').hidden?'02':'01';$('stepTitle').textContent=disabled?'קוראים את האריזה שלכם':!$('ocrPanel').hidden?'בוחרים מה לחפש':'מתחילים מהמוצר שלכם';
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
 status('התמונות נוספו. קוראים את הטקסט…');$('readImages').click();
}
$('takePhoto').onclick=()=>$('camera').click();$('pickImages').onclick=()=>$('images').click();
$('camera').onchange=()=>addPhotos($('camera'));$('images').onchange=()=>addPhotos($('images'));
$('readImages').onclick=async()=>{
 if(!selectedPhotos.length||photoBusy)return;
 const files=selectedPhotos.map(p=>p.file),current=++ocrGeneration;let worker;photoControls(true);
 try{
  status('קוראים את האריזה… בפעם הראשונה זה יכול לקחת מעט יותר זמן.');await loadOCR();if(current!==ocrGeneration)return;
  worker=await Tesseract.createWorker('heb+eng',1,{logger:m=>{if(current===ocrGeneration&&m.status==='recognizing text')status(`קוראים את הטקסט… ${Math.round((m.progress||0)*100)}%`)}});
  const texts=[];
  for(const file of files){if(current!==ocrGeneration)return;const result=await worker.recognize(file);texts.push(cleanText(result.data.text).trim())}
  if(current!==ocrGeneration)return;
  $('ocrText').value=texts.filter(Boolean).join('\n\n');ocrSourceCount=files.length;ocrStale=false;showAllLines=false;$('ocrPanel').hidden=false;renderOcrLines();$('ocrPanel').scrollIntoView({behavior:'smooth',block:'center'});
  status($('ocrText').value?'הטקסט מוכן! בחרו שורה עם שם המוצר או היצרן כדי לחפש.':'לא זוהה טקסט ברור. נסו צילום קרוב ומואר יותר.');
 }catch{if(current===ocrGeneration)status('לא ניתן לחלץ טקסט. נסו תמונת JPG/PNG ברורה ובדקו חיבור לאינטרנט.')}
 finally{try{if(worker)await worker.terminate()}finally{photoControls(false)}}
};

