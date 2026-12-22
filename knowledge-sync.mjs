const firebaseConfig = {
 apiKey: 'AIzaSyAEsP_gIHzvL_IlalGgobI6PrMS-DHB__g',
 authDomain: 'learning-lab-sync.firebaseapp.com',
 projectId: 'learning-lab-sync',
 appId: '1:540438162675:web:46781e2b6226ddcde7db86'
};
const ownerUid='mSfrjoVothZeXox5dvUahlMR5Q42';

const dbKey = 'uscpa-knowledge-lab-db-2027';
const notesKey = 'uscpa-knowledge-mistakes-2027';
const baseKey = 'uscpa-knowledge-sync-base-2027';
const activeKey = 'uscpa-knowledge-sync-enabled';
const scope = 'knowledge';
const version = 3;
const archiveStart = 20;
const archiveIndex = 39;
const chunkBytes = 300000;
const collections = ['topics', 'progress', 'notes'];
const limit = 3 * 1024 * 1024;
const encoder = new TextEncoder();
const record = value => value != null && typeof value === 'object' && !Array.isArray(value);
const safeId = id => typeof id === 'string' && id.length > 0 && !['__proto__', 'constructor', 'prototype'].includes(id);
const canonical = value => {
  if (Array.isArray(value)) return value.map(canonical);
  if (record(value)) return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  return value;
};
const stable = value => JSON.stringify(canonical(value));
const asMap = values => Object.fromEntries(values);
const validSnapshot = (data, expectedVersion = version) => record(data) && data.version === expectedVersion && collections.every(name =>
  record(data[name]) && Object.entries(data[name]).every(([id, value]) => safeId(id) && record(value)
    && (name !== 'topics' || id === value.id && typeof value.title === 'string' && ['FAR','REG','AUD','TCP'].includes(value.subject))
    && (name !== 'notes' || typeof value.note === 'string')));
const same = (left, right) => stable(left) === stable(right);
const fingerprint = async value => {
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode(stable(value)));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
};

async function baselineFor(data) {
  return asMap(await Promise.all(collections.map(async name => [name, asMap(await Promise.all(
    Object.entries(data[name]).map(async ([id, value]) => [id, await fingerprint(value)])
  ))])));
}

export async function reconcile(base, local, remote, preference) {
  const data = {version};
  const conflicts = [];
  for (const name of collections) {
    const ids = new Set([...Object.keys(local[name]), ...Object.keys(remote[name])]);
    const pairs = await Promise.all(Array.from(ids, async id => {
      const left = Object.hasOwn(local[name], id) ? local[name][id] : undefined;
      const right = Object.hasOwn(remote[name], id) ? remote[name][id] : undefined;
      const signature = base?.[name]?.[id];
      if (same(left, right)) return [id, left];
      if (!base && (!left || !right)) return [id, left ?? right];
      const [localHash, remoteHash] = await Promise.all([left && fingerprint(left), right && fingerprint(right)]);
      if (localHash === signature) return [id, right];
      if (remoteHash === signature) return [id, left];
      conflicts.push({name, id, title:local.topics[id]?.title ?? remote.topics[id]?.title ?? id});
      return [id, preference === 'cloud' ? right : left];
    }));
    data[name] = asMap(pairs.filter(([, value]) => value !== undefined));
  }
  for (const id of Object.keys(data.progress)) {
    if (!Object.hasOwn(data.topics, id)) delete data.progress[id];
  }
  return {data, conflicts};
}

function readLocal() {
  const raw = JSON.parse(localStorage.getItem(dbKey) || 'null');
  const notes = JSON.parse(localStorage.getItem(notesKey) || '[]');
  if (raw?.version !== 1 || !Array.isArray(raw.topics) || !Array.isArray(notes)) {
    throw Error('端末データを読み込めません。メイン画面を開いてから同期してください。');
  }
  const notesById = new Map();
  for (const note of notes) {
    const id = note.entryId || 'legacy:' + JSON.stringify([note.id, note.date, note.reason, note.note]);
    notesById.set(id, note);
  }
  const data = {version, topics:asMap(raw.topics.map(topic => [topic.id, topic])), progress:raw.progress || {}, notes:asMap(notesById)};
  if (!validSnapshot(data)) throw Error('端末データの形式を確認できないため、同期を保留しています。');
  return data;
}

