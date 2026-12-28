const assert=require('node:assert/strict');const {parseDate,validate,load}=require('./certificate.js');
const record={_id:1,name7:'123',name1:'יבואן',name2:'צרפת',name3:'OU',name6:'יצרן',name8:'31/12/2027',name9:'01/01/2026',name4:'מוצר'};
assert.equal(parseDate('05/09/2027').iso,'2027-09-05');assert.throws(()=>parseDate('31/02/2027'));assert.throws(()=>parseDate(''));
assert.equal(validate([record,{...record,_id:2,name4:'מוצר שני'}],'123').rows.length,2);
assert.throws(()=>validate([{...record,name9:'01/01/2028'}],'123'));assert.throws(()=>validate([record,{...record,_id:2,name2:'ישראל'}],'123'));assert.throws(()=>validate([record,record],'123'));
assert(validate([{...record,name8:'01/01/2026',name9:'01/01/2025'}],'123').expired);
let seen=[];global.fetch=async url=>{const u=new URL(url);seen.push(u);const meta=u.pathname.endsWith('resource_show');return {ok:true,json:async()=>({success:true,result:meta?{last_modified:'same'}:{records:u.searchParams.get('offset')==='0'?[record]:[{...record,_id:2}],total:2}})}};
(async()=>{const c=await load('123');assert.equal(c.rows.length,2);assert.deepEqual(JSON.parse(seen.find(u=>u.pathname.endsWith('datastore_search')).searchParams.get('filters')),{name7:'123'});assert.equal(seen.length,4);console.log('PASS: full certificate pagination, dates, expiry and inconsistent data rejection')})().catch(e=>{console.error(e);process.exitCode=1});
