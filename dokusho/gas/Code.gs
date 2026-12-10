// 「わたしの本棚」の記録をスプレッドシートに保存するプログラム
var APP_URL = 'https://haruonepiece01-spec.github.io/saratto/dokusho/';
var SHEET = '読書記録';
var COLS = ['id','no','isbn','title','author','pages','status','start','end','readPages','fun','rec','starter','comment','deleted','updated'];
var HEAD = ['ID','出席番号','ISBN','題名','書いた人','ページ','状態','読み始め','読み終わり','読んだページ','面白さ','おすすめ度','書き出し','ひとこと','削除','更新'];
var NUMS = ['no','pages','readPages','fun','rec','updated'];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('本棚アプリ')
    .addItem('① 先生パスワードを決める', 'setPassword')
    .addItem('② 子どもに配るリンクを出す', 'showLink')
    .addToUi();
}

function setPassword() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('先生パスワード', '6文字以上で、子どもに分からないものを入れてください。', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var pw = r.getResponseText().trim();
  if (pw.length < 6) { ui.alert('6文字以上にしてください。'); return; }
  var p = PropertiesService.getScriptProperties();
  p.setProperty('PW', pw);
  if (!p.getProperty('KEY')) p.setProperty('KEY', Utilities.getUuid().replace(/-/g, '').slice(0, 16));
  sheet_();
  ui.alert('決まりました。次にウェブアプリとしてデプロイしてください。');
}

function showLink() {
  var ui = SpreadsheetApp.getUi();
  var key = PropertiesService.getScriptProperties().getProperty('KEY');
  if (!key) { ui.alert('先に ① をしてください。'); return; }
  var r = ui.prompt('ウェブアプリのURL', 'デプロイで出た「…/exec」のURLを貼ってください。', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var m = r.getResponseText().match(/\/s\/([\w-]+)\/exec/);
  if (!m) { ui.alert('「/exec」で終わるURLを貼ってください。'); return; }
  var link = APP_URL + '#s=' + m[1] + '&k=' + key;
  ui.showModalDialog(HtmlService.createHtmlOutput(
    '<p>このリンクを子どものiPadに配ります。</p><textarea style="width:100%;height:90px" onclick="this.select()">' + link + '</textarea>'
  ).setWidth(480).setHeight(200), '配布リンク');
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET);
    sh.getRange(1, 1, sh.getMaxRows(), COLS.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var p = PropertiesService.getScriptProperties();
    if (!body.key || body.key !== p.getProperty('KEY')) return out_({ ok: false, error: 'リンクがちがいます' });
    if (body.action === 'teacher') {
      var cache = CacheService.getScriptCache();
      var miss = Number(cache.get('miss') || 0);
      if (miss >= 10) return out_({ ok: false, error: 'まちがいが続いたので10分まってください' });
      if (body.pw !== p.getProperty('PW')) {
        cache.put('miss', String(miss + 1), 600);
        return out_({ ok: false, error: 'パスワードがちがいます' });
      }
      return out_({ ok: true, records: read_(sheet_()) });
    }
    if (body.action === 'sync') return out_({ ok: true, records: sync_(Number(body.no), body.records || []) });
    return out_({ ok: false, error: '不明な操作' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

function read_(sh) {
  var values = sh.getDataRange().getValues().slice(1);
  return values.filter(function (r) { return r[0]; }).map(function (r) {
    var o = {};
    COLS.forEach(function (c, i) {
      o[c] = NUMS.indexOf(c) >= 0 ? Number(r[i]) || 0 : c === 'deleted' ? String(r[i]) === '1' : String(r[i]);
    });
    return o;
  });
}

// 式として動かないように、先頭が = + - @ の文字には ' を付ける
function cell_(v) {
  var s = String(v === undefined || v === null ? '' : v).slice(0, 200);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function sync_(no, records) {
  if (!(no >= 1 && no <= 40)) throw new Error('出席番号がちがいます');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheet_();
    var rows = read_(sh);
    var index = {};
    var values = sh.getDataRange().getValues();
    for (var i = 1; i < values.length; i++) if (values[i][0]) index[values[i][0]] = i + 1;
    var byId = {};
    rows.forEach(function (r) { byId[r.id] = r; });
    var next = sh.getLastRow() + 1;
    records.slice(0, 300).forEach(function (rec) {
      if (!rec || Number(rec.no) !== no || !/^[\w-]{5,40}$/.test(rec.id)) return;
      var old = byId[rec.id];
      if (old && (old.no !== no || old.updated >= Number(rec.updated))) return;
      var row = COLS.map(function (c) { return c === 'deleted' ? (rec.deleted ? '1' : '') : cell_(rec[c]); });
      var at = index[rec.id] || (index[rec.id] = next++);
      if (at > sh.getMaxRows()) {
        sh.insertRowsAfter(sh.getMaxRows(), 200);
        sh.getRange(at, 1, 200, COLS.length).setNumberFormat('@');
      }
      sh.getRange(at, 1, 1, row.length).setValues([row]);
      byId[rec.id] = rec;
    });
    SpreadsheetApp.flush();
    return read_(sh).filter(function (r) { return r.no === no; });
  } finally {
    lock.releaseLock();
  }
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
