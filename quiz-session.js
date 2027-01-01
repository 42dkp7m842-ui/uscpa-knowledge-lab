// Store one local checkpoint, separate from cloud progress and backup records.
(function(root) {
 'use strict';
 const key='uscpa-quiz-checkpoint-v1';
 function signature(q){return JSON.stringify([q.prompt,q.explanation,q.options,q.correctIndex])}
 function describe(item,deck){
   const {q,t,key}=item,source=deck(t).find(x=>x.key===key)?.q;
   if(!source)throw Error('Unknown question');
   let order=null;
   if(q.options){
     const used=new Set();
     order=q.options.map((v,i)=>{
       const j=source.options.findIndex((s,n)=>s===v&&!used.has(n)&&(i===q.correctIndex)===(n===source.correctIndex));
       if(j<0)throw Error('Changed options');
       used.add(j);return j;
     });
   }
   return {id:t.id,key,source:signature(source),order};
 }
 function capture(z,deck,revision){
   const refs=z.items.map(item=>describe(item,deck));
   return {revision,items:refs,i:z.i,wrong:z.wrong.map(item=>z.items.indexOf(item)),answer:z.answer,
    reveal:!!z.reveal,response:z.response||'',why:z.why||'',noted:!!z.noted};
 }
 function restore(saved,get,deck){
  try{
   if(!saved||typeof saved.revision!=='string'||!Array.isArray(saved.items)||!saved.items.length)return null;
   const {i,answer,wrong}=saved;
   if(!Number.isInteger(i)||i<0||i>=saved.items.length||!Array.isArray(wrong)||new Set(wrong).size!==wrong.length)return null;
   const items=saved.items.map(ref=>{
     const t=get(ref.id),original=t&&deck(t).find(x=>x.key===ref.key);
     if(!original||signature(original.q)!==ref.source)throw Error('Changed question');
     const {q}=original;
     if(!q.options)return original;
     const order=ref.order,n=q.options.length;
     if(!Array.isArray(order)||order.length!==n||new Set(order).size!==n||!order.every(k=>Number.isInteger(k)&&k>=0&&k<n))throw Error('Invalid order');
     return {...original,q:{...q,options:order.map(k=>q.options[k]),correctIndex:order.indexOf(q.correctIndex)}};
   });
   const q=items[i].q,done=answer!==null;
   if(done&&(!Number.isInteger(answer)||answer<0||answer>=(q.options?.length||2)||(!q.options&&!saved.reveal)))return null;
   const ok=done&&answer===(q.options?q.correctIndex:1);
   if(wrong.some(j=>!Number.isInteger(j)||j<0||j>i)||wrong.includes(i)!==(done&&!ok))return null;
   return {items,i,wrong:wrong.map(j=>items[j]),answer,ok,reveal:!!saved.reveal,
     response:typeof saved.response==='string'?saved.response:'',why:typeof saved.why==='string'?saved.why:'',noted:!!saved.noted};
  }catch{return null}
 }
 const api={key,restore,capture};
 if(typeof module==='object')module.exports=api;else root.QuizSession=api;
})(globalThis);
