// Shared by Word Lab, Grammar Lab, Fluency Lab and Knowledge Lab on the same origin.
// Read progress only when the user opens the switcher. No copies of the learning data.
(function(){
 'use strict';
 const word='/uscpa-wordlab/';
 const routes={
   word:['単語帳','単語を覚える',word,'M4 5h12a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2V5ZM4 18a2 2 0 0 1 2-2h12M8 9h6'],
   grammar:['英文法','語順と読解を練習',word+'grammar/','M3 6h18M3 12h9M3 18h6M15 16l2 2 4-5'],
   speak:['英会話','声に出して練習',word+'fluency/','M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H10l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8 9h8M8 13h5'],
   quiz:['USCPA 論点演習','解説と定着テスト','/uscpa-knowledge-lab/','M6 3h12v18H6zM9 8h6M9 12h6M9 16h3']
 };
 const valid=(a,i)=>Array.isArray(a)&&Number.isInteger(i)&&i>=0&&i<a.length;
 function voice(s){
   const t=s?.conversation?.session,r=s?.spokenCourse?.run,g=s?.spokenCourse?.guided,c=s?.session;
   if(valid(t?.ids,t?.i)&&t.step<5)return ['talk','会話 '+(t.i+1)+' / '+t.ids.length+' 場面'];
   if(valid(g?.ids,g?.i))return ['guided','今日の表現練習'];
   if(valid(r?.ids,r?.i))return ['course','表現 '+(r.i+1)+' / '+r.ids.length+' 件'];
   if(valid(c?.cards,c?.i))return ['study','トレーニング '+(c.i+1)+' / '+c.cards.length+' 問'];
   return [];
 }
 function describe(id,s){
   if(!s)return '';
   if(id==='quiz'&&valid(s.items,s.i)&&typeof s.revision==='string')
    return (s.i+1)+' / '+s.items.length+' 問目'+(s.answer!=null?'・採点済み':s.reveal?'・解答例':s.response?'・下書き':'');
   if(id==='word'&&valid(s.items,s.index)&&(s.done||s.flipped||s.index>0))
    return (['FAR','AUD','TCP','REG','GENERAL','TOEIC'].includes(s.subject)?s.subject+'　':'')+(s.index+1)+' / '+s.items.length+' 枚目';
   if(id==='speak')return voice(s)[1]||'';
   if(id==='grammar'){
    const latest=Object.values(s.sessions||{}).filter(x=>x&&Number.isFinite(x.at)).sort((a,b)=>b.at-a.at)[0];
    if(latest){
     const steps=latest.review?['発話','読解','語順']:['理解','語順','読解','発話'];
     if(valid(steps,latest.pos))return (latest.review?'復習':'レッスン')+'・'+steps[latest.pos];
    }
   }
   return '';
 }
 const keys={word:'uscpa-wordlab-study-session-v2',speak:'fluency-lab-v1',grammar:'grammar-lab-progress-v1',quiz:'uscpa-quiz-checkpoint-v1'};
 if(typeof module==='object'){module.exports={describe,voice,keys};return}
 window.studyVoice=voice;
 const svg=path=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
 const css=`
 :host{display:block;min-width:0;width:100%;grid-column:1/-1;margin:12px 0;box-sizing:border-box;--sw-ink:#213634;--sw-sub:#546866;--sw-paper:#fff;--sw-line:#d9e2df;--sw-em:#116151;--sw-soft:#e7f3ee}
 :host([night]){--sw-ink:#f0f6f5;--sw-sub:#becdcb;--sw-paper:#182724;--sw-line:#374942;--sw-em:#92e5cb;--sw-soft:#273f39}
 *{box-sizing:border-box}
 details{font:500 14px/1.5 system-ui,-apple-system,sans-serif;letter-spacing:normal;text-align:left;color:var(--sw-ink);border:1px solid var(--sw-line);border-radius:14px;background:var(--sw-paper);overflow:hidden}
 summary,a{display:flex;align-items:center;gap:11px;min-height:48px;padding:10px 15px;cursor:pointer;color:inherit;text-decoration:none}
 summary{list-style:none;font-weight:650}
 summary::-webkit-details-marker{display:none}
 svg{flex:none;color:var(--sw-em)}
 summary svg:last-child,a>svg{width:17px;margin-left:auto;transition:transform .16s}
 details[open] summary svg:last-child{transform:rotate(180deg)}
 a{border-top:1px solid var(--sw-line);min-height:69px}
 a span:nth-child(2){flex:1;min-width:0;overflow-wrap:anywhere}
 a strong{display:block;font-size:15px}
 a i{display:grid;place-items:center;background:var(--sw-soft);width:36px;height:36px;border-radius:11px;flex:none}
 small{display:block;font-size:13px;color:var(--sw-sub);margin-top:2px;font-variant-numeric:tabular-nums}
 b{font-size:13px;color:var(--sw-em);white-space:nowrap}
 footer{padding:10px 15px;color:var(--sw-sub);background:var(--sw-soft);font-size:12px}
 :is(a,summary):focus-visible{outline:3px solid var(--sw-em);outline-offset:-3px}
 @media(hover:hover){:is(a,summary):hover{background:var(--sw-soft)}}
 @media(max-width:370px){summary,a{padding:10px;gap:8px}a i{width:30px;height:32px}}
 @media(prefers-reduced-motion:reduce){summary svg:last-child{transition:none}}`;
 class StudySwitch extends HTMLElement{
  constructor(){
   super();
   const box=this.attachShadow({mode:'open'});
   box.innerHTML='<style>'+css+'</style><details><summary>'+svg('M3 4h7v6H3zM14 4h7v6h-7zM3 14h7v6H3zM14 14h7v6h-7z')+'教材を切り替える'+svg('M5 9l7 7 7-7')+'</summary><nav aria-label="関連する教材"></nav><footer>このブラウザで中断した学習には「再開」と表示します。</footer></details>';
   this.panel=box.querySelector('details');
   this.refresh=()=>{
    if(!this.panel.open)return;
    const items=Object.entries(routes).filter(([id])=>id!==this.getAttribute('current')).map(([id,[label,caption,url,path]])=>{
     let progress='';
     try{progress=describe(id,JSON.parse(localStorage.getItem(keys[id])))}catch{}
     const link=document.createElement('a');
     link.href=url+(progress&&id!=='word'?'#continue':'');
     link.innerHTML='<i>'+svg(path)+'</i><span><strong>'+label+'</strong><small></small></span><b>'+(progress?'再開':'開く')+'</b>'+svg('M9 5l7 7-7 7');
     const hint=id==='speak'?(document.getElementById('fluency-summary')?.textContent||''):'';
     link.querySelector('small').textContent=progress||(hint.includes('復習')?hint:caption);
     return link;
    });
    box.querySelector('nav').replaceChildren(...items);
   };
   this.panel.addEventListener('toggle',this.refresh);
   this.media=matchMedia('(prefers-color-scheme: dark)');
   this.theme=()=>{
    const d=document.documentElement.dataset,mode=d.cpaTheme||d.palette||d.theme;
    this.toggleAttribute('night',mode==='dark'||(mode!=='light'&&this.media.matches));
   };
   this.mo=new MutationObserver(this.theme);
  }
  connectedCallback(){
   this.theme();this.mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-palette','data-cpa-theme']});
   this.media.addEventListener?.('change',this.theme);
   window.addEventListener('pageshow',this.refresh);window.addEventListener('storage',this.refresh);
  }
  disconnectedCallback(){
   this.mo.disconnect();this.media.removeEventListener?.('change',this.theme);
   window.removeEventListener('pageshow',this.refresh);window.removeEventListener('storage',this.refresh);
  }
 }
 if(!customElements.get('study-switch'))customElements.define('study-switch',StudySwitch);
})();
