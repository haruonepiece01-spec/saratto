/**
 * さらっと文章問題 4年（配る版）
 * 小学校の算数の文章問題：場面 → 合う図 → 式をえらぶ（かく）。計算はしません。4〜6年の復習にも使えます。
 * つくった人：ひろき（X @nagi_teacher01）＋ Claude
 *
 * つかい方：右上「デプロイ」→「新しいデプロイ」→ 種類「ウェブアプリ」
 *   ・次のユーザーとして実行：自分
 *   ・アクセスできるユーザー：学校のドメイン内の全員（出てこなければ「全員」）
 * でデプロイし、出てきたURLを子どもに配ってください。はじめて開くと、先生用の設定画面が出ます。
 * 先生用の一覧は、そのURLのうしろに ?page=ichiran をつけたものです（先生の合言葉が必要）。
 */
function doGet(e) {
  var page = (e && e.parameter && e.parameter.page) === 'ichiran' ? 'ichiran' : '';
  var html = HtmlService.createHtmlOutputFromFile('index').getContent().replace("'__START_PAGE__'", JSON.stringify(page));
  return HtmlService.createHtmlOutput(html)
    .setTitle('さらっと文章問題 4年')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** 画面からの呼び出しは、すべてここを通ります */
function api(name, args) {
  return api_(name, args);
}

/**
 * ひな形をつくる人だけが、1回だけ実行します（配られた先生は実行しなくてOK）。
 * 上の「実行」の右で makeGuideSheet をえらんで「実行」→「はじめかた」シートができます。
 */
function makeGuideSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('はじめかた') || ss.insertSheet('はじめかた', 0);
  sh.clear();
  var rows = [
    ['', 'さらっと文章問題 はじめかた（算数の文章問題：4〜6年向け）'],
    ['', '算数の文章問題を「場面 → 合う図 → 式」の順に考える練習アプリです。計算はしません。3つのステージ（すっきり／よく読む／倍）で、少しずつ慣れていきます。子どもは出席番号だけで使います（名前は入りません）。1人1台の端末で使う前提です。'],
    ['', ''],
    ['', '【先生が1回だけすること】'],
    ['1', 'このスプレッドシートを「ファイル」→「コピーを作成」で自分のドライブにコピーします（すでにコピーなら次へ）。'],
    ['2', 'コピーしたほうで「拡張機能」→「Apps Script」を開きます。'],
    ['3', '右上の「デプロイ」→「新しいデプロイ」→ 歯車で「ウェブアプリ」を選びます。'],
    ['4', '「次のユーザーとして実行」は 自分、「アクセスできるユーザー」は 学校のドメイン内の全員（出てこなければ「全員」）にして「デプロイ」。'],
    ['5', 'はじめてのときは「アクセスを承認」が出ます。自分のアカウントを選んで「許可」します（「安全ではないページ」と出たら「詳細」→「（安全ではないページ）に移動」）。'],
    ['6', '出てきた「ウェブアプリのURL」を開きます。設定画面で、クラスの人数（1〜40）と、先生の合言葉（4けたの数字）を決めます。'],
    ['7', 'そのURLを子どもに配ります（Google Classroom など）。iPad の「ホーム画面に追加」にしておくと便利です。'],
    ['', ''],
    ['', '【使い方】'],
    ['・', '子どもははじめに出席番号を選びます。端末が番号を覚えるので、次からは選ばなくてOK。番号を変えるときは先生の合言葉を入れます。'],
    ['・', 'ポイントがたまるとメダルがふえます。各計算（たし算・ひき算・かけ算・わり算）で90%以上の「プラチナ」を4つそろえると、かくしステージ「チャンピオンロード」がひらきます。'],
    ['・', '画面の下の「先生用」→ 合言葉で、先生のおためし（記録に入らない）・ポイントふっかつ・設定をかえる・一覧が使えます。一覧のURLは、デプロイしたURLのうしろに ?page=ichiran をつけたものです。子どもには教えないでください。'],
    ['・', '冬休みなどの宿題にするとき：先生用の一覧に「12/24から ＋○点」が出ます（ポイントをごほうびにするものではありません）。'],
    ['・', '記録はこのスプレッドシートにたまります：記録、ログ、設定。「記録」の合計ポイントを直接書きかえると、アプリにも反映されます。'],
    ['', ''],
    ['', 'つくった人：ひろき（X @nagi_teacher01）。無料で使えます。動作の保証はできませんが、気づいたことがあれば教えてください。']
  ];
  sh.getRange(1, 1, rows.length, 2).setValues(rows);
  sh.setColumnWidth(1, 36); sh.setColumnWidth(2, 760);
  sh.getRange(1, 2, rows.length, 1).setWrap(true).setVerticalAlignment('middle');
  sh.getRange(1, 1, rows.length, 1).setHorizontalAlignment('center').setFontWeight('bold');
  sh.getRange('B1').setFontSize(16).setFontWeight('bold');
  [4, 13].forEach(function (r) { sh.getRange(r, 2).setFontWeight('bold'); });
  ss.setActiveSheet(sh);
  var def = ss.getSheetByName('シート1');
  if (def && def.getLastRow() === 0) ss.deleteSheet(def);
}
