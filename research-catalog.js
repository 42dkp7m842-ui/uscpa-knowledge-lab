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

  const rows = window.USCPA_EXAM_COURSE || [];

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
    const items = [...find(subject,text).flatMap(row => row.research.references), ...directories[subject], blueprint];
    return [...new Map(items.map(item => [item.url,item])).values()].slice(0,10);
  }

  const catalog = {find, references, note:row=>row, list:subject=>rows.filter(row=>row.subject===subject)};
  if (typeof window !== 'undefined') window.KnowledgeResearchCatalog = catalog;
})();
