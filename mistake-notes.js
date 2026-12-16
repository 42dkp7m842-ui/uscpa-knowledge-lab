(() => {
 const selected=decodeURIComponent(location.hash.slice(1));if(selected&&topics.some(t=>t.id===selected)){$("topic").value=selected;show()}
 const words=read('uscpa-wordlab-v1')?.words||[];
 const norm=v=>String(v||'').normalize('NFKC').trim().toLowerCase();
 let exercises=[];
 function practice(){const q=exercises[$('exercise').value];put('prompt',q?.prompt||'この論点の仕訳・計算・TBSは未登録です。教材JSONで追加できます。');$('attempt').value='';const fields=q?.fields||[];$('attempt').parentElement.hidden=!!fields.length;$('practice-fields').replaceChildren();
 for(const f of fields){const label=document.createElement('label'),input=document.createElement('input');label.textContent=f.label;input.maxLength=800;label.append(input);$('practice-fields').append(label)}put('solution','');$('reveal').disabled=!q}
 function draw(){
 const topic=topics.find(x=>x.id===$('topic').value);if(!topic)return;
 const tags=new Set((topic.tags||[]).map(norm)), others=topics.filter(x=>x.id!==topic.id);
 put('map',[topic.subject,topic.area,topic.title].filter(Boolean).join(' › '));
 $('connections').replaceChildren();
 for(const t of others){const shared=(t.tags||[]).filter(v=>tags.has(norm(v)));const linked=(topic.relatedIds||[]).includes(t.id)||(t.relatedIds||[]).includes(topic.id);if(!linked&&!shared.length&&!(t.area===topic.area&&t.subject===topic.subject))continue;
 const button=document.createElement('button');button.textContent=t.title+'（'+(linked?'教材の関連付け':shared.join('・')||topic.area)+'）';button.onclick=()=>{$('topic').value=t.id;$('topic').dispatchEvent(new Event('change'))};$('connections').append(button)}
 if(!$('connections').children.length)$('connections').textContent='同じ分野・タグを持つ登録論点はありません。';
 const context=norm([topic.english,...tags,...topic.terms||[]].join(' '));$('terms').replaceChildren();
 for(const w of words.filter(w=>norm(w.term)&&context.includes(norm(w.term))).slice(0,25)){
 const a=document.createElement('a');a.href='../uscpa-wordlab/#term='+encodeURIComponent(w.term);a.textContent=w.term+'　';$('terms').append(a)}
 if(!$('terms').children.length)$('terms').textContent='対応する登録単語は未取得です。';
 const weak=topics.map(t=>({t,n:entries.filter(e=>e.id===t.id).length,p:data?.progress?.[t.id]})).filter(x=>x.n||x.p?.mastery==='review').sort((a,b)=>b.n-a.n);
 put('weak',weak.map(x=>x.t.title+' ／ ミス記録 '+x.n+'件').join('\n')||'対象なし');
 exercises=topic.practice||[];$('exercise').replaceChildren(...exercises.map((q,i)=>new Option(q.kind+' '+(i+1),i)));practice();
 }
 $('exercise').onchange=practice;$('reveal').onclick=()=>{const q=exercises[$('exercise').value];if(!q)return;
 const fields=q.fields||[],inputs=$('practice-fields').querySelectorAll('input');
 const checks=fields.map((f,i)=>f.label+'　'+(norm(inputs[i].value)===norm(f.answer)?'登録解答と一致':'要確認　'+f.answer));
 if(!fields.length&&$('attempt').value.trim())checks.push(norm($('attempt').value)===norm(q.answer)?'登録解答と一致':'表現・計算過程を照合してください');
 put('solution',[...checks,'登録解答',q.answer].join('\n'))};
 $('topic').addEventListener('change',draw);$('save').addEventListener('click',draw);draw();
})();

{
 const b=document.createElement('button');b.textContent='LIFE OS用の集計JSONを保存';document.body.append(b);
 b.onclick=()=>{const summary={format:'life-os-summary-v1',app:'Knowledge Lab',date:today,lines:['登録論点 '+topics.length+'件','再発防止記録 '+entries.length+'件']};
 const u=URL.createObjectURL(new Blob([JSON.stringify(summary)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='life-os-summary-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)};
}
