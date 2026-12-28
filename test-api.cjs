const assert=require('node:assert/strict');
const api=require('./api.js');
(async()=>{
 let url;const controller=new AbortController();
 global.fetch=async(u,opts)=>{url=new URL(u);assert.equal(opts.signal,controller.signal);assert.equal(opts.credentials,'omit');return {ok:true,json:async()=>({success:true,result:{records:[{_id:1,name4:'קוקוס'}],total:3}})}};
 const result=await api.search(new URLSearchParams({q:'שמן קוקוס',name2:'סרי',offset:'1',limit:'1'}),controller.signal);
 assert.equal(url.hostname,'data.gov.il');assert.equal(url.pathname,'/api/3/action/datastore_search');
 assert.deepEqual(JSON.parse(url.searchParams.get('q')),{name2:'סרי'});assert.equal(url.searchParams.get('full_text'),'שמן קוקוס');assert.equal(result.next_offset,2);
 await api.search(new URLSearchParams({q:'קוקוס'}),controller.signal);assert.equal(url.searchParams.get('q'),'קוקוס');assert(!url.searchParams.has('full_text'));
 await assert.rejects(api.search(new URLSearchParams()));await assert.rejects(api.search(new URLSearchParams({q:'x',sort:'bad'})));
 global.fetch=async()=>({ok:true,json:async()=>({success:true,result:{records:[],total:0}})});
 const empty=await api.search(new URLSearchParams({q:'missing'}));assert.equal(empty.next_offset,null);assert.equal(empty.total,0);
 global.fetch=async()=>({ok:false});await assert.rejects(api.search(new URLSearchParams({q:'x'})));
 global.fetch=async()=>({ok:true,json:async()=>({success:false})});await assert.rejects(api.search(new URLSearchParams({q:'x'})));
 global.fetch=async()=>({ok:true,json:async()=>({success:true,result:{records:null,total:3}})});await assert.rejects(api.search(new URLSearchParams({q:'x'})));
 console.log('PASS: official endpoint, filters + text, pagination, validation, zero results, upstream errors, bad payload and abort signal');
})().catch(e=>{console.error(e);process.exitCode=1});
