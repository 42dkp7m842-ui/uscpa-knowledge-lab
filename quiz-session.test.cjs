const test=require('node:test');
const assert=require('node:assert/strict');
const {capture,restore}=require('./quiz-session.js');
const t={id:'topic'},get=id=>id===t.id?t:null;
const q={prompt:'A',options:['a','b','c'],correctIndex:1,explanation:'B'};
const deck=t=>[{t,key:'r',q:{prompt:'Reason?',explanation:'R'}},{t,key:'m0',q}];
const items=[deck(t)[0],{t,key:'m0',q:{...q,options:['c','a','b'],correctIndex:2}}];
const saved=overrides=>JSON.parse(JSON.stringify(capture({items,i:1,answer:0,wrong:[items[1]],why:'review',...overrides},deck,'v1')));
test('Preserve order, grade, wrong question identity and reason',()=>{
 const z=restore(saved(),get,deck);
 assert.deepEqual(z.items,items);
 assert.equal(z.wrong[0],z.items[1]);
 assert.equal(z.answer,0);assert.equal(z.ok,false);assert.equal(z.why,'review');
 const yes=restore(saved({answer:2,wrong:[]}),get,deck);
 assert.equal(yes.ok,true);
});
test('Restore a draft and a self-graded response without regrading',()=>{
 for(const answer of [null,0,1]){
  const z=restore(saved({i:0,answer,wrong:answer===0?[items[0]]:[],response:'利息',reveal:answer!==null}),get,deck);
  assert.equal(z.answer,answer);assert.equal(z.response,'利息');assert.equal(z.ok,answer===1);
 }
});
test('Reject changed materials, deleted topics, inconsistent grades and invalid indices',()=>{
 assert.equal(restore(saved(),()=>null,deck),null);
 const x=saved();x.items[1].source='changed';assert.equal(restore(x,get,deck),null);
 x.items[1]=saved().items[1];x.items[1].order=[0,0,1];assert.equal(restore(x,get,deck),null);
 for(const z of [null,{},saved({answer:7}),saved({i:2}),saved({wrong:[]}),saved({i:0,answer:1,wrong:[]})])assert.equal(restore(z,get,deck),null);
});
const vm=require('node:vm'),fs=require('node:fs');
test('Real lesson: switch away and return to an ungraded draft and a graded question, retaining one attempt',()=>{
 const storage=new Map();
 function mount(hash=''){
  const handlers={};
  const el={dataset:{},addEventListener(k,fn){(handlers[k]??=[]).push(fn)},setAttribute(){},append(){},after(){},querySelector(){return el},remove(){}};
  const doc={documentElement:el,getElementById:id=>id==='app'?el:null,addEventListener(){},createElement:()=>el,querySelector:()=>null,body:el};
  const ctx={document:doc,window:{addEventListener(){},dispatchEvent(){},scrollTo(){},confirm:()=>true},Event,crypto,matchMedia:()=>({matches:false}),localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},location:{hash,pathname:'/',search:''},history:{replaceState(){}},setTimeout(){},console};
  for(const file of ['exam-course.js','research-catalog.js','quiz-session.js','studio.js']){
   let source=fs.readFileSync(__dirname+'/'+file,'utf8');
   if(file==='studio.js')source=source.replace('window.KnowledgeStudio = {','window.debug={start,deck,all,answer,state,stats,checkpoint,navigate};window.KnowledgeStudio = {');
   vm.runInNewContext(source,ctx,{filename:file});
  }
  return {...ctx.window.debug,html:()=>el.innerHTML};
 }
 let a=mount(),topic=a.all().find(t=>a.deck(t).length>1&&a.deck(t)[0].key==='r');
 a.start(a.deck(topic));a.state.quiz.response='draft <test>';a.checkpoint();
 a.navigate('home');assert.match(a.html(),/続きを解く/);
 a=mount('#continue');assert.match(a.html(),/draft &lt;test&gt;/);
 a.state.quiz.reveal=true;a.answer(0);
 const next=mount('#continue');
 assert.equal(next.state.quiz.answer,0);next.answer(1);
 assert.equal(next.stats(topic).attempts,1);
 assert.equal(next.state.quiz.wrong.length,1);
 assert.match(next.html(),/次の問題へ/);
});
