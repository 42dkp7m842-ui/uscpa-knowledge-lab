'use strict';
(() => {
  const fasb = (title, file, scope) => ({title, url:'https://storage.fasb.org/' + file, scope});
  const pcaob = (number, title, scope) => ({title:'PCAOB AS ' + number + ' · ' + title, url:'https://pcaobus.org/oversight/standards/auditing-standards/details/AS' + number, scope});
  const irs = (title, path, scope) => ({title:'IRS · ' + title, url:'https://www.irs.gov/' + path, scope});
  const blueprint = {
    title:'AICPA · CPA Exam Blueprints',
    url:'https://www.aicpa-cima.com/resources/article/learn-what-is-tested-on-the-cpa-exam',
    scope:'受験年の出題範囲。会計・監査・税法の処理根拠は各基準・法令で確認。'
  };
  const aicpaAudit = {
    title:'AICPA · Statements on Auditing Standards',
    url:'https://www.aicpa-cima.com/resources/download/aicpa-statements-on-auditing-standards-currently-effective',
    scope:'非公開企業の米国監査基準と適用時期の参照先。'
  };

  const rows = [
    {
      subject:'FAR', area:'収益認識', title:'契約資産と売掛金の区別', english:'Contract Asset vs. Receivable',
      tags:['ASC 606','収益認識','契約資産','売掛金','unconditional right','revenue recognition'],
      references:[fasb('FASB · ASU 2014-09 Revenue from Contracts with Customers','ASU%202014-09_Section%20A.pdf','ASC 606-10-45-1〜45-4を参照。適用時点のCodificationで改訂を確認。')],
      summary:'支払期日が来るまで時間が経過するだけで対価を請求できるなら売掛金です。権利の確定に追加の条件が残っている場合、履行済み部分に対応する権利は契約資産です。',
      why:'売上認識の判断は財やサービスを移転したかで行います。表示区分の判断は、その対価を無条件に請求できるかで行います。',
      steps:['顧客へ財やサービスを移転したか確認する。','契約を読み、既に認識した対価に条件が残るか確かめる。','無条件になった時点で対応する契約資産を売掛金へ振り替える。'],
      example:'二つの別個の履行義務があり、Aを渡した時点でAの売上を認識する契約です。ただし請求権はBの納品まで確定しません。A納品時は契約資産を計上し、B納品で無条件の権利となった分を売掛金に振り替えます。',
      pitfalls:['請求書の未発行だけで契約資産と判断しない。契約上の条件を確認する。'],
      question:['今月サービス提供済みで、請求権に残る条件は来月の支払期日の到来だけです。表示は？','売掛金','契約資産','契約負債','繰延費用','残る要件が時間経過のみなので対価への権利は無条件です。']
    },
    {
      subject:'FAR', area:'棚卸資産', title:'棚卸資産の低価評価における原価法の区別', english:'Inventory Measurement: FIFO vs. LIFO/Retail',
      tags:['ASC 330','棚卸資産の低価評価','FIFO','LIFO','NRV','market','retail inventory'],
      references:[fasb('FASB · ASU 2015-11 Inventory','ASU%202015-11.pdf','ASC 330-10の低価評価。LIFO・小売棚卸法は別の取扱い。')],
      summary:'FIFOなどLIFO・小売棚卸法以外では、取得原価と正味実現可能価額（NRV）の低い方を採用します。LIFOまたは小売棚卸法では、原価とmarketの低い方で測定します。',
      why:'marketを用いる区分では再調達原価を基礎に、NRVを上限とし、NRVから通常利潤を引いた額を下限とします。',
      steps:['棚卸資産の原価法を特定する。','NRVまたは上下限調整後のmarketを算出する。','原価と比較して低い方を測定額とする。'],
      example:'FIFOで棚卸原価90、見積売価115、完成費12、販売に要する費用15の場合、NRVは88なので評価額は88です。',
      pitfalls:['設問にLIFOとあればFIFOのNRVルールを適用しない。'],
      question:['FIFO、原価100、売価112、完成費8、処分に必要な費用10とします。評価額は？','94','100','104','112','NRVは112−8−10＝94で取得原価100より低くなります。']
    },
    {
      subject:'FAR', area:'リース', title:'借手のリース区分と初日の計上', english:'Lessee Lease Classification and Initial Recognition',
      tags:['ASC 842','リース','ROU','lease liability','operating lease','finance lease','短期リース'],
      references:[fasb('FASB · ASU 2016-02 Leases','ASU%202016-02_Section%20A.pdf','ASC 842-10の区分とASC 842-20の借手会計。適用時点のCodificationも確認。')],
      summary:'借手はファイナンス・リースとオペレーティング・リースのいずれでも、通常は開始日に使用権資産とリース負債を認識します。適格な短期リースには会計方針の選択があります。',
      why:'契約による使用権と支払義務があるためです。区分は所有権移転等の判定を通じて行い、その後の費用配分や表示にも関係します。',
      steps:['借手か貸手かを特定する。','分類基準と短期リースの選択適用を確認する。','未払いリース料の現在価値をリース負債とし、使用権資産の初期測定に必要な調整を確認する。'],
      example:'短期リースの選択がない3年のオペレーティング・リースでも、開始日に使用権資産・リース負債を検討します。',
      pitfalls:['ファイナンス区分だけが貸借対照表に載ると考えない。'],
      question:['短期リースの例外を適用しない借手のオペレーティング・リース。開始日に通常認識するものは？','使用権資産とリース負債','使用権資産のみ','リース負債のみ','どちらもない','区分にかかわらず、開始日に通常は使用権と支払義務を認識します。']
    },
    {
      subject:'AUD', area:'監査計画', title:'監査リスクと発見リスクの関係', english:'Audit Risk and Detection Risk',
      tags:['AS 1101','監査リスク','発見リスク','risk of material misstatement','detection risk','監査計画'],
      references:[pcaob('1101','Audit Risk','公開企業監査の監査リスク、重要な虚偽表示リスク、発見リスク。'),aicpaAudit],
      summary:'同じ許容監査リスクを目指すなら、重要な虚偽表示リスクの評価が高いほど、許容できる発見リスクは低くなります。',
      why:'監査人は企業側にある重要な虚偽表示リスクを評価し、監査手続の種類・時期・範囲を調整して、重要な虚偽表示を見逃すリスクを抑えます。',
      steps:['主張レベルの重要な虚偽表示リスクを評価する。','必要な発見リスクの水準を判断する。','監査手続の種類・時期・範囲に反映する。'],
      example:'売上の期末前倒し計上リスクを高いと評価した場合、期末付近の証憑を使ったカットオフ手続を強化します。',
      pitfalls:['リスクが高ければ監査人が企業の固有リスクそのものを下げる、と考えない。'],
      question:['許容監査リスクは一定。棚卸資産の重要な虚偽表示リスクを従来より高く評価しました。許容発見リスクは？','低くする','高くする','一定','必ずゼロ','企業のリスク評価を高くした場合、同じ監査リスクを維持するには、手続で見逃すリスクを下げます。']
    },
    {
      subject:'AUD', area:'監査証拠', title:'監査証拠の十分性と適切性', english:'Sufficiency and Appropriateness of Audit Evidence',
      tags:['AS 1105','監査証拠','十分性','適切性','sufficiency','appropriateness','audit evidence','reliability'],
      references:[pcaob('1105','Audit Evidence','公開企業監査における証拠の量、関連性と信頼性。適用年度を確認。'),aicpaAudit],
      summary:'十分性は証拠の量に関わります。適切性は証拠の質を意味し、対象の主張との関連性および信頼性から判断します。',
      why:'件数が多くても対象の主張と結びつかない資料からは、有用な証拠を得られません。資料の入手経路や作成・維持の統制も信頼性に影響します。',
      steps:['検証対象の主張と手続目的を特定する。','資料がその主張に関連するかを確認する。','情報の信頼性と必要な証拠量を評価する。'],
      example:'借入金残高について会社作成一覧表を多数集めた場合も、独立した貸手の確認など、主張に即した証拠の質を検討します。',
      pitfalls:['証拠の量を増やすだけで、関連性や信頼性の欠如を補えると考えない。'],
      question:['証拠の適切性を構成する要素は？','関連性と信頼性','サンプル件数と母集団サイズ','重要性と広範性','固有リスクと統制リスク','適切性は証拠の質、十分性は量に関する概念です。']
    },
    {
      subject:'REG', area:'資産取引', title:'資産売却の実現損益と認識損益', english:'Amount Realized, Adjusted Basis and Recognized Gain',
      tags:['Publication 544','資産売却','実現損益','認識損益','amount realized','adjusted basis','gain'],
      references:[irs('Publication 544 · Sales and Other Dispositions of Assets','publications/p544','該当受験年度の版と取引別の認識規則を確認。')],
      summary:'資産の処分では、原則としてamount realizedからadjusted basisを引いて実現損益を求めます。その後、課税繰延べや損失制限などの該当規定を検討して認識額を決めます。',
      why:'実現は取引により経済的な損益が生じたかを示し、認識は当該年度の課税計算にその損益を反映するかを示します。',
      steps:['受取対価等からamount realizedを求める。','取得原価、取得後の調整からadjusted basisを求める。','差額の実現額を出し、適用規定と所得区分を確認する。'],
      example:'Amount realizedが15,000ドル、adjusted basisが9,000ドルなら、実現益は6,000ドルです。',
      pitfalls:['減価償却などの調整を考慮せず、当初の購入価格をそのまま差し引かない。'],
      question:['Amount realized 12,000ドル、adjusted basis 14,000ドルです。実現損益は？','2,000ドルの損失','2,000ドルの利益','12,000ドルの利益','0ドル','12,000−14,000＝−2,000です。認識できるかは別途確認します。']
    },
    {
      subject:'TCP', area:'S Corporation', title:'S Corporationの株式basisと貸付basis', english:'S Corporation Stock Basis and Debt Basis',
      tags:['S corporation','S corp','S法人','株式ベーシス','stock basis','debt basis','株主貸付','guarantee'],
      references:[irs('S Corporation Stock and Debt Basis','businesses/small-businesses-self-employed/s-corporation-stock-and-debt-basis','株主の損失控除、分配、貸付のbasis。Form 7203も確認。')],
      summary:'損失を控除できるかは、まず株式basisと適格な株主直接貸付のbasisを確認し、次に他の制限を検討します。借入の保証をするだけで、通常は貸付basisを生じません。',
      why:'株式への投資と会社への直接の貸付は別の経済的利益です。分配の判定には主として株式basisを用いる一方、損失では適格な貸付basisも関係します。',
      steps:['年初の株式basisと貸付basisを別に把握する。','所得、分配、控除等の調整を適切な順序で反映する。','basis制限後、at-riskやpassive activity等の制限も検討する。'],
      example:'株主が銀行借入を保証したものの、保証債務を履行していない場合、その保証額をそのまま貸付basisに加えません。',
      pitfalls:['分配の課税判定で、株式basisに貸付basisを単純に加算しない。'],
      question:['株主がS Corporationの銀行借入を保証しただけで、支払はしていません。通常の貸付basisの扱いは？','保証だけでは増えない','保証額だけ増える','株式basisが保証額だけ増える','借入残高の半額を加える','単なる保証は通常、株主の直接貸付と同じbasisを生みません。']
    },
    {
      subject:'TCP', area:'損失制限', title:'パッシブ活動損失の控除制限', english:'Passive Activity Loss Limitations',
      tags:['passive activity','passive loss','material participation','パッシブ活動','受動的活動','at risk','損失制限'],
      references:[irs('Publication 925 · Passive Activity and At-Risk Rules','publications/p925','material participation、passive activity、損失制限の適用順序。金額・年度は該当版を確認。')],
      summary:'一般にパッシブ活動からの損失はパッシブ所得の範囲で控除し、使えない分は繰り越します。賃貸活動の例外や、活動持分全体の適格な処分を別途検討します。',
      why:'活動の分類と損失の制限を順に判定することで、給与などの非パッシブ所得と相殺できるかを判断できます。',
      steps:['活動の種類とmaterial participationを確認する。','適用されるbasis制限・at-risk制限を先に確認する。','パッシブ所得、例外、繰越・処分の扱いを確認する。'],
      example:'パッシブ所得がない年に、例外に該当しないパッシブ損失が生じた場合、そのまま給与と相殺せず、翌年への繰越を検討します。',
      pitfalls:['物件を所有しているだけでmaterial participationや不動産関連の例外を満たすと考えない。'],
      question:['例外がない場合、繰り越されるパッシブ損失を考える際にまず相殺対象として検討する所得は？','パッシブ所得','給与','預金利息','すべての所得','一般にパッシブ損失はパッシブ所得と相殺し、使えない分を繰り越します。']
    }
  ];

  const directories = {
    FAR:[
      {title:'FASB · Accounting Standards Codification',url:'https://asc.fasb.org/',scope:'営利企業等の正式な米国会計基準。'},
      fasb('FASB · ASU 2016-13 Credit Losses','ASU%202016-13.pdf','ASC 326、予想信用損失。'),
      {title:'GASB · Governmental Accounting Standards Board',url:'https://www.gasb.org/',scope:'州・地方政府の会計基準。'}
    ],
    AUD:[aicpaAudit,
      {title:'PCAOB · Auditing Standards',url:'https://pcaobus.org/oversight/standards/auditing-standards',scope:'公開企業等の基準の索引。'},
      pcaob('3105','Departures from Unqualified Opinions','限定付意見、不適正意見、意見差控え等。')
    ],
    REG:[irs('Publication 17 · Your Federal Income Tax','publications/p17','米国連邦個人所得税。対象年を選択。'),
      irs('Publication 544 · Sales and Other Dispositions of Assets','publications/p544','資産の譲渡。'),
      irs('Publication 550 · Investment Income and Expenses','publications/p550','投資損益・投資所得。')
    ],
    TCP:[irs('Publication 541 · Partnerships','publications/p541','パートナーシップの課税。'),
      irs('Publication 542 · Corporations','forms-pubs/about-publication-542','C Corporationの課税。'),
      irs('Business Interest Expense','newsroom/questions-and-answers-about-the-limitation-on-the-deduction-for-business-interest-expense','IRC §163(j)の制限。')
    ]
  };

  function normalize(text) {
    return String(text).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  }

  function find(subject, text) {
    const query = normalize(text);
    if (!query) return [];
    return rows.filter(row => row.subject === subject).map(row => {
      const exact = [row.title,row.english].some(value => query.includes(normalize(value)));
      const score = row.tags.reduce((total, tag) => {
        const term = normalize(tag);
        return total + (query.includes(term) ? Math.min(term.length, 20) : 0);
      }, exact ? 50 : 0);
      return {row, score};
    }).filter(result => result.score > 0).sort((a,b) => b.score - a.score).slice(0,5).map(result => result.row);
  }

  function references(subject, text) {
    const items = [...find(subject,text).flatMap(row => row.references), ...directories[subject], blueprint];
    return [...new Map(items.map(item => [item.url,item])).values()].slice(0,10);
  }

  function note(row) {
    const [prompt, exact, ...rest] = row.question;
    const explanation = rest.pop();
    const options = [rest[0],exact,rest[1],rest[2]];
    return {
      subject:row.subject,area:row.area,title:row.title,english:row.english,tags:row.tags,
      summary:row.summary,why:row.why,steps:row.steps,pitfalls:row.pitfalls,example:row.example,
      source:'公式資料に基づく独自学習ノート',
      research:{supplemental:row.summary,asOf:'2026-12-17',references:row.references},
      questions:[{prompt,options,correctIndex:1,explanation}]
    };
  }

  const catalog = {find, references, note, list:subject=>rows.filter(row=>row.subject===subject)};
  if (typeof window !== 'undefined') window.KnowledgeResearchCatalog = catalog;
  if (typeof module !== 'undefined') module.exports = catalog;
})();
