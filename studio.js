'use strict';
(() => {
  const course = window.USCPA_EXAM_COURSE;
  if (!Array.isArray(course) || !course.length) {
    const status = document.getElementById('app');
    if (status) status.textContent = '教材を読み込めませんでした。通信を確認し、アプリを開き直してください。';
    return;
  }
  const STORAGE_KEY = 'uscpa-knowledge-lab-db-2027';
  const NOTES_KEY = 'uscpa-knowledge-mistakes-2027';
  const LEGACY_STORAGE_KEY = 'uscpa-knowledge-lab-db-v1';
  const LEGACY_NOTES_KEY = 'uscpa-knowledge-mistakes-v1';
  const PREVIEW_KEY = 'knowledge-topic-preview-2027';
  const courseOrder = new Map(course.map((topic,index) => [topic.id,index]));
  const blueprintWeights = {
    FAR:[['財務報告','30〜40%'],['主な貸借対照表科目','30〜40%'],['特定取引','25〜35%']],
    REG:[['倫理・職業責任・連邦税務手続','10〜20%'],['商法','15〜25%'],['財産取引','5〜15%'],['個人課税','22〜32%'],['事業体課税','23〜33%']],
    TCP:[['個人の税務・資産計画','30〜40%'],['事業体の税務','30〜40%'],['事業体の税務計画','10〜20%'],['資産処分','10〜20%']],
    AUD:[['倫理・職業責任・一般原則','15〜25%'],['リスク評価と監査計画','25〜35%'],['監査手続と証拠','30〜40%'],['結論と報告','10〜20%']]
  };
  const SUBJECTS = ['FAR', 'REG', 'TCP', 'AUD'];
  const SUBJECT_NAMES = {FAR:'財務会計', REG:'税法・商法', AUD:'監査', TCP:'税務・プランニング'};
  const ICON_PATHS = {
    home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
    repeat:'<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/>',
    layers:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    plus:'<path d="M12 5v14m-7-7h14"/>',
    search:'<circle cx="10.8" cy="10.8" r="7.5"/><path d="m16.5 16.5 5 5"/>',
    arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
    back:'<path d="m14 6-6 6 6 6"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    edit:'<path d="M12 20h9M4 16l-.5 4.5L8 20l11-11a2 2 0 0 0-3-3L5 17"/>',
    save:'<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M7 3v6h9V3M7 21v-8h10v8"/>',
    upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
    download:'<path d="M12 3v13m-5-5 5 5 5-5M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    star:'<path d="m12 2 3.1 6.35 7 1.02-5.05 4.93 1.2 6.97L12 18l-6.25 3.27 1.2-6.97L1.9 9.37l7-1.02L12 2Z"/>',
    trash:'<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m3 0-1 15H6L5 6m5 4v7m4-7v7"/>',
    alert:'<path d="m12 3 10 18H2L12 3ZM12 9v5m0 3v.1"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    close:'<path d="M18 6 6 18M6 6l12 12"/>',
    light:'<path d="M9 18h6m-6 3h6M8 14c-2-2-2.5-4-2-6a6.5 6.5 0 0 1 12.8 0c.4 2-.3 4-2.3 6l-1.5 2H9z"/>',
    chart:'<path d="M4 20V10m6 10V4m6 16v-7m5 7H2"/>'
  };
  function icon(name, size=18) { return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name]||ICON_PATHS.book}</svg>`; }
  function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function getText(obj,k,fallback='') { return typeof obj?.[k] === 'string' ? obj[k].slice(0,12000) : fallback; }
  function randomId() { return 'topic-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8); }
  function normalizeResearch(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
    const references = (Array.isArray(raw.references) ? raw.references : []).map(ref => {
      try {
        const url = new URL(getText(ref, 'url').trim());
        if (url.protocol !== 'https:' || url.username || url.password || url.hostname === 'example.org') return null;
        return {title:getText(ref, 'title').trim().slice(0, 240) || url.hostname, url:url.href, scope:getText(ref, 'scope').slice(0, 1200)};
      } catch { return null; }
    }).filter(Boolean).slice(0, 20);
    return {
      material:getText(raw,'material'), supplemental:getText(raw,'supplemental'), unresolved:getText(raw,'unresolved'),
      asOf:/^\d{4}-\d{2}-\d{2}$/.test(raw.asOf || '') ? raw.asOf : '', references
    };
  }

  function normalizeTopic(raw, existing=[]) {
    if(!raw || typeof raw!=='object' || !SUBJECTS.includes(raw.subject)) throw Error('subjectはFAR・REG・AUD・TCPのいずれかにしてください。');
    if(!getText(raw,'title').trim()) throw Error('論点タイトルが空です。');
    const matched = existing.find(t => t.subject===raw.subject && t.title===raw.title);
    const listOf = (arr,max=40) => Array.isArray(arr) ? arr.slice(0,max).filter(x=>typeof x==='string').map(x=>x.slice(0,3000)) : [];
    const comparisons = (Array.isArray(raw.comparisons) ? raw.comparisons : []).slice(0,30).map(c=>({label:getText(c,'label').slice(0,200),detail:getText(c,'detail').slice(0,3000)})).filter(c=>c.label||c.detail);
    const questions = (Array.isArray(raw.questions) ? raw.questions : []).slice(0,60).map(q=>{
      if(!q || typeof q.prompt!=='string' || !Array.isArray(q.options)) return null;
      const options = q.options.slice(0,6).filter(x=>typeof x==='string').map(x=>x.slice(0,800));
      if(options.length<2 || !Number.isInteger(q.correctIndex) || q.correctIndex<0 || q.correctIndex>=options.length || !q.prompt.trim()) return null;
      return {prompt:q.prompt.slice(0,1200),options,correctIndex:q.correctIndex,explanation:getText(q,'explanation').slice(0,2000)};
    }).filter(Boolean);
    const id = getText(raw,'id').trim().slice(0,180) || matched?.id || randomId();
    if (['__proto__','constructor','prototype'].includes(id)) throw Error('論点IDが不正です。');
    return {
      id, subject:raw.subject,
      area:getText(raw,'area','未分類').trim()||'未分類',title:raw.title.trim().slice(0,200),english:getText(raw,'english'),
      tags:listOf(raw.tags,20),summary:getText(raw,'summary'),why:getText(raw,'why'),steps:listOf(raw.steps),formula:getText(raw,'formula'),
      relatedIds:listOf(raw.relatedIds??matched?.relatedIds),terms:listOf(raw.terms??matched?.terms),
      practice:(Array.isArray(raw.practice)?raw.practice:matched?.practice||[]).filter(q=>q&&['仕訳','計算','TBS'].includes(q.kind)&&typeof q.prompt==='string'&&typeof q.answer==='string'&&q.answer.trim()&&q.prompt.trim()).slice(0,60).map(q=>({kind:q.kind,prompt:q.prompt.slice(0,4000),answer:q.answer.slice(0,4000),fields:(Array.isArray(q.fields)?q.fields:[]).filter(f=>f&&typeof f.label==='string'&&typeof f.answer==='string'&&f.label.trim()&&f.answer.trim()).slice(0,20).map(f=>({label:f.label.slice(0,240),answer:f.answer.slice(0,800)}))})),
      comparisons,pitfalls:listOf(raw.pitfalls),example:getText(raw,'example'),questions,
      source:getText(raw,'source','ユーザー追加') || 'ユーザー追加', research:normalizeResearch(raw.research ?? matched?.research)
    };
  }
  function initialDb() { return {version:1,topics:course.map(t=>normalizeTopic(t)),progress:{},settings:{createdAt:new Date().toISOString(),examEdition:3}}; }
  let storeFailure = false;
  function loadDb() {
    try {
      const raw=localStorage.getItem(STORAGE_KEY);
      if(!raw) return initialDb();
      const saved=JSON.parse(raw);
      if(!saved || !Array.isArray(saved.topics)) throw Error('保存形式が不正');
      const topics=saved.topics.map(x=>{try{return normalizeTopic(x)}catch{return null}}).filter(Boolean);
      if(topics.length!==saved.topics.length)storeFailure=true;return {version:1, topics, progress:typeof saved.progress==='object'&&saved.progress? saved.progress:{},settings:typeof saved.settings==='object'&&saved.settings?saved.settings:{}};
    } catch(e) { storeFailure=true; return initialDb(); }
  }
  let db=loadDb();const readFailed=storeFailure;
  const upgradeNeeded = !db.settings.examEdition;
  const supplementNeeded = Number(db.settings.examEdition || 0) < 3;
  if (upgradeNeeded && !readFailed) {
    const interests = {...db.progress};
    try {
      for (const note of JSON.parse(localStorage.getItem(NOTES_KEY) || '[]')) {
        if (note.id === 'exam27-consolidation') interests[note.id] ??= {};
      }
    } catch { /* Local notes are kept separately. */ }
    db.topics = window.upgradeKnowledgeCourse(db.topics,interests).map(topic=>normalizeTopic(topic));
    db.settings.examEdition=2;
  }
  if (supplementNeeded && !readFailed) {
    const supplemental = course.find(t=>t.id==='exam27-bonds-jp-us');
    if (supplemental && !db.topics.some(t=>t.id===supplemental.id)) db.topics.push(normalizeTopic(supplemental));
    db.settings.examEdition=3;
  }
  const state={view:'home',subject:'ALL',status:'ALL',search:'',detailId:null,detailTab:'explain',detailQuizIndex:0,detailQuizAnswer:null, quiz:null,quizSubject:'ALL',quizMode:'due',modal:null};
  const root=document.getElementById('app');
  function saveDb(notifySync = true) {
    if (readFailed) return false;
    try {
      localStorage.setItem(STORAGE_KEY,JSON.stringify(db));
      storeFailure=false;
      if (notifySync) window.dispatchEvent(new Event('knowledge-dirty'));
      return true;
    } catch {
      storeFailure=true;
      toast('端末への自動保存に失敗しました。バックアップを保存してください。',true);
      return false;
    }
  }
  function prog(id) {return db.progress[id]||{};}
  function studyStatus(id) {return prog(id).mastery||'new';}
  function statusLabel(code){return {new:'未学習',learning:'学習中',review:'要復習',mastered:'定着済み'}[code]||'未学習';}
  function statusTag(code) {const c={new:'tag-muted',learning:'tag-amber',review:'tag-red',mastered:'tag-green'}[code]||'tag-muted';return `<span class="tag ${c}">${statusLabel(code)}</span>`;}
  function isDue(id){const p=prog(id);return Boolean(p.nextReview&&Number(p.nextReview)<=Date.now()) || (p.mastery==='review'&&!p.nextReview);}
  const dueTopics=()=>db.topics.filter(t=>isDue(t.id));
  const qsCount=()=>db.topics.reduce((n,t)=>n+t.questions.length,0);
  function topicsStudied(){return db.topics.filter(t=>studyStatus(t.id)!=='new').length;}
  function topicsMastered(){return db.topics.filter(t=>studyStatus(t.id)==='mastered').length;}
  function navigate(view){state.view=view;state.modal=null;state.quiz=null;render();window.scrollTo({top:0,behavior:'instant'});}
  function showDetail(id){if(!db.topics.find(t=>t.id===id))return;state.detailId=id;state.detailTab='explain';state.detailQuizIndex=0;state.detailQuizAnswer=null;state.view='detail';render();window.scrollTo({top:0,behavior:'instant'});}
  function toast(msg,error=false){document.querySelector('.toast')?.remove();const node=document.createElement('div');node.className='toast'+(error?' error':'');node.setAttribute('role','status');node.textContent=msg;document.body.appendChild(node);setTimeout(()=>node.remove(),3900);}
const colors={FAR:'#458373',REG:'#b67e3f',AUD:'#547ba4',TCP:'#9872a1'}
const dayKey=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
const dayLabel=ms=>new Date(ms).toLocaleDateString('ja-JP',{month:'short',day:'numeric'})
const all=()=>db.topics
const get=id=>all().find(t=>t.id===id)
const stats=t=>prog(t.id)
const recall=t=>[t.summary||t.formula||t.steps.join('、')||t.why||t.example||t.comparisons.map(c=>c.detail).join('、')||t.pitfalls.join('、')||t.english||t.practice[0]?.answer,t.summary?t.why:''].filter(Boolean).join('\n')
function deck(t){
 const list=t.questions.map((q,i)=>({t,q,key:'m'+i}))
 const extra=(key,prompt,explanation)=>{if(explanation&&explanation!==recall(t))list.push({t,key,q:{prompt:'「'+t.title+'」 '+prompt,explanation}})}
 if(!list.length){
  extra('steps','判断手順を順番に説明してください。',t.steps.join('\n'))
  extra('rule','公式や仕訳、適用ルールを再現してください。',t.formula)
  extra('pitfall','間違えやすい点と、間違いを防ぐ方法は？',t.pitfalls.join('\n'))
  extra('compare','次の違いを説明してください。'+t.comparisons.map(x=>x.label).join('／'),t.comparisons.map(x=>x.label+'　'+x.detail).join('\n'))
 }
 t.practice.forEach((q,i)=>extra('practice'+i,q.prompt,q.answer))
 if(recall(t))list.unshift({t,key:'r',q:{prompt:'「'+t.title+'」について、'+(t.summary||t.formula?'判断の決め手とその理由を説明してください。':'覚えている内容を説明してください。'),explanation:recall(t)}})
 return list
}
function shuffled(a){
 const result=a.slice()
 for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}
 return result
}
const weak=t=>stats(t).mastery==='review'||stats(t).missed?.length
const ranked=()=>all().slice().sort((a,b)=>rank(a)-rank(b)||(stats(a).lastStudied||0)-(stats(b).lastStudied||0))
function rank(t){return isDue(t.id)?0:weak(t)?1:studyStatus(t.id)==='new'?2:3}
function mast(){
 return `<header class="mast"><div class="wrap"><button class="wordmark" data-action="nav" data-view="home"><img src="mark.svg" alt="" width="39"><span><small>USCPA</small>Knowledge Lab</span></button>
 <nav>${[['home','今日の学習'],['library','論点一覧'],['review','テスト'],['insights','学習分析'],['data','管理']].map(([v,l])=>`<button class="${(state.view==='detail'?'library':state.view)===v?'here':''}" data-action="nav" data-view="${v}">${l}</button>`).join('')}</nav>
 <div class="actions"><button class="plain" data-palette aria-label="配色切替" title="配色切替">◐</button><button class="btn btn-primary" data-action="intake">${icon('plus',16)} 論点を追加</button></div></div></header>`
}
function row(t,i){
 return `<div class="entry"><button class="plain" data-action="detail" data-id="${esc(t.id)}"><small style="--tone:${colors[t.subject]}">${t.subject}</small><span>${esc(t.title)}<em>${esc(t.area)}　·　${deck(t).length}問</em></span></button><button class="plain" data-action="test" data-id="${esc(t.id)}">${isDue(t.id)?'復習':weak(t)?'再挑戦':'テスト'} ${icon('arrow',15)}</button></div>`
}
function subjects(){
 return `<div class="courses">${SUBJECTS.map(s=>{
 const ts=all().filter(t=>t.subject===s),n=ts.filter(t=>studyStatus(t.id)==='mastered').length
 return `<button style="--tone:${colors[s]}" data-action="subject" data-subject="${s}"><span><b>${s}</b> ${icon('arrow',17)}</span>${SUBJECT_NAMES[s]}<div class="rail"><i style="width:${n/(ts.length||1)*100}%"></i></div>定着 ${n} / ${ts.length} 論点</button>`
 }).join('')}</div>`
}
function meter(){
 const n=all().length,m=topicsMastered(),pct=n?Math.round(100*m/n):0
 return `<section class="card meter"><div class="pair"><h2>定着率</h2><button class="link" data-action="nav" data-view="insights">分析を見る ↗</button></div><div class="dial" style="--p:${pct}%"><b>${pct}<small>%</small></b></div><div class="pair">${[['定着',m],['学習中',topicsStudied()-m],['未学習',n-topicsStudied()]].map(([label,count])=>`<span>${label}<strong>${count}</strong></span>`).join('')}</div></section>`
}
let homeFilter='all';
function topicQueue(list){
 const groups=[['all','すべて',list],['due','復習期限',list.filter(t=>isDue(t.id))],['weak','苦手',list.filter(weak)],['fresh','未学習',list.filter(t=>studyStatus(t.id)==='new')]];
 const selected=groups.find(([id])=>id===homeFilter)||groups[0];
 return `<div class="queue-picks" role="group" aria-label="学習リストを絞り込む">${groups.map(([id,label,topics])=>`<button data-queue-choice="${id}" aria-pressed="${homeFilter===id}">${label} <b>${topics.length}</b></button>`).join('')}</div><div role="status" class="queue-output">${selected[2].slice(0,5).map(row).join('')||'<p class="queue-empty">対象の論点はありません。別の分類を選べます。</p>'}</div>`
}
document.addEventListener('click',event=>{
 const btn=event.target.closest('[data-queue-choice]');if(!btn)return;
 const host=btn.closest('.home-queue');homeFilter=btn.dataset.queueChoice;host.innerHTML=topicQueue(ranked());host.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
});
function home(){
 const list=ranked(),t=list[0],due=dueTopics().length
 if(!t)return '<button class="btn" data-action="restore-samples">標準教材を追加</button>'
 return `<div class="pair headline"><h1>今日の学習</h1><time>${new Date().toLocaleDateString('ja-JP',{month:'long',day:'numeric',weekday:'short'})}</time></div>
 <div class="spot"><section class="focus"><div class="over">${isDue(t.id)?'期限の復習':weak(t)?'苦手論点':'おすすめ論点'}　·　${t.subject} / ${esc(t.area)}</div><h2>${esc(t.title)}</h2><p>${esc(t.english)}</p><div class="focus-queue"><span>期限の復習 <b>${due}件</b></span><span>苦手論点 <b>${list.filter(weak).length}件</b></span></div>
 <div class="toolbar"><button class="gold" data-action="${due||weak(t)?'test':'detail'}" data-id="${esc(t.id)}">${due?'復習を始める':weak(t)?'もう一度解く':'論点を学ぶ'} ${icon('arrow')}</button><button class="glass" data-action="${due||weak(t)?'detail':'test'}" data-id="${esc(t.id)}">${due||weak(t)?'解説を読む':'テスト '+deck(t).length+'問'}</button></div></section>${meter()}</div>
 <div class="pair sectionhead"><h2>学習リスト</h2><button class="link" data-action="nav" data-view="library">すべて見る →</button></div>
 <section class="card home-queue">${topicQueue(list)}</section>
 <div class="pair sectionhead"><h2>科目別の進捗</h2><span>全 ${all().length} 論点 · 2027対策</span></div>${subjects()}
${toolsPanel()}`
}
function toolsPanel(){return `<div class="resources"><a href="./mistake-notes.html">${icon('edit')} 再発防止ノート・実践演習</a><a href="../uscpa-wordlab/">${icon('book')} USCPA 単語帳 ↗</a><a href="../uscpa-wordlab/grammar/#live/case">${icon('book')} GRAMMAR LAB · 英文読解 ↗</a></div>`}
function insights(){
 const sum=k=>all().reduce((s,t)=>s+(Number(stats(t)[k])||0),0)
 const n=sum('attempts'),c=sum('correct')
 const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i-6);return [d,all().reduce((s,t)=>s+(Number(stats(t).days?.[dayKey(d)])||0),0)]})
 const max=Math.max(1,...days.map(d=>d[1]))
 const trouble=ranked().filter(weak)
 const upcoming=all().filter(t=>stats(t).nextReview).sort((a,b)=>stats(a).nextReview-stats(b).nextReview)
 return `<div class="spot"><section class="card pad-card"><h2>直近7日間の解答数</h2><div class="bars">${days.map(([d,v])=>`<div>${v}<i style="height:${90*v/max+2}px"></i>${d.getDate()}日</div>`).join('')}</div><p>累計 ${n} 回　正解 ${c} 回　正答率 ${n?Math.round(c/n*100)+'%':'—'}</p></section>${meter()}</div>
 <p class="muted small mt-3">定着率は定着済み論点の割合です。手動設定を含みます。正答率には自己採点と解き直しを含み、日別集計は新版での解答から始まります。</p>
 ${subjects()}<h2 class="sectionhead">苦手な論点 ・ ${trouble.length} 件</h2><section class="card">${trouble.map(row).join('')||'<p class="pad-card">現在、未解消の誤答はありません。</p>'}</section>
 <h2 class="sectionhead">次の復習日</h2><section class="card">${upcoming.map(t=>`<button class="plain schedule" data-action="test" data-id="${esc(t.id)}">${esc(t.title)}<strong>${isDue(t.id)?'復習待ち':dayLabel(stats(t).nextReview)}</strong></button>`).join('')||'<p class="pad-card">テストに答えると予定が入ります。</p>'}</section>${toolsPanel()}`
}
let checkpointRevision=null,saveWarning=false;
function snapshot(){
 try{return JSON.parse(localStorage.getItem(QuizSession.key))}catch{return null}
}
function pending(){
 const s=snapshot(),z=QuizSession.restore(s,get,deck);
 return z?{session:z,revision:s.revision}:null;
}
function forgetQuiz(){
 try{localStorage.removeItem(QuizSession.key)}catch{}
 checkpointRevision=null;
}
function canContinue(){
 if(!state.quiz)return true;
 if(checkpointRevision!==null&&snapshot()?.revision!==checkpointRevision){
  toast('別の画面でテストが更新されました。ホームから最新の続きに戻ってください。',true);
  return false;
 }
 return true;
}
function checkpoint(){
 const z=state.quiz;
 if(!z||!canContinue())return;
 if(z.i>=z.items.length){forgetQuiz();return}
 try{
  const revision=crypto.randomUUID();
  localStorage.setItem(QuizSession.key,JSON.stringify(QuizSession.capture(z,deck,revision)));
  checkpointRevision=revision;saveWarning=false;
 }catch{
  if(!saveWarning)toast('途中の位置を保存できません。画面を閉じる前にテストを完了してください。',true);
  saveWarning=true;
 }
}
function resumeTest(){
 const saved=pending();
 if(!saved){toast('再開できるテストがありません。教材が変わった場合は新しく始めてください。',true);return}
 state.quiz=saved.session;checkpointRevision=saved.revision;state.view='review';
 render();window.scrollTo(0,0);
}
function resumeCard(){
 const z=pending()?.session;
 if(!z)return '';
 const total=z.items.length,n=z.i+Number(z.answer!==null),t=z.items[z.i].t;
 return `<section class="test-return" aria-label="中断したテスト">
 <div><div class="test-caption">定着テスト　·　${esc(t.subject)}　　${n} / ${total} 問採点済み</div>
 <h2>${esc(t.title)}</h2>
 <div class="rail"><i style="width:${n/total*100}%"></i></div>
 <small>${z.i+1}問目の${z.answer!==null?'採点結果':z.reveal?'解答例':z.response?'下書き':'問題'}から再開</small></div>
 <div class="test-controls"><button class="btn btn-primary" data-action="resume-test">続きを解く ${icon('arrow')}</button>
 <button class="link" data-action="discard-test">中断を解除</button></div></section>`
}
root.addEventListener('input',e=>{
 const z=state.quiz,id=e.target.id;
 if(!z||!['why','response'].includes(id))return;
 z[id==='why'?'why':'response']=e.target.value;checkpoint();
});
window.addEventListener('storage',e=>{
 if(e.key===QuizSession.key&&!state.quiz&&!state.modal&&['home','review'].includes(state.view))render();
});

function buildQuiz(){
 const subject=state.quizSubject=document.querySelector('#quiz-subject').value,mode=state.quizMode=document.querySelector('#quiz-mode').value
 const ts=shuffled(all().filter(t=>(subject==='ALL'||subject===t.subject)&&(mode==='due'?isDue(t.id):mode==='weak'?weak(t):true)))
 const groups=ts.map(t=>shuffled(deck(t)).sort((a,b)=>Number(stats(t).missed?.includes(b.key)||0)-Number(stats(t).missed?.includes(a.key)||0)))
 const items=[]
 while(groups.some(g=>g.length)&&items.length<10)for(const g of groups)if(g.length)items.push(g.shift())
 start(items.slice(0,10))
}
function start(items){
 if(!items.length){toast('対象の問題がありません。科目・モードや論点の要点を確認してください。',true);return}
 if(pending()&&!window.confirm('別のテストを始めると中断した位置と下書きを置き換えます。採点済みの記録は残ります。開始しますか？'))return
 checkpointRevision=null
 state.view='review'
 state.quiz={items:items.map(({q,t,key})=>{
  if(!q.options||!course.some(s=>s.id===t.id&&s.questions.some(x=>x.prompt===q.prompt)))return {q,t,key}
  const order=shuffled(q.options.map((_,i)=>i))
  return {t,key,q:{...q,options:order.map(i=>q.options[i]),correctIndex:order.indexOf(q.correctIndex)}}
 }),i:0,wrong:[],answer:null};checkpoint()
 render();window.scrollTo(0,0)
}
function runningQuiz(){
 const z=state.quiz,total=z.items.length,item=z.items[z.i]
 if(!item)return `<section class="card quiz-shell pad-card"><div class="eyebrow">SESSION REPORT</div><h1>${total-z.wrong.length} / ${total} 問正解</h1><p>${z.wrong.length?'間違えた問題は、解説を閉じてもう一度。':'今回の問題はすべて正解です。次は日を空けて挑戦しましょう。'}</p>${z.wrong.length?'<button class="btn btn-primary" data-action="retry">誤答だけ解き直す</button>':''} <button class="btn" data-action="nav" data-view="home">ホームへ</button><h2 class="sectionhead">復習予定・解説</h2>${[...new Set(z.items.map(x=>x.t))].map(t=>`<button class="plain schedule" data-action="detail" data-id="${esc(t.id)}">${esc(t.title)}<strong>${dayLabel(stats(t).nextReview)}</strong></button>`).join('')}</section>`
 const {t,q,key}=item,done=z.answer!==null
 return `<section class="quiz-shell"><div class="pair"><button class="detail-back" data-action="quit-quiz">← 中断する</button><b>${z.i+1} / ${total} 問</b></div><div class="rail"><i style="width:${(z.i+Number(done))*100/total}%"></i></div>
 <div class="card quiz-card"><div class="eyebrow">${t.subject}　 /　${!q.options?'思い出す・自己採点':'選択問題'}</div><h2>${esc(q.prompt)}</h2>
 ${!q.options?`<textarea class="field" id="response" placeholder="解説を見ず、自分の言葉で説明（口頭でも可）" ${z.reveal?'readonly':''}>${esc(z.response||'')}</textarea>
 ${z.reveal?`<div class="key-take preline">${esc(q.explanation)}</div>${done?'<p>'+(z.answer?'説明できた':'要復習')+'</p>':'<p>解答例の要点を自分で説明できましたか？</p><button class="btn" data-action="grade" data-index="0">まだ曖昧</button> <button class="btn btn-primary" data-action="grade" data-index="1">説明できた</button>'}`:'<button class="btn btn-primary mt-3" data-action="reveal">解答例を見る</button>'}`:quizOptions(q,z.answer,'quiz-answer')}
 ${done?`<div class="pair sectionhead"><span>次回 ${dayLabel(stats(t).nextReview)}</span><button class="btn btn-primary" data-action="quiz-next">${z.i+1===total?'結果を見る':'次の問題へ'} →</button></div>${!z.ok?`<details ${z.why||z.noted?"open":""}><summary>つまずいた理由をメモする</summary><textarea class="field" id="why" maxlength="2000" placeholder="次はどこに注目する？" ${z.noted?"readonly":""}>${esc(z.why||"")}</textarea><button class="btn" data-action="memo" ${z.noted?"disabled":""}>${z.noted?"保存しました":"再発防止ノートに保存"}</button></details>`:''}`:''}</div></section>`
}
function answer(a){
 const z=state.quiz
 if(!z||z.answer!==null||!canContinue())return
 const item=z.items[z.i],{t,key,q}=item,p=stats(t)
 z.answer=a;z.ok=!q.options?!!a:a===q.correctIndex
 const now=new Date(),day=dayKey(now)
 p.attempts=(+p.attempts||0)+1;p.correct=(+p.correct||0)+Number(z.ok);p.lastStudied=+now
 p.days={...p.days,[day]:(Number(p.days?.[day])||0)+1}
 const misses=new Set(Array.isArray(p.missed)?p.missed:[])
 for(const k of misses)if(!deck(t).some(x=>x.key===k))misses.delete(k)
 if(!z.ok){z.wrong.push(item);misses.add(key);p.rounds=0;p.lastPass=null}
 else misses.delete(key)
 p.missed=[...misses]
 if(misses.size){p.mastery='review'}
 else if(p.lastPass!==day&&(!p.nextReview||p.nextReview<=+now||!p.rounds)){
  p.rounds=(Number(p.rounds)||0)+1;p.lastPass=day
  p.mastery=p.rounds>=3?'mastered':'learning'
 }
 if(misses.size||!p.nextReview||p.nextReview<=+now||p.lastPass===day){
  const next=new Date(now);next.setHours(0,0,0,0);next.setDate(next.getDate()+(misses.size?1:[1,3,7,14,30][Math.min(4,(p.rounds||1)-1)]))
  p.nextReview=+next
 }
 db.progress[t.id]=p;saveDb();checkpoint();render()
 document.querySelector('.quiz-result,.quiz-card .sectionhead')?.scrollIntoView({block:'nearest'})
}
function memo(b){
 const note=document.querySelector('#why').value.trim(),z=state.quiz,{t,q}=z.items[z.i]
 if(!note)return toast('メモを入力してください',true)
 try{
  const key=NOTES_KEY,list=JSON.parse(localStorage.getItem(key)||'[]')
  list.push({entryId:crypto.randomUUID(),id:t.id,title:t.title,date:new Date().toLocaleDateString('sv-SE'),note:q.prompt+'\n'+note,reason:'テスト'})
  localStorage.setItem(key,JSON.stringify(list));window.dispatchEvent(new Event('knowledge-dirty'));b.disabled=true;b.textContent='保存しました';z.noted=true;z.why=note;document.querySelector('#why').readOnly=true;checkpoint()
 }catch{toast('保存できませんでした',true)}
}

  function filterTopics(){let items=db.topics.filter(t=>state.subject==='ALL'||t.subject===state.subject);if(state.status==='favorite')items=items.filter(t=>prog(t.id).favorite);else if(state.status==='due')items=items.filter(t=>isDue(t.id));else if(state.status!=='ALL')items=items.filter(t=>studyStatus(t.id)===state.status);const q=state.search.trim().toLocaleLowerCase();if(q)items=items.filter(t=>[t.title,t.english,t.area,t.summary,t.tags.join(' '),t.subject].join(' ').toLocaleLowerCase().includes(q));return items.sort((a,b)=>SUBJECTS.indexOf(a.subject)-SUBJECTS.indexOf(b.subject)||(courseOrder.get(a.id)??Infinity)-(courseOrder.get(b.id)??Infinity)||a.area.localeCompare(b.area,'ja')||a.title.localeCompare(b.title,'ja'));}
  function topicCard(t){const p=prog(t.id);return `<article class="topic-card"><button class="topic-open" data-action="detail" data-id="${esc(t.id)}"><div class="meta-pills"><span class="tag tag-${t.subject}">${t.subject}</span><span class="tag tag-muted">${esc(t.area)}</span>${isDue(t.id)?'<span class="tag tag-red">期限到来</span>':''}</div><h3>${esc(t.title)}</h3><div class="en">${esc(t.english||'')}</div><p>${esc(t.summary||'要点を追加してカスタマイズしましょう。')}</p></button><div class="foot">${statusTag(studyStatus(t.id))}<div class="toolbar"><span class="tiny muted">${deck(t).length} 問</span><button class="icon-btn ${p.favorite?'on':''}" data-action="favorite" data-id="${esc(t.id)}" title="お気に入り" aria-label="お気に入りを切り替え">${icon('star')}</button></div></div></article>`;}
  function examWeights() {
    const weights=blueprintWeights[state.subject];
    if(!weights)return '';
    return `<details class="card pad-card exam-weights"><summary>${state.subject}の出題ウェイト・2027年</summary><dl>${weights.map(([area,weight])=>`<dt>${area}</dt><dd>${weight}</dd>`).join('')}</dl><a href="https://www.aicpa-cima.com/resources/article/learn-what-is-tested-on-the-cpa-exam" target="_blank" rel="noopener noreferrer">AICPAの公式出題範囲 ↗</a></details>`;
  }
  function library(){return `${examWeights()}<div class="filters" role="group" aria-label="科目">${['ALL',...SUBJECTS].map(s=>`<button class="chip ${state.subject===s?'active':''}" data-action="filter-subject" data-subject="${s}">${s==='ALL'?'すべて':s}</button>`).join('')}</div><div class="searchline"><div class="searchbox">${icon('search')}<input id="topic-search" class="field" type="search" placeholder="論点・英語・キーワードで検索" value="${esc(state.search)}" autocomplete="off" aria-label="論点検索"></div><button class="btn btn-primary" data-action="intake">${icon('plus')}<span>追加</span></button></div><div class="filters" role="group" aria-label="学習ステータス">${[['ALL','全件'],['new','未学習'],['learning','学習中'],['review','要復習'],['mastered','定着済み'],['due','復習期限'],['favorite','★ お気に入り']].map(([k,v])=>`<button class="chip ${state.status===k?'active':''}" data-action="filter-status" data-status="${k}">${v}</button>`).join('')}</div><div id="library-results">${libraryResults()}</div>`;}
  function libraryResults(){const items=filterTopics();return `<div class="list-meta"><span>${items.length} 件の論点</span><span>タップで解説・比較・演習</span></div>${items.length?`<div class="topic-list">${items.map(topicCard).join('')}</div>`:`<div class="card empty">${icon('search',32)}<h3>該当する論点がありません</h3><p class="small">検索条件を変えるか、新しい論点を登録してください。</p><button class="btn btn-primary mt-3" data-action="add">${icon('plus')} 論点を追加</button></div>`}`;}
  function renderLibraryResults(){const box=document.getElementById('library-results');if(box)box.innerHTML=libraryResults();}
  function detail(){const t=db.topics.find(x=>x.id===state.detailId);if(!t)return `<div class="card empty">論点が見つかりません。</div>`;const p=prog(t.id);return `<button class="detail-back" data-action="nav" data-view="library">${icon('back')} 論点一覧へ戻る</button><section class="card detail-head"><div class="meta-pills"><span class="tag tag-${t.subject}">${t.subject}</span><span class="tag tag-muted">${esc(t.area)}</span>${isDue(t.id)?'<span class="tag tag-red">復習期限</span>':''}</div><h1>${esc(t.title)}</h1><p class="en">${esc(t.english)}</p><div class="detail-head-actions">${statusTag(studyStatus(t.id))}<button class="btn btn-primary" data-action="test" data-id="${esc(t.id)}" ${deck(t).length?'':'disabled'}>定着テストを開始</button><button class="btn btn-sm" data-action="favorite" data-id="${esc(t.id)}">${icon('star')} ${p.favorite?'お気に入り中':'お気に入り'}</button></div><details class="detail-management"><summary>論点・学習状態を管理</summary><div class="detail-head-actions"><button class="btn btn-sm" data-action="intake-topic" data-id="${esc(t.id)}">調べて補足</button><button class="btn btn-sm" data-action="set-status" data-id="${esc(t.id)}" data-status="learning">学習中</button><button class="btn btn-sm" data-action="set-status" data-id="${esc(t.id)}" data-status="review">要復習</button><button class="btn btn-sm" data-action="set-status" data-id="${esc(t.id)}" data-status="mastered">手動で定着</button><button class="btn btn-sm" data-action="edit" data-id="${esc(t.id)}">編集</button></div></details></section><div class="detail-tabs" role="tablist" aria-label="論点の表示切り替え">${[['explain','理解・要点'],['compare','比較・注意点'],...(t.practice.length ? [['practice','実践演習']] : []),['quiz','定着テスト']].map(([k,v])=>`<button role="tab" aria-selected="${state.detailTab===k}" class="tab ${state.detailTab===k?'active':''}" data-action="${k==='quiz'?'test':'detail-tab'}" data-id="${esc(t.id)}" data-tab="${k}">${v}</button>`).join('')}</div>${state.detailTab==='explain'?detailExplain(t)+detailResearch(t):state.detailTab==='compare'?detailCompare(t):state.detailTab==='practice'?detailPractice(t):''}<p class="small muted" style="padding:4px 2px">出典・メモ：${esc(t.source)}。税法や監査基準等の改訂は学習教材で確認してください。</p><a class="btn" href="./mistake-notes.html#${encodeURIComponent(t.id)}">関連論点・仕訳・演習ノート ↗</a>`;}
  function detailExplain(t){return `<section class="card detail-section"><h2><span>${icon('light')}</span>まず結論</h2><div class="key-take preline">${esc(t.summary||'ここに要点を記録できます。')}</div></section>${t.why?`<section class="card detail-section"><h2><span>${icon('target')}</span>なぜそうなる？</h2><p class="preline">${esc(t.why)}</p></section>`:''}${t.steps.length?`<section class="card detail-section"><h2><span>${icon('layers')}</span>理解の順序・手順</h2><ol class="step-list">${t.steps.map(x=>`<li><span>${esc(x)}</span></li>`).join('')}</ol></section>`:''}${t.formula?`<section class="card detail-section"><h2><span>${icon('chart')}</span>公式・仕訳・ルール</h2><div class="formula">${esc(t.formula)}</div></section>`:''}${t.example?`<section class="card detail-section"><h2><span>${icon('book')}</span>具体例</h2><p class="preline">${esc(t.example)}</p></section>`:''}<div class="toolbar"><button class="btn btn-primary" data-action="detail-tab" data-tab="compare">比較・ひっかけへ ${icon('arrow')}</button><button class="btn" data-action="test" data-id="${esc(t.id)}">確認問題へ ${icon('arrow')}</button></div>`;}
  function detailPractice(topic) {
    return topic.practice.map((exercise,index) => `<section class="card detail-section"><h2>${esc(exercise.kind)} 実践演習 ${topic.practice.length > 1 ? index + 1 : ''}</h2>
      <p class="preline">${esc(exercise.prompt)}</p>
      ${exercise.fields.map(field=>`<label class="form-group"><span class="label">${esc(field.label)}</span><input class="field" type="text" autocomplete="off"></label>`).join('')}
      <details class="practice-answer"><summary>模範解答・判断手順を表示</summary>
        <p class="preline">${esc(exercise.answer)}</p>${exercise.fields.length ? `<dl>${exercise.fields.map(field=>`<dt>${esc(field.label)}</dt><dd>${esc(field.answer)}</dd>`).join('')}</dl>` : ''}
      </details></section>`).join('');
  }
  function detailResearch(topic) {
    const r = topic.research;
    if (!r) return '';
    const paragraph = (label, value) => value ? `<h3>${label}</h3><p class="preline">${esc(value)}</p>` : '';
    return `<section class="card detail-section intake-references"><h2>教材・調査の根拠</h2>
      ${paragraph('教材の内容', r.material)}
      ${paragraph('調査で確認・補足した内容', r.supplemental)}
      ${paragraph('未確認・適用条件', r.unresolved)}
      ${r.asOf ? `<p class="form-help">調査日 ${esc(r.asOf)}</p>` : ''}
      <ul>${r.references.map(ref => `<li><a href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer">${esc(ref.title)}</a> ${esc(ref.scope)}</li>`).join('')}</ul></section>`;
  }
  function detailCompare(t){return `${t.comparisons.length?`<section class="card detail-section"><h2><span>${icon('layers')}</span>比較・区別</h2><div class="compare-grid">${t.comparisons.map(c=>`<div class="compare-item"><strong>${esc(c.label)}</strong><p class="preline">${esc(c.detail)}</p></div>`).join('')}</div></section>`:''}${t.pitfalls.length?`<section class="card detail-section"><h2><span>${icon('alert')}</span>間違えやすいポイント</h2><ul class="bullet-list">${t.pitfalls.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>`:''}${!t.comparisons.length&&!t.pitfalls.length?`<div class="card empty"><h3>比較・注意点は未登録です</h3><button class="btn" data-action="edit" data-id="${esc(t.id)}">追記する</button></div>`:''}<div class="toolbar"><button class="btn btn-primary" data-action="test" data-id="${esc(t.id)}">確認問題へ ${icon('arrow')}</button></div>`;}
  function quizOptions(q,answer,action){const done=answer!=null;return `<div class="options">${q.options.map((o,i)=>{const style=done&&i===q.correctIndex?'correct':done&&i===answer?'selected-wrong':'';return `<button class="option ${style}" data-action="${action}" data-index="${i}" ${done?'disabled':''}><span class="letter">${String.fromCharCode(65+i)}</span><span>${esc(o)}</span></button>`;}).join('')}</div>${done?`<div class="quiz-result ${answer===q.correctIndex?'':'wrong'}"><h3>${answer===q.correctIndex?'✓ 正解！':'↻ 要復習：正解は '+String.fromCharCode(65+q.correctIndex)}</h3><p>${esc(q.explanation||q.options[q.correctIndex])}</p></div>`:''}`;}
  function review(){if(state.quiz)return runningQuiz();const due=dueTopics(),dueQs=due.reduce((n,t)=>n+deck(t).length,0);return `<section class="review-setup"><div class="card review-hero mb-3"><div class="number">${due.length}<span> 論点</span></div><div><h2 style="margin:0;font-size:17px">今日の復習待ち</h2><p>${dueQs} 問が対象です。間違えた問題は翌日復習、正答が続くと間隔が延びます。</p></div></div><div class="card form-panel"><h2>演習を始める</h2><div class="form-group"><label class="label" for="quiz-subject">科目</label><select class="field" id="quiz-subject">${[['ALL','全科目'],...SUBJECTS.map(s=>[s,s])].map(([v,n])=>`<option value="${v}" ${state.quizSubject===v?'selected':''}>${n}</option>`).join('')}</select></div><div class="form-group"><label class="label" for="quiz-mode">演習モード</label><select class="field" id="quiz-mode"><option value="due" ${state.quizMode==='due'&&due.length?'selected':''}>期限が来た論点を復習</option><option value="all" ${state.quizMode==='all'||(!due.length&&state.quizMode==='due')?'selected':''}>全論点から自由演習</option><option value="weak" ${state.quizMode==='weak'?'selected':''}>苦手論点のみ</option></select></div><div class="notice mb-3">1回最大10問。解答すると正誤と解説を表示し、理解度と次回復習日を自動更新します。</div><button class="btn btn-primary btn-block" data-action="start-quiz">${icon('arrow')} 演習スタート</button></div><div class="mt-5"><div class="section-title"><h2>復習ルール</h2></div><div class="card pad-card"><p class="small"><strong>正解</strong>：未解消の誤答がなく、復習日以降に正解すると1 → 3 → 7 → 14 → 30日の間隔で復習。</p><p class="small"><strong>不正解</strong>：その問題を苦手に登録し、翌日から復習対象に。</p><p class="small muted" style="margin:0">初回と期限後の復習2回で定着。同じ日の連続正解は1回分です。ブラウザのデータを消すと記録も消えるため、定期的なバックアップを推奨します。</p></div></div></section>`;}
  function dataPage(){return `<div id="knowledge-cloud-slot"></div><section class="card data-card mt-3"><h2>教材・論点を追加</h2><div class="toolbar"><button class="btn btn-primary" data-action="intake">画像・論点名から取り込む</button><button class="btn" data-action="add">手入力で追加</button></div></section><div class="data-grid mt-3"><section class="card data-card"><div class="eyebrow">BACKUP & RESTORE</div><h2>① バックアップ</h2><p>論点・学習状況・お気に入り（再発防止ノートは別保存）を1つのJSONファイルに保存。機種変更時にも復元できます。</p><button class="btn btn-primary" data-action="export-backup">${icon('download')} 全データを書き出す</button><button class="btn" data-action="export-topics">${icon('download')} 論点だけ出力</button><p class="form-help">最後に書き出したファイルは「ファイル」アプリ等へ保存してください。自動でクラウド共有はされません。</p></section><section class="card data-card"><div class="eyebrow">IMPORT TOPICS</div><h2>② 論点を追加・復元</h2><p>ChatGPT作成の論点JSONや、アプリから書き出したバックアップを取り込めます。</p><div class="form-group"><label for="import-mode" class="label">読み込み方法</label><select id="import-mode" class="field"><option value="merge">追加・更新（今のデータを残す）</option><option value="replace">全置換（現在のデータを入れ替え）</option></select></div><input id="import-file" type="file" accept=".json,application/json" hidden><button class="btn btn-primary" data-action="choose-file">${icon('upload')} JSONファイルを選ぶ</button></section><section class="card data-card"><div class="eyebrow">PASTE JSON</div><h2>③ JSONを貼り付け</h2><p>ChatGPTが生成したJSONを貼り付けるだけで、複数の論点を一度に登録できます。</p><label class="label" for="json-paste">JSON本文</label><textarea id="json-paste" class="field" rows="6" placeholder='{"topics": [{"subject":"FAR", "title":"...", "summary":"..."}]}'></textarea><button class="btn btn-primary mt-3" data-action="import-paste">${icon('plus')} 貼り付け内容を取り込む</button></section><section class="card data-card"><div class="eyebrow">ADD WITH CHATGPT</div><h2>標準教材論点</h2><p>標準教材が消えてしまった場合に再追加できます。</p><button class="btn" data-action="restore-samples">標準教材を不足分だけ追加</button></section></div><section class="card data-card mt-5"><h2>保存について大切なこと</h2><p>端末内にも保存します。クラウド同期を使う場合は、各端末で同じアカウントにログインしてください。</p><div class="notice">週に1回、または論点を大量追加した直後に「全データを書き出す」をおすすめします。ブラウザの履歴・サイトデータ削除で学習記録が消える場合があります。</div><div class="divider"></div><h2>旧版の学習データ</h2><p>入れ替え前の論点・進捗・ノートは、旧版バックアップとして書き出せます。</p><button class="btn" data-action="export-legacy">旧版の端末データを書き出す</button><div class="divider"></div><button class="btn btn-danger" data-action="reset-all">${icon('trash')} 全データを初期化</button></section>`;}
  function input(name,label,value='',placeholder='',type='text',help=''){return `<div class="form-group"><label class="label" for="f-${name}">${label}</label>${type==='textarea'?`<textarea class="field" id="f-${name}" name="${name}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`:`<input class="field" id="f-${name}" name="${name}" type="${type}" placeholder="${esc(placeholder)}" value="${esc(value)}">`}${help?`<div class="form-help">${help}</div>`:''}</div>`;}
  function modalForm(){if(!state.modal)return '';const edit=state.modal.kind==='edit';const t=edit?db.topics.find(x=>x.id===state.modal.id):null;const x=t||{subject:state.subject==='ALL'?'FAR':state.subject,area:'',title:'',english:'',summary:'',why:'',steps:[],formula:'',comparisons:[],pitfalls:[],example:'',tags:[],source:'',questions:[]};const q=x.questions?.[0];return `<div class="modal-layer" id="modal-layer"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div class="modal-head"><h2 id="dialog-title">${edit?'論点を編集':'新しい論点を追加'}</h2><button class="icon-btn" data-action="close-modal" aria-label="閉じる">${icon('close')}</button></div><div class="modal-body"><form id="topic-form"><div class="form-grid"><div class="form-group"><label class="label" for="f-subject">科目 *</label><select class="field" id="f-subject" name="subject">${SUBJECTS.map(s=>`<option value="${s}" ${x.subject===s?'selected':''}>${s}</option>`).join('')}</select></div>${input('area','分類・チャプター',x.area,'例：Liabilities')}${input('title','論点タイトル *',x.title,'例：社債の実効利息法')}${input('english','英語名',x.english,'例：Effective Interest Method')}</div>${input('summary','結論・要点',x.summary,'最も重要な結論を記載','textarea')}${input('why','なぜそうなる？',x.why,'理解のための理由を記載','textarea')}${input('formula','公式・仕訳・ルール',x.formula,'計算式や仕訳を記載','textarea')}${input('steps','理解の順序・手順（1行1項目）',x.steps.join('\n'),'手順を1行ずつ入力','textarea')}${input('comparisons','比較（1行につき「項目｜説明」）',x.comparisons.map(c=>c.label+'｜'+c.detail).join('\n'),'割引発行｜帳簿価額が増加','textarea')}${input('pitfalls','ひっかけ・注意点（1行1項目）',x.pitfalls.join('\n'),'注意点を1行ずつ入力','textarea')}${input('example','具体例',x.example,'簡単な具体例や数値例','textarea')}<div class="form-grid">${input('tags','検索タグ（カンマ区切り）',x.tags.join(', '),'社債, interest, FAR')}${input('source','教材・出典メモ',x.source,'TAC講義 第○章')}</div><div class="divider"></div><h3>4択の確認問題 <span class="small muted">（任意）</span></h3><div class="notice mb-3">ここでは最初の1問を編集します。複数問の登録・編集はJSON取り込みで対応します。${edit&&x.questions.length>1?'既存の2問目以降はそのまま残します。':''}</div>${input('prompt','問題文',q?.prompt||'','例：割引発行社債の帳簿価額はどう変化する？')}${[['a','A',0],['b','B',1],['c','C',2],['d','D',3]].map(([k,label,i])=>input('option-'+k,'選択肢 '+label,q?.options[i]||'','回答候補')).join('')}<div class="form-group"><label class="label" for="f-correct">正解</label><select class="field" id="f-correct" name="correct">${[0,1,2,3].map(i=>`<option value="${i}" ${q?.correctIndex===i?'selected':''}>${'ABCD'[i]}</option>`).join('')}</select></div>${input('explanation','正解の解説',q?.explanation||'','なぜその選択肢が正解なのか','textarea')}<div class="toolbar"><button class="btn btn-primary" type="submit">${icon('save')} ${edit?'変更を保存':'論点を登録'}</button><button class="btn" type="button" data-action="close-modal">キャンセル</button>${edit?`<button class="btn btn-danger" type="button" data-action="delete-topic" data-id="${esc(x.id)}">${icon('trash')} 削除</button>`:''}</div></form></div></section></div>`;}
  function formLines(v){return v.split('\n').map(s=>s.trim()).filter(Boolean);}
  function saveForm(form){const fd=new FormData(form);const v=k=>String(fd.get(k)||'').trim();if(!v('title')){toast('論点タイトルを入力してください。',true);form.querySelector('#f-title').focus();return;}const editing=state.modal?.kind==='edit';const old=editing?db.topics.find(x=>x.id===state.modal.id):null;let questions=old?[...old.questions]:[];if(v('prompt')){const options=['a','b','c','d'].map(k=>v('option-'+k));if(options.filter(Boolean).length!==4){toast('確認問題を設定する場合、選択肢A〜Dをすべて入力してください。',true);return;}const q={prompt:v('prompt'),options,correctIndex:Number(v('correct')),explanation:v('explanation')};if(questions.length)questions[0]=q;else questions=[q];}else if(old&&old.questions.length){questions=old.questions;}const raw={relatedIds:old?.relatedIds,terms:old?.terms,practice:old?.practice,id:old?.id||randomId(),subject:v('subject'),area:v('area')||'未分類',title:v('title'),english:v('english'),summary:v('summary'),why:v('why'),steps:formLines(v('steps')),formula:v('formula'),comparisons:formLines(v('comparisons')).map(line=>{const [label,...rest]=line.split(/[｜|]/);return {label:label.trim(),detail:rest.join('｜').trim()};}),pitfalls:formLines(v('pitfalls')),example:v('example'),tags:v('tags').split(/[,，]/).map(s=>s.trim()).filter(Boolean),source:v('source')||'ユーザー追加',questions,research:old?.research};let topic;try{topic=normalizeTopic(raw,db.topics);}catch(e){toast(e.message,true);return;}if(old){db.topics=db.topics.map(t=>t.id===old.id?topic:t);}else db.topics.push(topic);saveDb();state.modal=null;showDetail(topic.id);toast(old?'論点を更新しました':'論点を追加しました');}
  function setManualStatus(id,value){const p=prog(id);p.mastery=value;if(value==='mastered')p.missed=[];p.rounds=value==='mastered'?3:0;p.lastPass=null;p.lastStudied=Date.now();p.nextReview=value==='review'?Date.now()-1000:value==='mastered'?Date.now()+30*86400000:null;p.streak=value==='mastered'?Math.max(3,p.streak||0):value==='review'?0:(p.streak||0);db.progress[id]=p;saveDb();render();toast('理解度を「'+statusLabel(value)+'」に変更しました');}
  function dateFilename(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function downloadJson(obj,name){const blob=new Blob([JSON.stringify(obj,null,2)],{type:'application/json;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),45000);toast('JSONを書き出しました。「ファイル」に保存してください。');}
  function parseImportText(raw){const stripped=raw.trim().replace(/^\uFEFF/,'').replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');let data;try{data=JSON.parse(stripped);}catch(e){throw Error('JSONとして読み込めません。JSONのみを貼り付けてください。');}const arr=Array.isArray(data)?data:Array.isArray(data?.topics)?data.topics:null;if(!arr)throw Error('JSONにtopics配列がありません。');if(!arr.length)throw Error('論点が0件です。');if(arr.length>10000)throw Error('一度に取り込める論点は最大10,000件です。');return {arr,progress:data?.progress,settings:data?.settings,notes:data?.notes};}
  function doImport(text){let parsed;try{parsed=parseImportText(text);}catch(e){toast(e.message,true);return;}const mode=document.getElementById('import-mode')?.value||'merge';if(mode==='replace'&&!window.confirm(`全置換します。現在の${db.topics.length}件と学習記録は上書きされます。バックアップを保存しましたか？`))return;
    const incoming=[];const errors=[];for(let i=0;i<parsed.arr.length;i++){try{incoming.push(normalizeTopic(parsed.arr[i], [...db.topics,...incoming]));}catch(e){errors.push(`${i+1}件目: ${e.message}`);}}
    if(!incoming.length){toast('有効な論点がありません。'+errors.slice(0,1).join(''),true);return;}
    let updated=0,added=0;
    if(mode==='replace'){db.topics=[];db.progress={};if(parsed.settings&&typeof parsed.settings==='object'&&!Array.isArray(parsed.settings))db.settings=parsed.settings;}
    const sourceToTargetId=new Map();
    const index=new Map(db.topics.map((t,i)=>[t.id,i]));
    for(const t of incoming){const sameByTitle=db.topics.find(x=>x.subject===t.subject&&x.title===t.title);const idx=index.has(t.id)?index.get(t.id):sameByTitle?db.topics.indexOf(sameByTitle):-1;
      if(idx>=0){const original=db.topics[idx];db.topics[idx]={...t,id:original.id};sourceToTargetId.set(t.id,original.id);updated++;}else{index.set(t.id,db.topics.length);db.topics.push(t);sourceToTargetId.set(t.id,t.id);added++;}}
    if(parsed.progress && typeof parsed.progress==='object' && !Array.isArray(parsed.progress)){
      for(const t of incoming){const p=parsed.progress[t.id];if(p&&typeof p==='object'&&!Array.isArray(p))db.progress[sourceToTargetId.get(t.id)||t.id]={...db.progress[sourceToTargetId.get(t.id)||t.id],...p};}
    }
    if (!saveDb()) return;
    if(mode==='replace'||!pending())forgetQuiz();
    if (Array.isArray(parsed.notes)) {
      try {
        const local = mode === 'replace' ? [] : JSON.parse(localStorage.getItem(NOTES_KEY) || '[]');
        const keyFor = (note,id = note.id) => JSON.stringify([id,note.date,note.reason,note.note]);
        const existing = new Set(local.flatMap(note => [note.entryId,keyFor(note)]));
        for (const row of parsed.notes) {
          if (!row || typeof row.note !== 'string' || !row.note.trim() || !sourceToTargetId.has(row.id)) continue;
          const id = sourceToTargetId.get(row.id);
          const signature = keyFor(row,id);
          if ((row.entryId && existing.has(row.entryId)) || existing.has(signature)) continue;
          existing.add(signature);
          if (row.entryId) existing.add(row.entryId);
          const topic = db.topics.find(item => item.id === id);
          local.push({entryId:typeof row.entryId === 'string' ? row.entryId : crypto.randomUUID(),id,title:topic.title,note:row.note.slice(0,8000),reason:getText(row,'reason'),date:getText(row,'date')});
        }
        localStorage.setItem(NOTES_KEY,JSON.stringify(local));
        window.dispatchEvent(new Event('knowledge-dirty'));
      } catch { toast('ノートを復元できませんでした。元のバックアップをご確認ください。',true);return; }
    }
    state.search='';state.status='ALL';state.subject='ALL';navigate('library');toast(`取り込み完了：新規${added}件、更新${updated}件${errors.length?'（不正'+errors.length+'件を除外）':''}`);
  }
  const topicIdentity = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, '').trim();
  function findResearchMatch(topic, topics) {
    return topics.find(existing => existing.subject === topic.subject && (existing.id === topic.id
      || topicIdentity(existing.title) === topicIdentity(topic.title)
      || (topic.english.trim() && topicIdentity(existing.english) === topicIdentity(topic.english))));
  }

  function previewResearch(text) {
    if (text.length > 12 * 1024 * 1024) throw Error('12MB以下のJSONを入力してください。');
    const {arr} = parseImportText(text);
    if (arr.length > 100) throw Error('プレビューは一度に100論点までです。JSONを分けて取り込んでください。');
    const entries = [];
    const errors = [];
    for (const [index, raw] of arr.entries()) {
      try {
        const topic = normalizeTopic(raw);
        if (!topic.summary.trim() && !topic.why.trim() && !topic.steps.length && !topic.questions.length && !topic.practice.length) {
          throw Error('要点・理由・手順・問題のいずれかが必要です。');
        }
        if (findResearchMatch(topic, entries.map(entry => entry.topic))) throw Error('同じ科目・論点名の重複候補です。');
        entries.push({raw, topic, match:findResearchMatch(topic, db.topics)});
      } catch (error) { errors.push(`${index + 1}件目 ${error.message}`); }
    }
    return {entries, errors};
  }

  function unique(left, right, key = value => value) {
    const seen = new Set(left.map(key));
    return [...left, ...right.filter(value => {
      const id = key(value);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })];
  }

  function supplement(existing, incoming, replaceText) {
    const textFields = ['summary','why','formula','example'];
    const updates = Object.fromEntries(textFields.map(key => [key,
      incoming[key] && (replaceText || !existing[key]) ? incoming[key] : existing[key]]));
    const old = existing.research;
    const next = incoming.research;
    const research = old && next ? {
      ...next,
      asOf: next.asOf || old.asOf,
      material: unique(old.material.split('\n').filter(Boolean), next.material.split('\n').filter(Boolean)).join('\n'),
      supplemental: unique(old.supplemental.split('\n').filter(Boolean), next.supplemental.split('\n').filter(Boolean)).join('\n'),
      unresolved: next.unresolved || old.unresolved,
      references: unique(old.references, next.references, ref => ref.url + '\n' + ref.scope)
    } : next || old;
    return normalizeTopic({
      ...existing, ...updates, research,
      source: existing.source === 'ユーザー追加' ? incoming.source : existing.source,
      area: existing.area === '未分類' ? incoming.area : existing.area,
      english: existing.english || incoming.english,
      tags: unique(existing.tags, incoming.tags),
      terms: unique(existing.terms, incoming.terms),
      steps: unique(existing.steps, incoming.steps),
      pitfalls: unique(existing.pitfalls, incoming.pitfalls),
      comparisons: unique(existing.comparisons, incoming.comparisons, comparison => comparison.label + '\n' + comparison.detail),
      questions: unique(existing.questions, incoming.questions, question => topicIdentity(question.prompt)),
      practice: unique(existing.practice, incoming.practice, exercise => topicIdentity(exercise.prompt))
    });
  }

  function commitResearch(entries) {
    const before = db;
    const topics = db.topics.slice();
    let updated = 0;
    let added = 0;
    let lastId;
    for (const {topic, replaceText} of entries) {
      const match = findResearchMatch(topic, topics);
      if (match) {
        const index = topics.indexOf(match);
        topics[index] = supplement(match, topic, replaceText);
        lastId = match.id;
        updated++;
      } else {
        const newTopic = {...topic, id:topics.some(item => item.id === topic.id) ? randomId() : topic.id};
        topics.push(newTopic);
        lastId = newTopic.id;
        added++;
      }
    }
    db = {...db, topics};
    if (!saveDb()) {
      db = before;
      throw Error('保存できなかったため取り込みを保留しました。');
    }
    if (entries.length === 1) showDetail(lastId);
    else {
      state.subject = state.status = 'ALL';
      state.search = '';
      navigate('library');
    }
    toast(`登録しました。新規${added}件、補足${updated}件。`);
  }

  let intake = window.KnowledgeResearchCatalog && window.KnowledgeIntake?.mount({esc, preview:previewResearch, commit:commitResearch});
  async function openIntake(topic) {
    try {
      if (!intake) {
        async function load(path) {
          const script = document.createElement('script');
          script.src = path;
          await new Promise((resolve, reject) => {
            script.onload = resolve;
            script.onerror = () => { script.remove(); reject(Error('取り込み画面を読み込めません。通信を確認してください。')); };
            document.head.append(script);
          });
        }
        if (!window.KnowledgeResearchCatalog) await load('./research-catalog.js?v=5');
        if (!window.KnowledgeIntake) await load('./intake.js?v=5');
        intake = window.KnowledgeIntake.mount({esc, preview:previewResearch, commit:commitResearch});
      }
      intake.open(topic?.subject || state.subject, topic);
      navigate('intake');
    } catch (error) { toast(error.message, true); }
  }
  function intakePage() {
    return '<div class="toolbar mb-3"><button class="btn" data-action="add">手入力で追加</button><button class="btn" data-action="nav" data-view="data">クラウド・バックアップ</button></div><div id="knowledge-intake-slot"></div>';
  }
  function exportLegacy() {
    try {
      const saved = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) || 'null');
      if (!Array.isArray(saved?.topics)) return toast('この端末に旧版データはありません。同期していた場合はクラウド同期欄を確認してください。',true);
      const notes = JSON.parse(localStorage.getItem(LEGACY_NOTES_KEY) || '[]');
      downloadJson({...saved, schema:'uscpa-knowledge-lab-backup', notes},'uscpa-lab-before-2027-device.json');
    } catch { toast('旧版の端末データを読み出せませんでした。',true); }
  }
  function deleteTopic(id){const t=db.topics.find(x=>x.id===id);if(!t)return;if(!window.confirm(`「${t.title}」を削除しますか？ 学習記録も削除されます。`))return;if(snapshot()?.items?.some?.(x=>x.id===id))forgetQuiz();db.topics=db.topics.filter(x=>x.id!==id);delete db.progress[id];saveDb();state.modal=null;navigate('library');toast('論点を削除しました');}
  function restoreSamples(){let count=0;for(const raw of course){if(!db.topics.some(t=>t.id===raw.id || (t.subject===raw.subject&&t.title===raw.title))){db.topics.push(normalizeTopic(raw));count++;}}saveDb();render();toast(count?`標準教材を${count}件追加しました`:'標準教材論点はすべて登録済みです');}
  function resetAll(){if(!window.confirm('全論点・学習記録を初期化します。バックアップを保存済みですか？'))return;if(!window.confirm('最終確認：すべて削除し、初期標準教材だけに戻します。'))return;forgetQuiz();db=initialDb();saveDb();state.subject='ALL';state.status='ALL';state.search='';navigate('home');toast('初期状態に戻しました');}
const paletteKey='life-os-display-theme'
try{document.documentElement.dataset.palette=localStorage.getItem(paletteKey)||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}catch{}
function render(){
 const views={home,library,detail,review,insights,data:dataPage,intake:intakePage}
 const heading={library:'論点一覧',review:state.quiz?'':'定着テスト',insights:'学習分析',data:'教材とデータ管理',intake:'教材・論点を追加'}[state.view]
 root.innerHTML=mast()+`<main class="content">${storeFailure?'<div class="storage-alert">保存できません。元のデータを保護しています。管理からバックアップを保存してください。</div>':''}${heading?'<h1>'+heading+'</h1>':''}${state.view==='data'?guide():''}${!state.quiz&&["home","review"].includes(state.view)?resumeCard():""}${views[state.view]()}${state.view==='review'&&!state.quiz?toolsPanel():''}</main>${modalForm()}`
 if(['home','review','detail'].includes(state.view)){
  const main=root.querySelector('main.content'),switcher=document.createElement('study-switch');
  switcher.setAttribute('current','quiz');
  const spot=state.view==='home'&&main.querySelector('.spot');
  if(spot)spot.after(switcher);else main.append(switcher);
 }
 document.getElementById('knowledge-intake-slot')?.append(intake?.region || document.createTextNode(''));
 window.dispatchEvent(new Event('knowledge-render'));
}
function guide(){return `<details class="card pad-card"><summary>使い方と教材について　／　2027年対策</summary><p><b>2027年1月2日 · v5.4.1</b>　定着テストはこのブラウザに1件だけ途中保存します。「中断する」や「教材を切り替える」で離れた後は、ホームか定着テストの「続きを解く」から戻れます。出題順・選択肢・回答の下書き・採点済みの位置を保持します。結果表示、新しいテスト、対象教材の変更、全置換、初期化、中断解除で続きが使えなくなります。中断解除で採点記録は消えません。中断位置はクラウド同期・バックアップの対象外です。誤答メモは次へ進む前にノートへ保存してください。オンラインで再読み込みしてください。</p><p><b>2026年12月30日 · v5.3</b>　関連リンクの「GRAMMAR LAB」から設問の英文読解を練習できます。読解は独立した教材・記録で、論点の復習や同期は変わりません。以前の表示が残る場合はオンラインで再読み込みしてください。</p>
<p>論点を読み、比較で例外を確認し、解説を閉じて理由を説明します。自己採点後、選択問題を解きます。登録した論点も要点があれば説明テストの対象です。「実践演習」は条件を読み、解答欄を埋めてから模範解答と照合します。</p>
<p>自動判定は初回・翌日以降・その3日後以降の正解で定着。誤答すると翌日に戻ります。定着後も7・14・30日と間隔を広げます。復習日を過ぎても定着表示は次の採点まで維持されます。</p>
<p>2027年のAICPA Blueprintsを参照し、FAR・REG・TCP・AUDの主要分野から、処理の判断や計算を練習できる論点を収録しています。出題範囲全体は公式Blueprintsで確認できます。税務では設問の対象年と適用規定を確認してください。</p>
<a href="https://www.aicpa-cima.com/resources/article/learn-what-is-tested-on-the-cpa-exam">AICPA 出題範囲</a> · <a href="https://asc.fasb.org/">FASB</a> · <a href="https://www.irs.gov/publications">IRS</a> · <a href="https://pcaobus.org/oversight/standards/auditing-standards">PCAOB</a>
<p>再発防止ノートは別保存です。ノート画面から個別に書き出してください。</p></details>${toolsPanel()}`}
root.addEventListener('click',e=>{
 if(e.target.closest('[data-palette].plain')){
 const d=document.documentElement.dataset; d.palette=d.palette==='dark'?'light':'dark'
 try{localStorage.setItem(paletteKey,d.palette)}catch{}
 }
})
  root.addEventListener('click',e=>{if(e.target.closest('a[href^="./mistake-notes.html"]'))try{sessionStorage.setItem(PREVIEW_KEY,JSON.stringify(db.topics))}catch{}});
  root.addEventListener('click', e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;const id=b.dataset.id;switch(a){
    case 'nav':navigate(b.dataset.view);break;
    case 'intake':openIntake();break;
    case 'intake-topic':{const topic=get(id);if(topic)openIntake(topic);break;}
    case 'subject':state.subject=b.dataset.subject;state.status='ALL';state.search='';navigate('library');break;
    case 'filter-subject':state.subject=b.dataset.subject;render();break;
    case 'filter-status':state.status=b.dataset.status;render();break;
    case 'detail':showDetail(id);break;
    case 'detail-tab':state.detailTab=b.dataset.tab;state.detailQuizAnswer=null;render();document.querySelector('.detail-tabs')?.scrollIntoView({block:'start'});break;
    case 'favorite':{const p=prog(id);p.favorite=!p.favorite;db.progress[id]=p;saveDb();render();toast(p.favorite?'お気に入りに登録しました':'お気に入りを解除しました');break;}
    case 'set-status':setManualStatus(id,b.dataset.status);break;
    case 'add':state.modal={kind:'add'};render();break;
    case 'edit':state.modal={kind:'edit',id};render();break;
    case 'close-modal':state.modal=null;render();break;
    case 'delete-topic':deleteTopic(id);break;
 case 'test':{const t=get(id);if(deck(t).length)start(deck(t));else{state.modal={kind:'edit',id};render();toast('テスト用の要点か問題を入力してください')}break}
 case 'resume-test':resumeTest();break
 case 'discard-test':if(confirm('テストの中断位置と下書きを削除しますか？ 採点済みの学習記録は残ります。')){forgetQuiz();render()}break
 case 'reveal':if(!canContinue())break;state.quiz.response=document.querySelector('#response').value;state.quiz.reveal=true;checkpoint();render();break
 case 'grade':case 'quiz-answer':answer(Number(b.dataset.index));break
 case 'start-quiz':buildQuiz();break
 case 'quiz-next':if(!canContinue()||state.quiz.answer===null)break;Object.assign(state.quiz,{i:state.quiz.i+1,answer:null,response:'',reveal:false,why:'',noted:false});checkpoint();render();window.scrollTo(0,0);break
 case 'memo':if(canContinue()&&!state.quiz.noted)memo(b);break
 case 'retry':start(state.quiz.wrong);break
 case 'quit-quiz':navigate('review');break
    case 'export-backup':downloadJson({schema:'uscpa-knowledge-lab-backup',version:1,exportedAt:new Date().toISOString(),topics:db.topics,progress:db.progress,settings:db.settings},`uscpa-lab-backup-${dateFilename()}.json`);break;
    case 'export-legacy':exportLegacy();break;
    case 'export-topics':downloadJson({schema:'uscpa-knowledge-lab-topics',version:1,topics:db.topics},`uscpa-lab-topics-${dateFilename()}.json`);break;
    case 'choose-file':document.getElementById('import-file')?.click();break;
    case 'import-paste':{const v=document.getElementById('json-paste')?.value;if(!v?.trim())toast('JSONを貼り付けてください。',true);else doImport(v);break;}
    case 'restore-samples':restoreSamples();break;
    case 'reset-all':resetAll();break;
  }});
  root.addEventListener('input',e=>{if(e.target?.id==='topic-search'){state.search=e.target.value;renderLibraryResults();}});
  root.addEventListener('change',async e=>{if(e.target?.id==='import-file'){const file=e.target.files?.[0];if(!file)return;if(file.size>12*1024*1024){toast('12MB以下のJSONファイルを選んでください。',true);return;}try{doImport(await file.text());}catch(err){toast('ファイルを読み込めませんでした。',true);}e.target.value='';}if(e.target?.id==='quiz-subject')state.quizSubject=e.target.value;if(e.target?.id==='quiz-mode')state.quizMode=e.target.value;});
  root.addEventListener('submit',e=>{if(e.target?.id==='topic-form'){e.preventDefault();saveForm(e.target);}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state.modal){state.modal=null;render();}});
const defaultTopics = new Map(course.map(raw => {
  const topic = normalizeTopic(raw);
  return [topic.id, JSON.stringify(topic)];
}));
window.KnowledgeStudio = {
  hasReadError:() => readFailed,
  isDefaultTopic:topic => defaultTopics.get(topic.id) === JSON.stringify(normalizeTopic(topic))
};
function refreshSyncedData() {
  if (readFailed) return;
  db = loadDb();
  if (!state.quiz && !state.modal && state.view !== 'intake' && state.view !== 'data') render();
}
window.addEventListener('knowledge-remote', event => {if (event.detail.dbChanged) refreshSyncedData();});
window.addEventListener('storage', event => {if (event.key === STORAGE_KEY && event.newValue) refreshSyncedData();});
if (!readFailed && (upgradeNeeded || supplementNeeded || !localStorage.getItem(STORAGE_KEY))) saveDb(false);
if(location.hash==='#continue'){
 history.replaceState(null,'',location.pathname+location.search);
 if(pending())resumeTest();else render();
}else render();
})();
