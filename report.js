'use strict';
(function(root){
const SOURCE='https://data.gov.il/dataset/1a49cbba-3722-4a67-9c20-9895697d0373';
const fields={name4:'שם המוצר',name5:'שם המוצר בלועזית',name6:'היצרן',name2:'מדינת הייצור',name1:'היבואן',name3:'גוף הכשרות כפי שמופיע במאגר',name10:'סיווג ומידע נוסף',name8:'תאריך 1 כפי שפורסם',name9:'תאריך 2 כפי שפורסם',name11:'פרט נוסף 1',name12:'פרט נוסף 2',name14:'פרט נוסף 3',name15:'פרט נוסף 4'};
const $=id=>document.getElementById(id);
let current=null,session=0,libraries;
function elem(tag,text,className){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(className)e.className=className;return e}
function chunks(value,max=600){const text=String(value??'');const result=[];let rest=text;while(rest.length>max){let cut=rest.lastIndexOf(' ',max);if(cut<max/2)cut=max;result.push(rest.slice(0,cut));rest=rest.slice(cut)}if(rest)result.push(rest);return result}
function row(label,value){const block=elem('div',undefined,'report-row');block.append(elem('b',label),elem('div',String(value)));return block}
function stamp(value){const date=new Date(value);return Number.isNaN(date.getTime())?'לא נמסר':date.toLocaleString('he-IL',{timeZone:'Asia/Jerusalem'})}
function gematria(n){const values=[[400,'ת'],[300,'ש'],[200,'ר'],[100,'ק'],[90,'צ'],[80,'פ'],[70,'ע'],[60,'ס'],[50,'נ'],[40,'מ'],[30,'ל'],[20,'כ'],[10,'י'],[9,'ט'],[8,'ח'],[7,'ז'],[6,'ו'],[5,'ה'],[4,'ד'],[3,'ג'],[2,'ב'],[1,'א']];let out='';for(const [v,c] of values){while(n>=v){out+=c;n-=v}}out=out.replace('יה','טו').replace('יו','טז');return out.length>1?out.slice(0,-1)+'״'+out.slice(-1):out+'׳'}
function hebrewDate(date){const parts=new Intl.DateTimeFormat('he-IL-u-ca-hebrew',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).formatToParts(date);const get=t=>parts.find(p=>p.type===t)?.value;return gematria(Number(get('day')))+' '+get('month')+' '+gematria(Number(get('year'))%1000)}
function detail(label,value,suffix){const line=elem('p',undefined,'official-detail-line');line.append(elem('span',label+': '),elem('b',value));if(suffix)line.append(elem('span',suffix));return line}
function makePage(number,certificate){
 const r=certificate.record,page=elem('section',undefined,'report-page official-page');page.setAttribute('dir','rtl');
 const head=elem('header',undefined,'official-header'),headerImage=elem('img');headerImage.src='official-header.png';headerImage.alt='הרבנות הראשית לישראל — אגף הכשרות הארצי, מחלקת יבוא מוצרי מזון';head.append(headerImage);
 const dates=elem('div',undefined,'official-dates');dates.append(elem('span','בס״ד'),elem('span','תאריך הנפקה: '+hebrewDate(certificate.issued.date)+',\n'+r.name9+' למניינם'));
 const title=elem('div',undefined,'official-title');title.append(elem('h1','תעודת הכשר למוצרים מיובאים'),elem('p','Kosher certificate for import products'));
 const identity=elem('div',undefined,'official-identity');identity.append(elem('span','מס׳ תעודה: '+r.name7),elem('strong','תוקף תעודה זו עד:\n'+r.name8));if(certificate.expired)identity.append(elem('b','פג תוקף התעודה','official-expired'));
 const content=elem('div',undefined,'report-content');const foot=elem('footer',undefined,'official-footer'),footerImage=elem('img');footerImage.src='official-footer.png';footerImage.alt='פרטי קשר הרבנות הראשית לישראל';foot.append(footerImage,elem('span',`עמוד ${number}`));page.append(head,dates,title,identity,content,foot);return {page,content,foot};
}
function build(certificate){
 const host=elem('div',undefined,'report-export-host');document.body.append(host);const pages=[],r=certificate.record;
 function newPage(){const p=makePage(pages.length+1,certificate);host.append(p.page);pages.push(p);return p}
 let active=newPage();const blocks=[];
 blocks.push(elem('p','וזאת התעודה כי המוצרים הבאים המפורטים בתעודה זו','official-intro'));
 const maker=String(r.name6).split('|').map(v=>v.trim()).reverse().join(', ');blocks.push(detail('המיוצרים על ידי',maker,', ארץ: '+r.name2));
 blocks.push(detail('ומיובאים על ידי',r.name1));blocks.push(detail('הינם כשרים בהשגחת',r.name3));
 const descriptions=[...new Set(certificate.rows.map(item=>item.description).filter(Boolean))],labelTexts=[],notes=[];
 for(const description of descriptions){const text=String(description),match=/נוסח תווית:\s*([^|]+)/.exec(text);if(match&&!labelTexts.includes(match[1].trim()))labelTexts.push(match[1].trim());const rest=text.includes('הערות לתעודה:')?text.split('הערות לתעודה:').slice(1).join('הערות לתעודה:'):!match?text:'';for(const note of rest.split('|').map(v=>v.trim()).filter(Boolean))if(!notes.includes(note))notes.push(note)}
 for(const text of labelTexts)for(const part of chunks(text))blocks.push(detail('נוסח התווית הנדרש על גבי המוצרים',part));
 const classes=[...new Set(certificate.rows.map(item=>item.name10).filter(Boolean))];blocks.push(detail('מוצרים אלו הינם',classes.join(' | ').replace(/\s*\|\s*/g,', ')));
 const columns=[['product','שם המוצר']];if(certificate.rows.some(r=>r.name14))columns.push(['name14','תאריך ייצור']);if(certificate.rows.some(r=>r.name11))columns.push(['name11','קוד ייצור']);if(certificate.rows.some(r=>r.name15))columns.push(['name15','תאריך אחרון לשיווק']);
 const useTable=columns.length>1;
 certificate.rows.forEach((item,index)=>{
  const product=[item.name4,item.name5].filter(Boolean).join(useTable?' -\n':' - ');
  if(useTable){
   const parts=columns.map(([key])=>chunks(key==='product'?product:item[key]||'',450));const count=Math.max(...parts.map(v=>v.length),1);
   for(let fragment=0;fragment<count;fragment++){
    const table=elem('table',undefined,'official-products-table');const colgroup=elem('colgroup');for(let c=0;c<columns.length;c++){const col=elem('col');col.style.width=(columns.length===3?[40,23,37][c]:c===0?40:60/(columns.length-1))+'%';colgroup.append(col)}table.append(colgroup);if(index>0||fragment>0)table.classList.add('continued-table');const thead=elem('thead'),headRow=elem('tr');for(const [,label] of columns)headRow.append(elem('th',label));thead.append(headRow);table.append(thead);const tr=elem('tr');for(let c=0;c<columns.length;c++){const cell=elem('td',parts[c][fragment]||'');if(columns[c][0]!=='product')cell.className='batch-cell';tr.append(cell)}const tbody=elem('tbody');tbody.append(tr);table.append(tbody);blocks.push(table);
   }
  }else chunks(product).forEach((part,i)=>blocks.push(elem('p',`${i?'(המשך)':(index+1)+'.'} ${part}`,'official-product')));
  if(item.name12)for(const part of chunks(item.name12))blocks.push(detail('מידע נוסף למוצר '+(index+1),part));
 });
 blocks.push(elem('p',`*** סך מוצרים הכלולים בתעודה זו: ${certificate.rows.length} ***`,'official-total'));
 if(notes.length)blocks.push(elem('h2','הערות:','report-section-title'));notes.forEach((note,i)=>chunks(note).forEach((part,j)=>blocks.push(elem('p',(j?'':(i+1)+'. ')+part,'report-notes'))));
 const signatures=elem('div',undefined,'official-signatures'),signatureImage=elem('img');signatureImage.src='official-signature.png';signatureImage.alt='חתימה וחותמות מהתבנית שאושרה להפקה';signatures.append(signatureImage);blocks.push(signatures);
 blocks.push(elem('div','מחלקת יבוא — אגף הכשרות הארצי','official-department'));
 blocks.push(elem('p','תעודה זו הינה רכושה הבלעדי של הרבנות הראשית לישראל. אין לבצע שינוי בתעודה זו.\nהתעודה בתוקף אך ורק כאשר היא מקורית וחתומה בחותמת מחלקת היבוא ובצירוף חתימה.\nניתן לאמת את פרטי התעודה באתר הרבנות הראשית לישראל www.rab.gov.il','official-terms'));
 for(const block of blocks){active.content.append(block);if(active.content.scrollHeight>active.content.clientHeight){block.remove();let carry;if(active.content.lastElementChild?.classList.contains('report-section-title')){carry=active.content.lastElementChild;carry.remove()}if(!active.content.children.length){host.remove();throw Error('לא ניתן לעמד את התעודה. נדרשת בדיקה.')}active=newPage();if(carry)active.content.append(carry);if(block.classList.contains('continued-table'))block.classList.remove('continued-table');active.content.append(block);if(active.content.scrollHeight>active.content.clientHeight){host.remove();throw Error('לא ניתן לעמד את התעודה.')}}}
 for(let i=0;i<pages.length;i++)pages[i].foot.lastChild.textContent=`עמוד ${i+1} מתוך ${pages.length}`;
 pages.forEach(p=>p.page.remove());host.remove();return pages.map(p=>p.page);
}
function scalePreview(){const available=$('pdfViewport').clientWidth-24;const scale=Math.min(1,Math.max(.15,available/794));$('pdfPages').style.zoom=String(scale)}
async function open(record){
 const token=++session;current=null;$('pdfPages').replaceChildren();$('pdfDownload').disabled=true;$('pdfStatus').textContent='טוען את כל מוצרי התעודה מהמאגר…';$('pdfDialog').showModal();document.body.classList.add('pdf-modal-open');
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),60000);
 try{
  const certificate=await KosherCertificate.load(record.name7,controller.signal);if(token!==session)return;
  await document.fonts.ready;await Promise.all(['official-header.png','official-signature.png','official-footer.png','official-watermark.png'].map(src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=resolve;image.onerror=()=>reject(Error('לא ניתן לטעון את תבנית התעודה.'));image.src=src})));if(token!==session)return;
  const pages=build(certificate);$('pdfPages').append(...pages);current={record:certificate.record,pages,generated:new Date().toISOString()};scalePreview();$('pdfStatus').textContent=`הופק מנתוני המאגר · ${certificate.rows.length} מוצרים · ${pages.length} עמודים`+(certificate.expired?' · פג תוקף התעודה':'');$('pdfDownload').disabled=false;
 }catch(error){if(token===session)$('pdfStatus').textContent=error.name==='AbortError'?'המאגר לא ענה בזמן. סגרו את החלון ונסו שוב.':error.message||'לא ניתן להכין תעודה.'}finally{clearTimeout(timeout)}
}
function script(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>{s.remove();reject(Error('לא ניתן לטעון את כלי ה־PDF. בדקו חיבור ונסו שוב.'))};document.head.append(s)})}
function loadLibraries(){if(!libraries)libraries=Promise.all([script('vendor-html2canvas.min.js'),script('vendor-jspdf.min.js')]).catch(e=>{libraries=null;throw e});return libraries}
async function download(){
 if(!current)return;const token=session,report=current;let host;$('pdfDownload').disabled=true;
 try{await loadLibraries();if(token!==session)return;const pdf=new root.jspdf.jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});pdf.setProperties({title:'Kosher certificate for import products',subject:'Chief Rabbinate of Israel - Import department',creator:'KKOSHER'});
 host=elem('div',undefined,'report-export-host');document.body.append(host);
 for(let i=0;i<report.pages.length;i++){
  if(token!==session)return;$('pdfStatus').textContent=`מכין להורדה — עמוד ${i+1} מתוך ${report.pages.length}…`;
  const page=report.pages[i].cloneNode(true);host.replaceChildren(page);
  const canvas=await root.html2canvas(page,{scale:2,backgroundColor:'#ffffff',logging:false,width:794,height:1123,scrollX:0,scrollY:0});
  if(i)pdf.addPage();pdf.addImage(canvas.toDataURL('image/png'),'PNG',0,0,210,297);pdf.link(12,282,186,9,{url:SOURCE});canvas.width=canvas.height=1;
 }
 if(token!==session)return;const code=String(report.record.name7||'product').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,60)||'product';pdf.save(`kkosher-${code}-${report.generated.slice(0,10)}.pdf`);$('pdfStatus').textContent='הקובץ מוכן. אם נפתחה תצוגה במכשיר, אפשר לשמור דרכה.';
 }catch(error){if(token===session)$('pdfStatus').textContent=error.message||'ההורדה נכשלה. נסו שוב.'}finally{host?.remove();if(token===session)$('pdfDownload').disabled=false}
}
$('pdfClose').onclick=()=>$('pdfDialog').close();$('pdfDownload').onclick=download;$('pdfDialog').addEventListener('close',()=>{session++;document.body.classList.remove('pdf-modal-open')});
new ResizeObserver(scalePreview).observe($('pdfViewport'));root.KosherReport={open};
})(globalThis);