function applyLocal(data, current) {
  const beforeDb = localStorage.getItem(dbKey);
  const beforeNotes = localStorage.getItem(notesKey);
  const dbChanged = !same(data.topics, current.topics) || !same(data.progress, current.progress);
  const notesChanged = !same(data.notes, current.notes);
  try {
    if (dbChanged) localStorage.setItem(dbKey, JSON.stringify({...JSON.parse(beforeDb), topics:Object.values(data.topics), progress:data.progress}));
    if (notesChanged) localStorage.setItem(notesKey, JSON.stringify(Object.values(data.notes)));
  } catch (error) {
    if (dbChanged) localStorage.setItem(dbKey, beforeDb);
    if (notesChanged) {
      if (beforeNotes === null) localStorage.removeItem(notesKey);
      else localStorage.setItem(notesKey, beforeNotes);
    }
    throw error;
  }
  if (dbChanged || notesChanged) window.dispatchEvent(new CustomEvent('knowledge-remote', {detail:{dbChanged, notesChanged}}));
}

export function splitPayload(payload) {
  const buffer = encoder.encode(payload);
  if (buffer.length > limit) throw Error('クラウド同期の上限（3 MiB）を超えました。データは端末に保存されています。');
  const parts = [];
  const decoder = new TextDecoder('utf-8', {fatal:true});
  for (let offset = 0; offset < buffer.length;) {
    let end = Math.min(offset + chunkBytes, buffer.length);
    while (end < buffer.length && (buffer[end] & 0xc0) === 0x80) end--;
    parts.push(decoder.decode(buffer.subarray(offset, end)));
    offset = end;
  }
  return {parts, bytes:buffer.length};
}

async function readCloudPayload(transaction, part, meta, start = 0) {
  const maxParts = start ? archiveIndex - archiveStart : archiveIndex;
  if (!Number.isInteger(meta.parts) || meta.parts < 1 || meta.parts > maxParts
    || !Number.isInteger(meta.bytes) || meta.bytes < 0 || meta.bytes > limit) {
    throw Error('クラウドのメタデータ形式を確認できません。');
  }
  const chunks = await Promise.all(Array.from({length:meta.parts}, (_, index) => transaction.get(part(start + index))));
  const texts = chunks.map(chunk => chunk.data()?.text);
  if (texts.some(value => typeof value !== 'string')) throw Error('クラウドの一部が読み取れません。');
  const payload = texts.join('');
  if (encoder.encode(payload).length !== meta.bytes) throw Error('クラウドデータのサイズが一致しません。');
  return {payload, data:JSON.parse(payload)};
}

export async function updateEdition(transaction, ref, part, {local, merge, upgrade, revision, timestamp, verifySession}) {
  const doc = (await transaction.get(ref)).data();
  let data = local;
  let archive;
  if (doc) {
    if (typeof doc.revision !== 'string') throw Error('クラウドのメタデータ形式を確認できません。');
    const remote = await readCloudPayload(transaction, part, doc);
    if (validSnapshot(remote.data, 1)) {
      archive = splitPayload(remote.payload);
    } else {
      if (doc.parts >= archiveStart) throw Error('クラウドデータの形式を確認できません。');
      const interim = validSnapshot(remote.data, 2);
      if (!interim && !validSnapshot(remote.data)) throw Error('クラウドデータの形式を確認できません。');
      const merged = await merge(doc, interim ? upgrade(remote.data) : remote.data);
      if (merged.conflicts?.length) return {revision:doc.revision, conflicts:merged.conflicts};
      data = merged.data;
      if (same(data, remote.data)) return {data, revision:doc.revision};
    }
  }
  verifySession();
  const {parts, bytes} = splitPayload(JSON.stringify(data));
  parts.forEach((text, index) => transaction.set(part(index), {text}));
  for (let index = parts.length; index < (doc?.parts || 0); index++) {
    if (!archive || index < archiveStart || index >= archiveStart + archive.parts.length) transaction.delete(part(index));
  }
  if (archive) {
    archive.parts.forEach((text, index) => transaction.set(part(archiveStart + index), {text}));
    transaction.set(part(archiveIndex), {text:JSON.stringify({version:1, parts:archive.parts.length, bytes:archive.bytes})});
  }
  transaction.set(ref, {schema:1, revision, parts:parts.length, bytes, updatedAt:timestamp()});
  return {data, revision};
}

async function getService() {
  const cdn = 'https://www.gstatic.com/firebasejs/12.11.0/';
  const [app, auth, firestore] = await Promise.all([
    import(cdn + 'firebase-app.js'), import(cdn + 'firebase-auth.js'), import(cdn + 'firebase-firestore.js')
  ]);
  const instance = app.initializeApp(firebaseConfig, 'knowledge-lab');
  return {...auth, ...firestore, auth:auth.getAuth(instance), db:firestore.getFirestore(instance)};
}

