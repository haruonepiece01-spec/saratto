/**
 * さらっと文章問題 4年　本体（記録の処理）
 * 配る版：このスプレッドシートにひもづく Apps Script の「server」ファイルです。
 * 記録は、このスプレッドシートの「記録」「ログ」シートにたまります。
 */

var SARATTO_BUNSHO4_SERVER_ = function () {
  var S_CONF = '設定', S_REC = '記録', S_LOG = 'ログ';
  var TZ = 'Asia/Tokyo';
  var MAX_Q = 15;
  var RANK_MIN = 10, RANK_WIN = 20, RANK_TOP = 90, CHAMP_NEED = 4, CHAMP_N = 10, CHAMP_PT = 20;
  var HOMEWORK_FROM = '2026/12/24'; // 冬休みの宿題：この日からの増えた点を先生用に出す
  // 計算の種類（問題の id の頭の文字 → 名前）
  var KINDS = [['tashi', 'たし算'], ['hiki', 'ひき算'], ['kake', 'かけ算'], ['wari', 'わり算']];
  var H_REC = ['出席番号', '合計ポイント', 'メダル', '解いた数', '正答率', '1回で正解', '図が1回で', '式が1回で', 'さいごの日']
    .concat(KINDS.map(function (x) { return x[1]; }))
    .concat(['データ（さわらない）']);
  var DATA_COL = H_REC.length;
  var H_LOG = ['日時', '出席番号', '種類', '式の答え方', '問題数', '1回で正解', '2回目で正解', 'まちがい', '図でまちがえた', '式でまちがえた', 'ポイント', 'まちがえた問題', 'とちゅうでやめた', '端末の印'];
  var MEDALS = [[4000, '神様3'], [3000, '神様2'], [2000, '神様'], [1000, 'プラチナ'], [400, '金'], [200, '銀'], [50, '銅']];
  // 1問の点数：なかま2・図3・式3（かくは4）・あまり2、やり直して正解は1（画面の PT と同じ）
  function stepPoints_(a, kaku) {
    var nk = Number(a.naka) || 0, zu = Number(a.zu) || 0, sk = Number(a.shiki) || 0, am = Number(a.amari) || 0;
    if (a.light) { // プラチナのステージ：1ステップ 1点（1回で正解したときだけ）
      return (nk === 1 ? 1 : 0) + (zu === 1 ? 1 : 0) + (sk === 1 ? 1 : 0) + (a.amari === undefined ? 0 : am === 1 ? 1 : 0);
    }
    return (nk === 1 ? 2 : 0) + (zu === 1 ? 3 : 0) + (sk === 1 ? (kaku ? 4 : 3) : sk === 2 ? 1 : 0)
      + (a.amari === undefined ? 0 : am === 1 ? 2 : am === 2 ? 1 : 0);
  }

  function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
  function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy/MM/dd HH:mm:ss'); }
  function digits_(v) { return String(v == null ? '' : v).replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/\s/g, ''); }
  function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]'; }
  function str_(v, max) { return String(v == null ? '' : v).slice(0, max || 500); }
  function pct_(c, a) { return a ? Math.round(c / a * 100) + '%' : ''; }
  function medal_(p) { for (var i = 0; i < MEDALS.length; i++) if (p >= MEDALS[i][0]) return MEDALS[i][1]; return ''; }
  function kindOf_(qid) {
    var pre = String(qid).replace(/_\d+$/, '');
    for (var i = 0; i < KINDS.length; i++) if (KINDS[i][0] === pre) return pre;
    return '';
  }
  function kindName_(id) {
    if (id === 'all') return 'ミックス';
    if (id === 'c1') return 'コース1（えらぶ）';
    if (id === 'c2') return 'コース2（かく）';
    if (id === 'nobi') return 'のびしろ';
    if (id === 's1') return 'ステージ1（すっきり）';
    if (id === 's2') return 'ステージ2（よく読む）';
    if (id === 's3') return 'ステージ3（倍）';
    if (id === 'champ') return 'チャンピオンロード';
    for (var i = 0; i < KINDS.length; i++) if (KINDS[i][0] === id) return KINDS[i][1];
    return '';
  }

  function sheet_(name, head) {
    var ss = ss_(), sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#e8f1f8');
      sh.setFrozenRows(1);
    }
    return sh;
  }

  /* ---------- 設定（人数・合言葉）：「設定」シート ---------- */
  var conf_ = null;
  function writeConf_(sh, n, pass) {
    sh.clear();
    sh.getRange('B2:B3').setNumberFormat('@');
    sh.getRange(1, 1, 3, 2).setValues([['項目', '値'], ['人数', String(n)], ['合言葉', String(pass)]]);
    sh.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#e8f1f8');
    sh.getRange(5, 1).setValue('人数は1〜40。合言葉は4けたの数字です（「先生用」を開く・番号をかえる・先生のおためし・ポイントふっかつ）。');
    sh.getRange(6, 1).setValue('アプリの「先生用」→「設定」からも変えられます。子どもに見せないでください。');
    sh.setColumnWidth(1, 120); sh.setColumnWidth(2, 140);
  }
  function config_() {
    if (conf_) return conf_;
    var sh = ss_().getSheetByName(S_CONF), n = 0, pass = '';
    if (sh && sh.getLastRow() >= 2) {
      var v = sh.getRange(1, 1, Math.min(sh.getLastRow(), 4), 2).getDisplayValues();
      for (var i = 0; i < v.length; i++) {
        var k = String(v[i][0]).trim();
        if (k === '人数') n = Number(digits_(v[i][1]));
        if (k === '合言葉') { pass = digits_(v[i][1]); if (/^\d{1,3}$/.test(pass)) pass = ('0000' + pass).slice(-4); }
      }
    }
    var ok = n >= 1 && n <= 40 && n % 1 === 0 && /^\d{4}$/.test(pass);
    conf_ = { set: ok, n: ok ? n : 0, pass: ok ? pass : '' };
    return conf_;
  }
  function needPass_(d) {
    var c = config_();
    if (!c.set || digits_(d && d.pass) !== c.pass) throw new Error('合言葉がちがいます');
  }
  function getConfig() { var c = config_(); return { set: c.set, n: c.n }; }
  function checkPass(d) { var c = config_(); return !!(c.set && digits_(d && d.pass) === c.pass); }
  function saveConfig(d) {
    d = d || {};
    var c = config_();
    if (c.set && digits_(d.pass) !== c.pass) throw new Error('合言葉がちがいます');
    var n = Number(digits_(d.n)), np = digits_(d.newPass) || c.pass;
    if (!(n >= 1 && n <= 40 && n % 1 === 0)) throw new Error('人数は1〜40にしてください');
    if (!/^\d{4}$/.test(np)) throw new Error('合言葉は4けたの数字にしてください');
    var ss = ss_(), sh = ss.getSheetByName(S_CONF) || ss.insertSheet(S_CONF);
    writeConf_(sh, n, np);
    sheet_(S_REC, H_REC); sheet_(S_LOG, H_LOG);
    var def = ss.getSheetByName('シート1');
    if (def && def.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(def);
    conf_ = null;
    return getConfig();
  }
  function ichiranUrl(d) {
    needPass_(d);
    var u = '';
    try { u = ScriptApp.getService().getUrl() || ''; } catch (e) {}
    return u ? u + '?page=ichiran' : '';
  }

  /* ---------- 子どもの記録：「記録」シート（1人1行） ---------- */
  function num_(v) {
    var n = Number(v), N = config_().n || 0;
    if (!(n >= 1 && n <= N && n % 1 === 0)) throw new Error('出席番号がちがいます');
    return n;
  }
  function dev_(v) { var s = String(v || ''); return /^[A-Z0-9]{4,8}$/.test(s) ? s : ''; }
  function findRow_(sh, n) {
    var last = sh.getLastRow();
    if (last < 2) return 0;
    var col = sh.getRange(2, 1, last - 1, 1).getValues();
    for (var i = 0; i < col.length; i++) if (String(col[i][0]) === String(n)) return i + 2;
    return 0;
  }
  function emptyData_() {
    return { gr: {}, champ: { open: 0, clears: 0, day: '' }, points: 0, eras: {}, all: { answered: 0, correct: 0 }, items: {}, answered: 0, correct: 0, first: 0,
      zu: { n: 0, first: 0 }, shiki: { n: 0, first: 0 }, naka: { n: 0, first: 0 }, rids: [] };
  }
  function parse_(s) {
    var d;
    try { d = s ? JSON.parse(s) : null; } catch (e) { d = null; }
    var e = emptyData_();
    if (!d || typeof d !== 'object') return e;
    for (var k in e) if (d[k] === undefined) d[k] = e[k];
    return d;
  }
  function readRow_(sh, row) {
    var v = sh.getRange(row, 1, 1, DATA_COL).getValues()[0];
    var data = parse_(v[DATA_COL - 1]);
    data.points = Number(v[1]) || 0; // 合計ポイントはシートの値を正とする（先生が直接直せる）
    return data;
  }
  function writeRow_(sh, row, n, data) {
    var line = [n, data.points, medal_(data.points), data.answered, pct_(data.correct, data.answered), data.first,
      pct_(data.zu.first, data.zu.n), pct_(data.shiki.first, data.shiki.n), data.last || ''];
    KINDS.forEach(function (x) {
      var s = data.eras[x[0]];
      line.push(s && s.answered ? s.answered + '問 ' + Math.round(s.correct / s.answered * 100) + '%' : '');
    });
    line.push(JSON.stringify(data));
    sh.getRange(row, 1, 1, DATA_COL).setValues([line]);
  }
  function view_(data) {
    return { gr: data.gr, champ: data.champ, points: data.points, eras: data.eras, all: data.all, items: data.items, answered: data.answered, correct: data.correct, zu: data.zu, shiki: data.shiki, naka: data.naka };
  }
  function getRecord(d) {
    var n = num_(d && d.num);
    var sh = sheet_(S_REC, H_REC), row = findRow_(sh, n);
    if (!row) return { exists: false, data: view_(emptyData_()) };
    return { exists: true, data: view_(readRow_(sh, row)) };
  }

  /**
   * 1回分（5〜15問）の答えをまとめて記録します。
   * answers = [{ id: 'kake_3', ok: true, first: true, zu: 1, shiki: 1 }, ...]
   *   zu・shiki … 図・式が何回目で正解したか（1 か 2。まちがえたままなら 0）
   * rid は同じ回を2回送っても1回だけ数えるための印。
   */
  function saveRound(d) {
    d = d || {};
    var n = num_(d.num);
    var list = Array.isArray(d.answers) ? d.answers.slice(0, MAX_Q) : [];
    var rid = str_(d.rid, 24), mode = kindName_(d.kind) ? d.kind : '';
    var how = d.how === 'kaku' ? 'かく' : 'えらぶ';
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var sh = sheet_(S_REC, H_REC), row = findRow_(sh, n);
      var data = row ? readRow_(sh, row) : emptyData_();
      if (!row) row = sh.getLastRow() + 1;
      if (rid && data.rids.indexOf(rid) >= 0) return { dup: true, data: view_(data) };
      var first = 0, second = 0, miss = [], pts = 0, cnt = 0, zuMiss = 0, shikiMiss = 0;
      list.forEach(function (a) {
        var id = str_(a && a.id, 30), kind = kindOf_(id);
        if (!kind || !/^[a-z]+_\d{1,3}$/.test(id)) return;
        var ok = !!a.ok, f = ok && !!a.first, zu = Number(a.zu) || 0, sk = Number(a.shiki) || 0, nk = Number(a.naka) || 0;
        cnt++;
        if (!data.eras[kind]) data.eras[kind] = { answered: 0, correct: 0, first: 0 };
        data.eras[kind].answered++; if (ok) data.eras[kind].correct++; if (f) data.eras[kind].first++;
        var stage = mode === 's1' || mode === 's2' || mode === 's3' || mode === 'champ';
        if (mode === 'all' || mode === 'c1' || mode === 'c2' || stage) { data.all.answered++; if (ok) data.all.correct++; }
        if (mode === 'c1' || mode === 'c2' || mode === 'nobi' || stage) {
          if (!data.eras[mode]) data.eras[mode] = { answered: 0, correct: 0, first: 0 };
          data.eras[mode].answered++; if (ok) data.eras[mode].correct++; if (f) data.eras[mode].first++;
        }
        if (!data.gr) data.gr = {};
        data.gr[kind] = (String(data.gr[kind] || '') + (f ? '1' : '0')).slice(-RANK_WIN);
        if (!data.items[id]) data.items[id] = [0, 0, 0];
        data.items[id][0]++; if (ok) data.items[id][1]++;
        data.items[id][2] = f ? 0 : 1; // のびしろ：1回で正解できなかった問題に印（1回で正解したら消える）
        data.answered++; if (ok) data.correct++; if (f) data.first++;
        if (a.naka !== undefined) { data.naka.n++; if (nk === 1) data.naka.first++; }
        data.zu.n++; if (zu === 1) data.zu.first++; else zuMiss++;
        data.shiki.n++; if (sk === 1) data.shiki.first++; else shikiMiss++;
        if (f) first++; else if (ok) second++; else miss.push(id);
        pts += stepPoints_(a, d.how === 'kaku') + (f && !a.light && (mode === 's2' || mode === 's3' || mode === 'champ') ? 2 : 0); // ステージ2・3の ボーナス
      });
      if (!cnt) return { dup: false, data: view_(data) };
      if (!data.champ) data.champ = { open: 0, clears: 0, day: '' };
      var top = 0;
      KINDS.forEach(function (x) {
        var g = String(data.gr[x[0]] || '');
        if (g.length >= RANK_MIN && g.split('1').length - 1 >= g.length * RANK_TOP / 100) top++;
      });
      if (top >= CHAMP_NEED) data.champ.open = 1;
      var today = Utilities.formatDate(new Date(), TZ, 'yyyy/MM/dd'), champClear = false;
      if (mode === 'champ' && cnt === CHAMP_N && first === CHAMP_N) {
        champClear = true; data.champ.clears = (Number(data.champ.clears) || 0) + 1;
        if (data.champ.day !== today) { data.champ.day = today; pts += CHAMP_PT; }
      }
      data.points = Math.max(0, data.points + pts);
      data.last = Utilities.formatDate(new Date(), TZ, 'yyyy/MM/dd');
      if (rid) { data.rids.push(rid); if (data.rids.length > 40) data.rids = data.rids.slice(-40); }
      writeRow_(sh, row, n, data);
      sheet_(S_LOG, H_LOG).appendRow([now_(), n, kindName_(mode) || '', how, cnt, first, second, miss.length, zuMiss, shikiMiss, pts, miss.join(' ') || 'なし', d.quit ? 'はい' : '', dev_(d.dev)]);
      return { dup: false, earned: pts, champClear: champClear, data: view_(data) };
    } finally { lock.releaseLock(); }
  }

  /** 先生用：ポイントふっかつ（合計ポイントに足す） */
  function addPoints(d) {
    d = d || {};
    needPass_(d);
    var n = num_(d.num), add = parseInt(d.add, 10);
    if (!(add > 0 && add <= 100000)) throw new Error('点数がちがいます');
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var sh = sheet_(S_REC, H_REC), row = findRow_(sh, n);
      var data = row ? readRow_(sh, row) : emptyData_();
      if (!row) row = sh.getLastRow() + 1;
      data.points += add;
      writeRow_(sh, row, n, data);
      sheet_(S_LOG, H_LOG).appendRow([now_(), n, '先生のポイントふっかつ', '', 0, 0, 0, 0, 0, 0, add, '', '', '']);
      return { points: data.points };
    } finally { lock.releaseLock(); }
  }

  /* ---------- 先生用の一覧 ---------- */
  function getOverview(d) {
    needPass_(d);
    var c = config_(), sh = ss_().getSheetByName(S_REC), kids = {};
    if (sh && sh.getLastRow() >= 2) {
      var v = sh.getRange(2, 1, sh.getLastRow() - 1, DATA_COL).getValues();
      v.forEach(function (r) {
        var n = Number(r[0]);
        if (!(n >= 1 && n <= c.n)) return;
        var data = parse_(r[DATA_COL - 1]);
        data.points = Number(r[1]) || 0;
        kids[n] = { points: data.points, answered: data.answered, correct: data.correct, first: data.first, last: data.last || '',
          gr: data.gr || {}, champ: data.champ || {}, since: 0, eras: data.eras, items: data.items, zu: data.zu, shiki: data.shiki, naka: data.naka, week: 0, weekDays: 0, days: 0, recent: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
      });
    }
    // この7日間の取り組みと、取り組んだ日数（ログから）
    var ten = []; // さいきん10日（古い順）
    for (var j = 9; j >= 0; j--) ten.push(Utilities.formatDate(new Date(Date.now() - j * 24 * 3600 * 1000), TZ, 'yyyyMMdd'));
    var lg = ss_().getSheetByName(S_LOG), since = new Date(Date.now() - 7 * 24 * 3600 * 1000), days = {}, allDays = {};
    if (lg && lg.getLastRow() >= 2) {
      var last = lg.getLastRow(), from = Math.max(2, last - 6000);
      var lv = lg.getRange(from, 1, last - from + 1, 11).getValues();
      lv.forEach(function (r) {
        var t = isDate_(r[0]) ? new Date(r[0].getTime()) : new Date(String(r[0]).replace(/\//g, '-').replace(' ', 'T') + '+09:00');
        var n = Number(r[1]), q = Number(r[4]) || 0;
        if (!kids[n] || isNaN(t.getTime()) || !q) return;
        if (Utilities.formatDate(t, TZ, 'yyyy/MM/dd') >= HOMEWORK_FROM) kids[n].since += Number(r[10]) || 0;
        var key = n + '_' + Utilities.formatDate(t, TZ, 'yyyyMMdd');
        if (!allDays[key]) { allDays[key] = 1; kids[n].days++; }
        var at = ten.indexOf(key.slice(key.indexOf('_') + 1));
        if (at >= 0) kids[n].recent[at] += q;
        if (t < since) return;
        kids[n].week += q;
        if (!days[key]) { days[key] = 1; kids[n].weekDays++; }
      });
    }
    return JSON.stringify({ n: c.n, kids: kids, now: now_(), today: Utilities.formatDate(new Date(), TZ, 'yyyy/MM/dd'), from: HOMEWORK_FROM });
  }

  function ping() { return true; }

  // 公開する関数（画面から呼べるのはこれだけ）
  return {
    getConfig: getConfig, checkPass: checkPass, saveConfig: saveConfig, ichiranUrl: ichiranUrl,
    getRecord: getRecord, saveRound: saveRound, addPoints: addPoints, getOverview: getOverview, ping: ping
  };
};

/** ローダーの api() から呼ばれます。下の「公開する関数」だけを通します。 */
function api_(name, payload) {
  var S = SARATTO_BUNSHO4_SERVER_();
  if (!name || name.charAt(0) === '_' || typeof S[name] !== 'function') throw new Error('その操作はありません：' + name);
  return S[name](payload || {});
}
