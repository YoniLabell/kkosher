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
function makePage(number,certificate){
 const r=certificate.record,page=elem('section',undefined,'report-page official-page');page.setAttribute('dir','rtl');
 const head=elem('header',undefined,'official-header'),headerImage=elem('img');headerImage.src='official-header.png';headerImage.alt='הרבנות הראשית לישראל — אגף הכשרות הארצי, מחלקת יבוא מוצרי מזון';head.append(headerImage);
 const dates=elem('div',undefined,'official-dates');dates.append(elem('span','בס״ד'),elem('span','תאריך הנפקה: '+r.name9));
 const title=elem('div',undefined,'official-title');title.append(elem('h1','תעודת הכשר למוצרים מיובאים'),elem('p','Kosher certificate for import products'));
 const identity=elem('div',undefined,'official-identity');identity.append(elem('span','מס׳ תעודה: '+r.name7),elem('strong','תוקף תעודה זו עד: '+r.name8));if(certificate.expired)identity.append(elem('b','פג תוקף התעודה','official-expired'));
 const content=elem('div',undefined,'report-content');const foot=elem('footer',undefined,'official-footer'),footerImage=elem('img');footerImage.src='official-footer.png';footerImage.alt='פרטי קשר הרבנות הראשית לישראל';foot.append(footerImage,elem('span',`עמוד ${number}`));page.append(head,dates,title,identity,content,foot);return {page,content,foot};
}
function build(certificate){
 const host=elem('div',undefined,'report-export-host');document.body.append(host);const pages=[],r=certificate.record;
 function newPage(){const p=makePage(pages.length+1,certificate);host.append(p.page);pages.push(p);return p}
 let active=newPage();const blocks=[];
 blocks.push(elem('p','וזאת התעודה כי המוצרים הבאים המפורטים בתעודה זו','official-intro'));
 for(const [label,value] of [['המיוצרים על ידי',r.name6],['ארץ הייצור',r.name2],['ומיובאים על ידי',r.name1],['הינם כשרים בהשגחת',r.name3]])for(const part of chunks(value))blocks.push(row(label,part));
 const classes=[...new Set(certificate.rows.map(item=>item.name10).filter(Boolean))];for(const part of chunks(classes.join(' | ')))blocks.push(row('מוצרים אלו הינם',part));
 blocks.push(elem('h2','המוצרים הכלולים בתעודה','report-section-title'));
 certificate.rows.forEach((item,index)=>{
  const description=[item.name4,item.name5].filter(Boolean).join(' — ');
  chunks(description).forEach((part,i)=>blocks.push(elem('p',`${i?'(המשך)':(index+1)+'.'} ${part}`,'official-product')));
  for(const [key,label] of [['name11','פרט מוצר נוסף 1'],['name12','פרט מוצר נוסף 2'],['name14','תאריך מוצר 1'],['name15','תאריך מוצר 2']])if(item[key])for(const part of chunks(item[key]))blocks.push(row(label,part));
 });
 blocks.push(elem('p',`*** סך מוצרים הכלולים בתעודה זו: ${certificate.rows.length} ***`,'official-total'));
 const notes=[...new Set(certificate.rows.map(item=>item.description).filter(Boolean))];if(notes.length)blocks.push(elem('h2','נוסח התווית והערות לתעודה','report-section-title'));for(const note of notes)for(const part of chunks(note))blocks.push(elem('p',part,'report-notes'));
 const signatures=elem('div',undefined,'official-signatures'),signatureImage=elem('img');signatureImage.src='official-signature.png';signatureImage.alt='חתימה וחותמות מהתבנית שאושרה להפקה';signatures.append(signatureImage);blocks.push(signatures);
 blocks.push(elem('div','מחלקת יבוא — אגף הכשרות הארצי','official-department'));
 blocks.push(elem('p','התעודה מתייחסת למוצרים המפורטים בה ובכפוף לכל תנאי האישור וסימון הכשרות שעל האריזה. ניתן לאמת את פרטי התעודה באתר הרבנות הראשית לישראל www.rab.gov.il.','official-terms'));
 for(const block of blocks){active.content.append(block);if(active.content.scrollHeight>active.content.clientHeight){block.remove();let carry;if(active.content.lastElementChild?.classList.contains('report-section-title')){carry=active.content.lastElementChild;carry.remove()}if(!active.content.children.length){host.remove();throw Error('לא ניתן לעמד את התעודה. נדרשת בדיקה.')}active=newPage();if(carry)active.content.append(carry);active.content.append(block);if(active.content.scrollHeight>active.content.clientHeight){host.remove();throw Error('לא ניתן לעמד את התעודה.')}}}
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
  const pages=build(certificate);$('pdfPages').append(...pages);current={record:certificate.record,pages,generated:new Date().toISOString()};scalePreview();$('pdfStatus').textContent=`${certificate.rows.length} מוצרים · ${pages.length} עמודים`+(certificate.expired?' · פג תוקף התעודה':'');$('pdfDownload').disabled=false;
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
