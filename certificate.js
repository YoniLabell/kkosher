'use strict';
(function(root){
const BASE='https://data.gov.il/api/3/action/';
const RESOURCE='4cc6c561-5975-4bac-904f-c06489ceeb6d';
function norm(value){return String(value??'').normalize('NFKC').trim().replace(/\s+/g,' ')}
function parseDate(value){const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(norm(value));if(!m)throw Error('תאריך בתעודה חסר או אינו תקין. נדרשת בדיקה לפני הפקה.');const [day,month,year]=m.slice(1).map(Number),d=new Date(Date.UTC(year,month-1,day));if(d.getUTCFullYear()!==year||d.getUTCMonth()!==month-1||d.getUTCDate()!==day)throw Error('תאריך בתעודה אינו תקין.');return {iso:d.toISOString().slice(0,10),date:d}}
function validate(rows,code){
 if(!rows.length)throw Error('לא נמצאו מוצרים לתעודה זו.');
 if(new Set(rows.map(r=>r._id)).size!==rows.length)throw Error('התקבלו רשומות כפולות. ההפקה נעצרה.');
 const keys=['name1','name2','name3','name6','name8','name9'];
 for(const r of rows){if(norm(r.name7)!==norm(code))throw Error('מספר תעודה לא תואם.');for(const key of keys){if(!norm(r[key])||norm(r[key])!==norm(rows[0][key]))throw Error('קיימים פרטים חסרים או סותרים בין מוצרי התעודה. נדרשת בדיקה לפני הפקה.')}if(!norm(r.name4)&&!norm(r.name5))throw Error('שם מוצר חסר בתעודה.')}
 const expiry=parseDate(rows[0].name8),issued=parseDate(rows[0].name9);if(issued.iso>expiry.iso)throw Error('תאריך ההנפקה מאוחר מתאריך התוקף. נדרשת בדיקה.');
 const now=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 return {record:rows[0],rows,expiry,issued,expired:expiry.iso<now};
}
async function call(action,params,signal){const r=await fetch(BASE+action+'?'+new URLSearchParams(params),{signal,credentials:'omit'});if(!r.ok)throw Error('לא ניתן לקבל את התעודה מהמאגר. נסו שוב.');const d=await r.json();if(!d.success||!d.result)throw Error('המאגר לא החזיר תשובה תקינה.');return d.result}
async function load(code,signal){
 if(!norm(code))throw Error('מספר תעודה חסר.');const before=await call('resource_show',{id:RESOURCE},signal);let rows=[],total;
 do{const page=await call('datastore_search',{resource_id:RESOURCE,filters:JSON.stringify({name7:String(code)}),limit:'500',offset:String(rows.length),sort:'_id asc',include_total:'true'},signal);
  if(!Array.isArray(page.records)||!Number.isInteger(page.total)||page.total<1)throw Error('לא נמצאה תעודה מלאה במאגר.');
  if(total!==undefined&&total!==page.total)throw Error('התעודה השתנתה בזמן ההפקה. נסו שוב.');total=page.total;
  if(!page.records.length||rows.length+page.records.length>total)throw Error('לא התקבלו כל מוצרי התעודה.');rows.push(...page.records);
 }while(rows.length<total);
 const after=await call('resource_show',{id:RESOURCE},signal);if(before.last_modified!==after.last_modified)throw Error('המאגר התעדכן בזמן ההפקה. נסו שוב.');
 return {...validate(rows,code),retrievedAt:new Date().toISOString(),sourceModified:after.last_modified};
}
root.KosherCertificate={load,validate,parseDate};if(typeof module!=='undefined')module.exports=root.KosherCertificate;
})(globalThis);