if (typeof document !== 'undefined') {
  const panel = document.createElement('section');
  panel.className = 'card data-card cloud-settings';
  panel.innerHTML = `<h2>クラウド同期</h2>
    <p>同じLearning Lab Syncアカウントでログインすると、論点・テスト進捗・お気に入り・再発防止ノートを同期します。</p>
    <form class="cloud-login"><label>メールアドレス<input class="field" type="email" name="email" autocomplete="username" required></label>
    <label>パスワード<input class="field" type="password" name="password" autocomplete="current-password" required></label>
    <button class="btn btn-primary" type="submit">ログインして同期</button></form>
    <div class="toolbar cloud-connected" hidden><button class="btn" type="button" data-cloud="sync">今すぐ同期</button><button class="btn" type="button" data-cloud="legacy">旧版のクラウドデータを書き出す</button><button class="btn" type="button" data-cloud="logout">ログアウト</button></div>
    <div class="toolbar cloud-conflict" hidden><button class="btn" type="button" data-cloud="local">競合はこの端末を優先</button><button class="btn" type="button" data-cloud="cloud">競合はクラウドを優先</button></div>
    <p class="form-help" role="status"></p>`;
  const form = panel.querySelector('form');
  const controls = panel.querySelector('.cloud-connected');
  const conflictControls = panel.querySelector('.cloud-conflict');
  const status = panel.querySelector('[role=status]');
  const tell = message => {
    status.textContent = message;
    const indicator = document.querySelector('[data-cloud-indicator]');
    if (indicator) indicator.textContent = message;
  };
  let servicePromise;
  let service;
  let cancelAuth;
  let user;
  let unsubscribe;
  let pending;
  let timer;
  let running = false;
  let deferred = false;
  let lastRevision;
  let epoch = 0;

  function fail(error) {
    const messages = {
      'permission-denied': 'Firestoreの同期設定を確認できません。端末内保存を続けています。',
      'auth/invalid-credential': 'メールアドレスまたはパスワードを確認してください。',
      'auth/invalid-login-credentials': 'メールアドレスまたはパスワードを確認してください。',
      'unavailable': '通信を確認してください。端末内保存を続けています。'
    };
    tell(messages[error.code] || (error.code ? '同期エラー（' + error.code + '）。端末内保存を続けています。' : error.message));
  }

  function requestSync(delay = 1100) {
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(() => sync().catch(fail), delay);
  }

  async function connect() {
    servicePromise ||= getService().catch(error => { servicePromise = null; throw error; });
    const next = await servicePromise;
    cancelAuth ||= next.onAuthStateChanged(next.auth, account => {
      if (user && account?.uid !== user.uid) monitor(null);
    });
    return next;
  }

  function monitor(account) {
    unsubscribe?.();
    epoch++;
    user = account;
    pending = null;
    lastRevision = undefined;
    conflictControls.hidden = true;
    form.hidden = Boolean(user);
    controls.hidden = !user;
    if (!user) return tell('端末内に保存しています。');
    const ref = service.doc(service.db, 'users', user.uid, 'learningApps', scope);
    unsubscribe = service.onSnapshot(ref, snapshot => {
      if (!snapshot.metadata.fromCache && snapshot.data()?.revision !== lastRevision) requestSync(300);
    }, fail);
    requestSync(0);
  }

  async function sync(preference) {
    if (!user) return;
    if (!navigator.onLine) return tell('オフライン。接続が戻り次第、同期します。');
    if (running) { deferred = true; return; }
    if (panel.isConnected) tell('同期中…');
    running = true;
    const ref = service.doc(service.db, 'users', user.uid, 'learningApps', scope);
    const part = i => service.doc(ref, 'chunks', String(i));
    const generation = epoch;
    try {
      if (window.KnowledgeStudio?.hasReadError()) throw Error('保存データの読み込みに失敗したため、同期を保留しています。');
      const local = readLocal();
      const memory = JSON.parse(localStorage.getItem(baseKey) || 'null');
      const result = await service.runTransaction(service.db, transaction => updateEdition(transaction, ref, part, {
        local, revision:crypto.randomUUID(), timestamp:service.serverTimestamp,
        upgrade:remote=>{
          const interests = {...remote.progress};
          for (const note of Object.values(remote.notes)) if (safeId(note.id)) interests[note.id] ??= {};
          const topics = window.upgradeKnowledgeCourse(Object.values(remote.topics),interests);
          return {...remote,version,topics:asMap(topics.map(topic=>[topic.id,Object.hasOwn(remote.topics,topic.id) ? topic : local.topics[topic.id] ?? topic]))};
        },
        verifySession:() => { if (generation !== epoch) throw Error('ログイン状態が変わりました。'); },
        merge:async (doc, remote) => {
          if (memory?.revision === doc.revision && !same(local, remote)) return {data:local};
          const choice = pending?.revision === doc.revision && same(pending.local, local) ? preference : undefined;
          const candidate = memory ? local : {...local, topics:asMap(Object.entries(local.topics).filter(([id, topic]) =>
            (id === 'exam27-bonds-jp-us' && !Object.hasOwn(remote.topics, id)) || Object.hasOwn(local.progress, id) || same(topic, remote.topics[id]) || !window.KnowledgeStudio?.isDefaultTopic(topic)))};
          const merged = await reconcile(memory?.base, candidate, remote, choice);
          return choice ? {data:merged.data} : merged;
        }
      }));
      if (generation !== epoch) return;
      lastRevision = result.revision;
      if (result.conflicts) {
        pending = {...result, local};
        conflictControls.hidden = false;
        const labels = [...new Set(result.conflicts.map(item => item.title))];
        tell('競合した論点 ' + labels.slice(0, 3).join('、') + (labels.length > 3 ? ' ほか' : '') + '。優先するデータを選んでください。');
        return;
      }
      const base = await baselineFor(result.data);
      if (generation !== epoch) return;
      // Changes during a network round trip stay local and are included in the next transaction.
      const current = readLocal();
      const changedWhileSyncing = !same(current, local);
      const data = changedWhileSyncing ? (await reconcile(await baselineFor(local), current, result.data, 'local')).data : result.data;
      if (generation !== epoch) return;
      if (!same(readLocal(), current)) {
        deferred = true;
        return;
      }
      applyLocal(data, current);
      localStorage.setItem(baseKey, JSON.stringify({revision:result.revision, base}));
      pending = null;
      conflictControls.hidden = true;
      if (changedWhileSyncing) deferred = true;
      tell('同期済み · ' + new Date().toLocaleString('ja-JP', {month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}));
    } finally {
      running = false;
      if (deferred) { deferred = false; requestSync(250); }
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    const {email, password} = form.elements;
    button.disabled = true;
    tell('ログイン中…');
    try {
      service = await connect();
      await service.setPersistence(service.auth, service.browserLocalPersistence);
      const credential = await service.signInWithEmailAndPassword(service.auth, email.value.trim(), password.value);
      if (credential.user.uid !== ownerUid) {
        await service.signOut(service.auth);
        throw Error('このアカウントでは同期できません。');
      }
      localStorage.setItem(activeKey, '1');
      monitor(credential.user);
    } catch (error) { fail(error); }
    finally { password.value = ''; button.disabled = false; }
  });

  async function downloadLegacy() {
    if (!user) return;
    const generation = epoch;
    const ref = service.doc(service.db, 'users', user.uid, 'learningApps', scope);
    const part = i => service.doc(ref, 'chunks', String(i));
    const legacy = await service.runTransaction(service.db, async transaction => {
      const archive = (await transaction.get(part(archiveIndex))).data()?.text;
      if (archive) return (await readCloudPayload(transaction, part, JSON.parse(archive), archiveStart)).data;
      const meta = (await transaction.get(ref)).data();
      return meta ? (await readCloudPayload(transaction, part, meta)).data : null;
    });
    if (generation !== epoch) return;
    if (!validSnapshot(legacy, 1)) return tell('旧版のクラウドバックアップはありません。');
    const file = {
      schema:'uscpa-knowledge-lab-backup',version:1,topics:Object.values(legacy.topics),
      progress:legacy.progress,notes:Object.values(legacy.notes)
    };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(file,null,2)], {type:'application/json'}));
    link.download = 'uscpa-lab-before-2027-cloud.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }

  panel.addEventListener('click', async event => {
    const action = event.target.closest('[data-cloud]')?.dataset.cloud;
    try {
      if (action === 'logout') {
        localStorage.removeItem(activeKey);
        monitor(null);
        await service.signOut(service.auth);
      } else if (action === 'legacy') await downloadLegacy();
      else if (action) await sync(action === 'sync' ? undefined : action);
    } catch (error) { fail(error); }
  });

  const placePanel = () => {
    const place = document.getElementById('knowledge-cloud-slot');
    if (place && !place.contains(panel)) place.append(panel);
  };
  window.addEventListener('knowledge-render', placePanel);
  window.addEventListener('knowledge-dirty', () => requestSync());
  window.addEventListener('storage', event => {
    if (event.key === dbKey || event.key === notesKey) requestSync();
    if (event.key === activeKey && !event.newValue) monitor(null);
  });
  window.addEventListener('online', () => { if (user) requestSync(0); else resume(); });
  window.addEventListener('focus', () => requestSync());
  async function resume() {
    if (user || !navigator.onLine || localStorage.getItem(activeKey) !== '1') return;
    try {
      service = await connect();
      await service.auth.authStateReady();
      if (service.auth.currentUser?.uid === ownerUid) monitor(service.auth.currentUser);
      else tell('再ログインすると同期を再開します。');
    } catch (error) { fail(error); }
  }
  placePanel();
  resume().catch(fail);
}
