'use strict';
(function(root){
const BASE='https://data.gov.il/api/3/action/';
const RESOURCE='4cc6c561-5975-4bac-904f-c06489ceeb6d';
const SOURCE='https://data.gov.il/dataset/1a49cbba-3722-4a67-9c20-9895697d0373';
const FIELDS=['name4','name5','name1','name6','name2','name3','name7'];
const SORTS={name:'name4 asc, _id asc',importer:'name1 asc, _id asc'};
function cleanText(value){return String(value??'').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\u061c\u00ad]/g,'')}
async function call(action,params,signal){
 const response=await fetch(BASE+action+'?'+params.toString(),{signal,credentials:'omit'});
 if(!response.ok)throw Error('המאגר הממשלתי לא זמין כרגע. נסו שוב בעוד רגע.');
 let payload;try{payload=await response.json()}catch{throw Error('התקבלה תשובה לא תקינה מהמאגר הממשלתי.')}
 if(!payload.success||!payload.result||typeof payload.result!=='object')throw Error('החיפוש במאגר הממשלתי נכשל. נסו מילים אחרות או נסו שוב מאוחר יותר.');
 return payload.result;
}
async function search(input,signal){
 const query=cleanText(input.get('q')).trim();const filters={};
 FIELDS.forEach(k=>{const value=cleanText(input.get(k)).trim();if(value)filters[k]=value});
 if(!query&&!Object.keys(filters).length)throw Error('הזינו שם מוצר או לפחות מסנן אחד');
 const offset=Number(input.get('offset')||0),limit=Number(input.get('limit')||30),sort=input.get('sort')||'name';
 if(!Number.isInteger(offset)||offset<0||offset>100000||!Number.isInteger(limit)||limit<1||limit>100||!Object.hasOwn(SORTS,sort))throw Error('טווח חיפוש לא תקין');
 const params=new URLSearchParams({resource_id:RESOURCE,limit:String(limit),offset:String(offset),sort:SORTS[sort],plain:'true',language:'simple',include_total:'true'});
 if(Object.keys(filters).length){params.set('q',JSON.stringify(filters));if(query)params.set('full_text',query)}else params.set('q',query);
 const result=await call('datastore_search',params,signal);
 if(!Array.isArray(result.records)||!Number.isInteger(result.total)||result.records.some(r=>!r||typeof r!=='object'))throw Error('התקבלה תשובה לא תקינה מהמאגר הממשלתי.');
 const next=offset+result.records.length;
 return {records:result.records,total:result.total,next_offset:result.records.length&&next<result.total?next:null,retrieved_at:new Date().toISOString(),source:SOURCE};
}
async function source(signal){return call('resource_show',new URLSearchParams({id:RESOURCE}),signal)}
root.KosherAPI={search,source,cleanText};
if(typeof module!=='undefined')module.exports=root.KosherAPI;
})(globalThis);

