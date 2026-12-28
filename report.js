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
function makePage(number,generated){
 const page=elem('section',undefined,'report-page');page.setAttribute('dir','rtl');
 const head=elem('header',undefined,'report-header');const brand=elem('div');brand.append(elem('strong','KKOSHER'),elem('span','תמצית מידע על מוצר מיובא'));head.append(brand,elem('div','מסמך מידע\nאינו תעודת הכשר','report-header-note'));
 const title=elem('div',undefined,'report-title');title.append(elem('h1','תמצית פרטי מוצר ואישור ייבוא'),elem('p','Imported product • public database summary'),elem('div','הופק על ידי KKOSHER מהמאגר הממשלתי. אינו מסמך רשמי ואינו מעיד על כשרות או תוקף.','report-disclaimer'));
 const content=elem('div',undefined,'report-content');const foot=elem('footer',undefined,'report-footer');foot.append(elem('span','הופק: '+stamp(generated)),elem('span','מקור: data.gov.il'),elem('span',`עמוד ${number}`));
 page.append(head,title,content,foot);return {page,content,foot};
}
function build(record,retrievedAt,generated){
 const host=elem('div',undefined,'report-export-host');document.body.append(host);const pages=[];
 function newPage(){const p=makePage(pages.length+1,generated);host.append(p.page);pages.push(p);return p}
 let active=newPage();const blocks=[];
 blocks.push(row('מספר תעודה / קוד במאגר',record.name7||'לא צוין במאגר'));
 for(const [key,label] of Object.entries(fields)){if(!record[key])continue;chunks(record[key]).forEach((part,index)=>blocks.push(row(label+(index?' (המשך)':''),part)))}
 if(record.description){blocks.push(elem('h2','הערות ותנאי האישור כפי שפורסמו','report-section-title'));for(const part of chunks(record.description))blocks.push(elem('p',part,'report-notes'))}
 blocks.push(elem('div','תוקף האישור לא אומת. יש לבדוק את פרטי התעודה המקורית, סימון הכשרות ותנאי האישור ולהתאים אותם לאריזה. תאריכי המקור אינם מפורשים כאן כתוקף או כתאריך הנפקה.','report-validity'));
 blocks.push(row('מועד קבלת הנתונים מהמאגר',retrievedAt?stamp(retrievedAt):'לא נמסר'));
 if(record._id!==undefined)blocks.push(row('מזהה הרשומה במאגר',record._id));
 blocks.push(row('מקור המידע',SOURCE));
 for(const block of blocks){active.content.append(block);if(active.content.scrollHeight>active.content.clientHeight){block.remove();let carry;if(active.content.lastElementChild?.classList.contains('report-section-title')){carry=active.content.lastElementChild;carry.remove()}if(!active.content.children.length){host.remove();throw Error('התוכן ארוך מדי לעמוד. נסו להעתיק את הפרטים במקום להוריד PDF.')}active=newPage();if(carry)active.content.append(carry);active.content.append(block);if(active.content.scrollHeight>active.content.clientHeight){host.remove();throw Error('לא ניתן לעמד את המסמך.')}}}
 for(let i=0;i<pages.length;i++)pages[i].foot.lastChild.textContent=`עמוד ${i+1} מתוך ${pages.length}`;
 pages.forEach(p=>p.page.remove());host.remove();return pages.map(p=>p.page);
}
function scalePreview(){const available=$('pdfViewport').clientWidth-24;const scale=Math.min(1,Math.max(.15,available/794));$('pdfPages').style.zoom=String(scale)}
async function open(record,retrievedAt){
 const token=++session;current=null;$('pdfPages').replaceChildren();$('pdfDownload').disabled=true;$('pdfStatus').textContent='מכין תצוגה מקדימה…';$('pdfDialog').showModal();document.body.classList.add('pdf-modal-open');
 try{await document.fonts.ready;if(token!==session)return;const generated=new Date().toISOString();const pages=build(record,retrievedAt,generated);$('pdfPages').append(...pages);current={record,pages,generated};scalePreview();$('pdfStatus').textContent=`${pages.length} עמודים · תמצית מידע, לא תעודה רשמית`;$('pdfDownload').disabled=false}catch(error){$('pdfStatus').textContent=error.message||'לא ניתן להכין את המסמך. נסו שוב.'}
}
function script(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>{s.remove();reject(Error('לא ניתן לטעון את כלי ה־PDF. בדקו חיבור ונסו שוב.'))};document.head.append(s)})}
function loadLibraries(){if(!libraries)libraries=Promise.all([script('vendor-html2canvas.min.js'),script('vendor-jspdf.min.js')]).catch(e=>{libraries=null;throw e});return libraries}
async function download(){
 if(!current)return;const token=session,report=current;let host;$('pdfDownload').disabled=true;
 try{await loadLibraries();if(token!==session)return;const pdf=new root.jspdf.jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});pdf.setProperties({title:'KKOSHER - Product information summary',subject:'Not an official kosher certificate',creator:'KKOSHER'});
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
