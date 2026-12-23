(function(){
'use strict';
var STARTERS=['いちばん心にのこったのは','おもしろかったのは','びっくりしたのは','もし自分だったら','はじめて知ったのは'];
var FUN=['まあまあ','まあまあおもしろい','超おもしろい','感動した'];
var FEEL=[['#9fd8f2','#173042'],['#ffd94f','#3d3000'],['#e23b32','#fff'],['#f7a1c0','#4a1028']];
/* [高さcm, 名前] */
var RANKS=[[0,'はじめ'],[1,'木のメダル'],[3,'どうメダル'],[5,'ぎんメダル'],[10,'きんメダル'],[20,'にじメダル']];
var $=function(i){return document.getElementById(i)};
/* ひらがなモード：1・2年は最初からオン。ボタンで切りかえると、この端末に覚える */
var kana=false;
function T(a,b){return kana?b:a}

/* 配布リンクの # のあと：s=ウェブアプリのID、k=学級のかぎ */
var q=new URLSearchParams(location.hash.slice(1));
var API=q.get('s')?'https://script.google.com/macros/s/'+encodeURIComponent(q.get('s'))+'/exec':'';
var KEY=q.get('k')||'';
var CLS=/^[1-6]$/.test(q.get('c'))?q.get('c'):'';
var STORE='sodatsu.v1.'+KEY+'.'+CLS;
var KANA='sodatsu.kana.'+CLS;
kana=CLS==='1'||CLS==='2';
try{var k0=localStorage.getItem(KANA);if(k0!==null)kana=k0==='1'}catch(e){}
/* 記録に残す言葉（漢字）は変えず、画面に出すときだけ読みかえる */
var STARTERS_K=['いちばん こころに のこったのは','おもしろかったのは','びっくりしたのは','もし じぶんだったら','はじめて しったのは'];
var FUN_K=['まあまあ','まあまあ おもしろい','ちょう おもしろい','かんどうした'];
var RANKS_K=['はじめ','きの メダル','どう メダル','ぎん メダル','きん メダル','にじ メダル'];
function funName(i){return (kana?FUN_K:FUN)[i]}
function rankName(i){return kana?RANKS_K[i]:RANKS[i][1]}
function starterName(v){var i=STARTERS.indexOf(v);return kana&&i>=0?STARTERS_K[i]:v}
function setTitle(){var h=document.querySelector('h1');if(h)h.textContent=T('そだつ本だな','そだつ ほんだな')}
function kanaBtn(redraw){return btn(kana?'かんじにする':'ひらがなにする',function(){kana=!kana;try{localStorage.setItem(KANA,kana?'1':'0')}catch(e){}setTitle();status('');redraw()},'link')}
var data={no:0,books:{},dirty:{}};
try{var saved=JSON.parse(localStorage.getItem(STORE));if(saved&&saved.books)data=saved}catch(e){}
function save(){try{localStorage.setItem(STORE,JSON.stringify(data))}catch(e){}}

/* ---------- 部品 ---------- */
function el(tag,attrs,kids){
  var e=document.createElement(tag);
  for(var k in attrs||{}){if(k==='text')e.textContent=attrs[k];else if(k==='on')e.onclick=attrs[k];else e.setAttribute(k,attrs[k])}
  (kids||[]).forEach(function(c){if(c)e.appendChild(typeof c==='string'?document.createTextNode(c):c)});
  return e;
}
function btn(text,fn,cls){return el('button',{type:'button',text:text,on:fn,'class':cls||''})}
function show(nodes){stopCam();var s=$('screen');s.textContent='';nodes.forEach(function(n){if(n)s.appendChild(n)});window.scrollTo(0,0)}
function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function days(a,b){return Math.round((Date.parse(b)-Date.parse(a))/86400000)+1}
function md(s){var p=String(s).split('-');return p.length===3?Number(p[1])+'/'+Number(p[2]):''}
function feel(b){return FEEL[b.fun-1]||['#d9d4c7','#3a362c']}
function paint(b){var f=feel(b);return 'background:'+f[0]+';color:'+f[1]+';'+(b.fun===3?'box-shadow:0 0 12px 3px #ff5a4f,inset 8px 0 0 #0002;':'')}
function level(p){var n=0;RANKS.forEach(function(r,i){if(p>=r[0]*100)n=i});return n}
/* 線と影でかくメダル。段が上がるほど大きく、かざりがふえる。まだの段は点線 */
function medal(n,got){
  var d=el('div',{'class':'medal m'+n+(got?'':' yet')});
  var c=[,['#c99a63','#8a5a33'],['#d9905a','#8f4f26'],['#d7dee5','#7f8c99'],['#ffd23f','#b98300'],['#fff','#8a5fa8']][n];
  var body;
  if(!got)body='<circle cx="50" cy="12" r="3" fill="#8a5a33"/><circle cx="50" cy="74" r="30" fill="none" stroke="#b7ab97" stroke-width="3" stroke-dasharray="6 6"/><text x="50" y="80" text-anchor="middle" font-size="18" font-weight="700" fill="#9a8d78">'+RANKS[n][0]+'cm</text>';
  else{
    var rays='';
    if(n>=4)for(var i=0;i<16;i++)rays+='<circle cx="50" cy="40" r="4" fill="'+c[1]+'" transform="rotate('+(i*22.5)+' 50 74)"/>';
    var face=n===5?['#e23b32','#ff9f1c','#ffd94f','#4caf6d','#3a9bdc','#8a5fa8'].map(function(k,i){return '<circle cx="50" cy="74" r="'+(32-i*4)+'" fill="'+k+'"/>'}).join('')+'<circle cx="50" cy="74" r="11" fill="#fff"/>'
      :'<circle cx="50" cy="74" r="31" fill="'+c[0]+'" stroke="'+c[1]+'" stroke-width="4"/>'+(n>=2?'<circle cx="50" cy="74" r="23" fill="none" stroke="'+c[1]+'" stroke-width="2"/>':'');
    var star=n>=3?'<path d="M50 '+(n===5?66:58)+'l'+(n===5?'2 6h6l-5 4 2 6-5-4-5 4 2-6-5-4h6z':'5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z')+'" fill="'+(n===5?'#e2a100':'#fff')+'"/>'
      :'<path d="M38 66q12 4 12 4t12-4v18q-12 0-12 4q0-4-12-4z" fill="#fff"/>';
    body='<circle cx="50" cy="12" r="3" fill="#8a5a33"/><path d="M50 12L32 48l12 5 6-15 6 15 12-5z" fill="'+(n>=4?'#e23b32':'#1d6b45')+'"/><ellipse cx="54" cy="80" rx="31" ry="31" fill="#0002"/>'+rays+face+star;
    /* きらきら：段が上がるほど数がふえる */
    [[14,52],[88,60],[22,100],[82,102],[78,42]].slice(0,n).forEach(function(p,i){
      body+='<g transform="translate('+p[0]+' '+p[1]+')"><path class="tw" style="animation-delay:'+(i*.37)+'s" d="M0-11Q1.500-1.500 11 0Q1.500 1.500 0 11Q-1.500 1.500-11 0Q-1.500-1.500 0-11z" fill="#fff" stroke="#f0a800" stroke-width="1.500"/></g>';
    });
  }
  d.innerHTML='<svg viewBox="0 0 100 122" role="img" aria-label="'+rankName(n)+(got?'':'（まだ）')+'">'+body+'</svg><small>'+rankName(n)+'</small>';
  return d;
}
/* 壁：たてづみは上に3つと左右に1つずつ、よこならびは上に5つ */
function wall(total,inner){
  var n=level(total),m=function(i){return medal(i,n>=i)};
  if(side)return el('div',{'class':'wall'},[el('div',{'class':'top five'},[1,2,3,4,5].map(m))].concat(inner));
  return el('div',{'class':'wall'},[el('div',{'class':'top'},[m(3),m(5),m(4)]),
    el('div',{'class':'around'},[m(1),el('div',{'class':'mid'},inner),m(2)])]);
}
function growth(total){
  var n=level(total),next=RANKS[n+1];
  return el('div',{'class':'card grow'},[n?medal(n,true):null,el('div',{},[el('div',{'class':'rank',text:rankName(n)}),
    el('div',{text:next?'「'+rankName(n+1)+'」まで あと'+(next[0]*100-total)+'ページ':T('いちばん上のメダルまで育ったよ！','いちばん うえの メダルまで そだったよ！')}),
    ])]);
}
/* 積み上がるページ：読み切った本は全部、途中の本は読んだ分 */
function got(b){return b.status==='done'?Number(b.pages)||0:b.status==='stopped'?Number(b.readPages)||0:0}
function cm(p){return (p/100).toFixed(1)}
function mine(no){return Object.keys(data.books).map(function(i){return data.books[i]}).filter(function(b){return b.no===no&&!b.deleted}).sort(function(a,b){return a.start<b.start?-1:a.start>b.start?1:a.id<b.id?-1:1})}
function put(b){b.updated=Math.max(Date.now(),(b.updated||0)+1);data.books[b.id]=b;data.dirty[b.id]=1;save();sync()}

/* ---------- 保存（スプレッドシート） ---------- */
function api(body){
  body.key=KEY;
  return fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body),redirect:'follow'})
    .then(function(r){return r.json()}).then(function(j){if(!j.ok)throw new Error(j.error||'失敗');return j});
}
var syncing=false,again=false;
function status(t){$('sync').textContent=t}
function sync(){
  if(!API){status(T('おためし中（この端末だけに保存）','おためし ちゅう（この きかいだけに ほぞん）'));return}
  if(!CLS){status(T('配布リンクから開き直してください','もらった リンクから ひらきなおしてね'));return}
  if(syncing){again=true;return}
  var nos={};if(data.no)nos[data.no]=1;
  Object.keys(data.dirty).forEach(function(i){if(data.books[i])nos[data.books[i].no]=1});
  if(!Object.keys(nos).length){status('');return}
  syncing=true;var changed=false;
  Object.keys(nos).map(Number).reduce(function(p,no){return p.then(function(){
    var send=Object.keys(data.dirty).map(function(i){return data.books[i]}).filter(function(b){return b&&b.no===no});
    var sent={};send.forEach(function(b){sent[b.id]=b.updated});
    return api({action:'sync',cls:CLS,no:no,records:send}).then(function(j){
      Object.keys(sent).forEach(function(i){if(data.books[i].updated===sent[i])delete data.dirty[i]});
      j.records.forEach(function(r){var old=data.books[r.id];if(!old||r.updated>old.updated){data.books[r.id]=r;changed=true}});
      save();
    });
  })},Promise.resolve()).then(function(){status(T('保存できました','ほぞん できました'));if(changed&&$('home'))home()})
  .catch(function(){status(T('まだ送れていません（あとで自動で送ります）','まだ おくれていません（あとで じどうで おくります）'))})
  .then(function(){syncing=false;if(again){again=false;sync()}});
}
window.addEventListener('online',sync);

/* ---------- 出席番号 ---------- */
function pickNo(){
  $('who').hidden=true;
  var grid=el('div',{'class':'nums'});
  for(var i=1;i<=40;i++)(function(n){grid.appendChild(btn(String(n),function(){data.no=n;save();home();sync()},'sub'))})(i);
  show([el('h2',{text:T('出席番号をえらぼう','しゅっせき ばんごうを えらぼう')}),grid,kanaBtn(pickNo),btn(T('先生','せんせい'),teacherLogin,'link')]);
}

/* ---------- 本棚 ---------- */
var side=false;
function home(){
  if(!data.no){pickNo();return}
  $('who').hidden=false;$('who').textContent=(CLS?CLS+T('年 ','ねん '):'')+data.no+T('番','ばん');
  var books=mine(data.no),reading=books.filter(function(b){return b.status==='reading'}),shelf=books.filter(function(b){return b.status!=='reading'});
  var total=shelf.reduce(function(t,b){return t+got(b)},0);
  var done=shelf.filter(function(b){return b.status==='done'}).length;
  var nodes=[el('div',{id:'home'}),btn(T('＋ 読む本をとうろくする','＋ よむ ほんを とうろくする'),addBook),
    el('div',{'class':'row'},[btn(T('読書ビンゴ','どくしょ ビンゴ'),bingoScreen,'sub'),btn(T('みんなの本','みんなの ほん'),everyone,'sub')])];
  if(reading.length){
    nodes.push(el('h2',{text:T('いま読んでいる本（タップして記録）','いま よんでいる ほん（おして きろく）')}));
    reading.forEach(function(b){
      var x=el('button',{type:'button','class':'reading sub',on:function(){bookMenu(b)}},[
        el('i',{style:'background:'+feel(b)[0]}),el('span',{},[b.title,el('small',{text:md(b.start)+'から・'+days(b.start,today())+T('日目','にちめ')})])]);
      nodes.push(x);
    });
  }
  nodes.push(growth(total));
  nodes.push(el('div',{'class':'card stat'},[el('div',{},[side?T('ならべた長さ','ならべた ながさ'):T('つみあげた高さ','つみあげた たかさ'),el('b',{text:cm(total)}),'cm']),
    el('div',{text:T('読み切った本 ','よみきった ほん ')+done+'さつ ／ '+total+'ページ'})]));
  var up=btn(T('たてにつむ','たてに つむ'),function(){side=false;home()},side?'sub':''),yoko=btn(T('よこにならべる','よこに ならべる'),function(){side=true;home()},side?'':'sub');
  nodes.push(el('div',{'class':'row'},[up,yoko]));
  var hung=wall(total,side?shelves(shelf):[stack(shelf)]),cards=trophies(books);
  if(cards)hung.insertBefore(cards,hung.firstChild);
  nodes.push(hung);
  nodes.push(el('div',{'class':'legend'},FUN.map(function(t,i){return el('span',{},[el('i',{style:'background:'+FEEL[i][0]}),funName(i)])}).concat([el('span',{text:T('★ しょうかいしたい','★ しょうかい したい')})])));
  nodes.push(kanaBtn(home));
  show(nodes);
}
function spine(b,style){
  return el('button',{type:'button','class':'book',style:paint(b)+style+(b.status==='stopped'?';opacity:.65':''),text:(b.rec?'★ ':'')+b.title,'aria-label':b.title,on:function(){bookMenu(b)}});
}
/* 本の厚み：ページ数に合わせる（うすすぎ・あつすぎだけ止める） */
function thick(p,k,max){return Math.round(Math.max(20,Math.min(max,p*k)))}
function stack(list){
  var s=el('div',{id:'stack'});
  if(!list.length)s.appendChild(el('div',{'class':'empty',text:T('読み終わった本が、ここにつみあがるよ','よみおわった ほんが、ここに つみあがるよ')}));
  list.forEach(function(b,i){
    var h=thick(got(b),0.4,200);
    s.appendChild(spine(b,'height:'+h+'px;width:'+(70+(i*37%5)*5)+'%'));
  });
  return s;
}
/* よこならび：1だん30cm（3000ページ）。うまったら次のだんへ */
function shelves(list){
  var rows=[[]],used=0,w=($('screen').clientWidth||340)-30,x=0;
  list.forEach(function(b){
    var t=thick(got(b),0.35,120);
    if(x+t+2>w){rows.push([]);x=0}
    x+=t+2;rows[rows.length-1].push(spine(b,'width:'+t+'px;height:'+(130+(String(b.id).charCodeAt(String(b.id).length-1)%4)*12)+'px'));
  });
  var out=rows.map(function(r){return el('div',{'class':'shelf'},r.length?r:[el('div',{'class':'empty',text:T('本棚をうめていこう','ほんだなを うめていこう')})])});
  out.unshift(el('div',{'class':'stat',text:T('本棚 ','ほんだな ')+rows.length+T('だん目','だんめ')}));
  return out;
}

/* ---------- 本の見分け方 ---------- */
function norm(t){return String(t||'').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-96)}).replace(/[\s・]/g,'')}
function keyOf(b){return b.isbn||'T:'+String(b.title).trim()}
function newId(){return data.no+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function newBook(o){
  put({cls:CLS,id:newId(),no:data.no,isbn:o.isbn||'',title:o.title,author:o.author||'',pages:o.pages,
    status:'reading',start:today(),end:'',readPages:0,fun:0,rec:0,starter:'',comment:'',deleted:false,flag:o.flag||''});
}

/* ---------- 読書ビンゴ ---------- */
/* カードごとのページ数。1まいの中に2しゅるい。4まい目より先は4まい目と同じ */
var BINGO={low:[[0,0],[20,30],[30,50],[50,80]],mid:[[0,0],[30,50],[50,80],[80,100]],high:[[0,0],[50,80],[80,120],[120,180]]};
var LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function newCard(k){
  var g=CLS==='1'||CLS==='2'?'low':CLS==='5'||CLS==='6'?'high':'mid',t=BINGO[g][Math.min(k,3)];
  return [0,1,2,3,4,5,6,7,8].map(function(i){return {need:t[i%2],book:null}});
}
function lineCount(card){return LINES.filter(function(l){return l.every(function(i){return card[i].book})}).length}
/* 読み切った順に、入るマスのうち一番むずかしい所へ。仮の32ページの本は「なんでも」だけ */
function bingo(books){
  var cards=[newCard(0)],seen={};
  books.filter(function(b){return b.status==='done'}).sort(function(a,b){return a.end<b.end?-1:a.end>b.end?1:a.id<b.id?-1:1}).forEach(function(b){
    var k=keyOf(b);if(seen[k])return;
    var card=cards[cards.length-1],p=b.flag==='g'?0:Number(b.pages)||0,pick=null;
    card.forEach(function(c){if(!c.book&&c.need<=p&&(!pick||c.need>pick.need))pick=c});
    if(!pick)return;
    pick.book=b;seen[k]=1;
    if(card.every(function(c){return c.book}))cards.push(newCard(cards.length));
  });
  return {cards:cards,full:cards.length-1,lines:cards.reduce(function(t,c){return t+lineCount(c)},0)};
}
function bingoScreen(){
  var r=bingo(mine(data.no)),n=r.cards.length,card=r.cards[n-1];
  show([el('h2',{text:T('読書ビンゴ ','どくしょ ビンゴ ')+n+T('まい目','まいめ')}),
    el('p',{text:T('本を読み切ると、条件に合うマスがうまるよ。同じ本は1回だけ。','ほんを よみきると、あう マスが うまるよ。おなじ ほんは 1かいだけ。')}),
    el('div',{'class':'bingo'},card.map(function(c){
      return c.book?el('div',{'class':'cell full'},[el('i',{text:'★'}),el('span',{text:c.book.title})])
        :el('div',{'class':'cell',text:c.need?c.need+T('ページ以上','ページ いじょう'):T('なんでも','なんでも いいよ')});
    })),
    el('div',{'class':'card stat',text:'ビンゴ '+lineCount(card)+T('列','れつ')+(r.full?T('／うめたカード ','／うめた カード ')+r.full+'まい':'')}),
    card.some(function(c){return c.need})?el('p',{text:T('仮の「32ページ」のままの本は、数字のあるマスには入らないよ。','「32ページ」を ためしに いれた ほんは、すうじの ある マスには はいらないよ。')}):null,
    btn(T('本棚にもどる','ほんだなに もどる'),home,'sub')]);
}
/* 全部うめたカードは、本棚の壁にかざる。おすと中の本が見られる */
function trophies(books){
  var r=bingo(books);
  if(!r.full)return null;
  return el('div',{'class':'trophies'},r.cards.slice(0,r.full).map(function(card,k){
    return el('button',{type:'button','class':'trophy','aria-label':T('ビンゴカード ','ビンゴ カード ')+(k+1)+T('まい目','まいめ'),on:function(){trophy(card,k)}},[
      el('span',{'class':'mini9'},card.map(function(){return el('i',{text:'★'})})),el('small',{text:(k+1)+T('まい目','まいめ')})]);
  }));
}
function trophy(card,k){
  show([el('h2',{text:T('かざったビンゴカード ','かざった ビンゴ カード ')+(k+1)+T('まい目','まいめ')}),
    el('div',{'class':'bingo'},card.map(function(c){return el('div',{'class':'cell full'},[el('i',{text:'★'}),el('span',{text:c.book.title})])})),
    btn(T('本棚にもどる','ほんだなに もどる'),home,'sub')]);
}
function cheer(full){
  var stars=el('div',{'class':'stars'},[0,1,2,3,4].map(function(i){return el('span',{style:'animation-delay:'+(i*.3)+'s',text:'✦'})}));
  show([el('div',{'class':'card cheer'},[stars,el('b',{text:full?T('ぜんぶうまった！','ぜんぶ うまった！'):'ビンゴ！'}),
      el('div',{text:full?T('カードを本棚にかざったよ。次のカードに進もう。','カードを ほんだなに かざったよ。つぎの カードに すすもう。'):T('1列そろったよ。','1れつ そろったよ。')}),stars.cloneNode(true)]),
    btn(T('ビンゴカードを見る','ビンゴ カードを みる'),bingoScreen),btn(T('本棚にもどる','ほんだなに もどる'),home,'sub')]);
}

/* ---------- みんなの本 ---------- */
function localEveryone(){
  var map={};
  Object.keys(data.books).forEach(function(i){
    var b=data.books[i];if(b.deleted||b.status!=='done')return;
    var x=map[keyOf(b)]||(map[keyOf(b)]={isbn:b.isbn,title:b.title,author:b.author,pages:b.pages,g:b.flag==='g',r:{},s:{},o:{},feel:[0,0,0,0]});
    x.r[b.no]=1;if(b.rec)x.s[b.no]=1;if(b.rec||b.fun>=3)x.o[b.no]=1;if(b.fun)x.feel[b.fun-1]++;
  });
  return Object.keys(map).map(function(k){var x=map[k];x.readers=Object.keys(x.r).length;x.stars=Object.keys(x.s).length;x.good=Object.keys(x.o).length;return x});
}
function everyone(){
  var tab=0,list=null,failed=false;
  var search=el('input',{maxlength:'50',placeholder:T('題名でさがす','だいめいで さがす')}),box=el('div',{});
  var t0=btn(T('みんなが読んだ本','みんなが よんだ ほん'),function(){tab=0;draw()},'tab'),t1=btn(T('おすすめの本','おすすめの ほん'),function(){tab=1;draw()},'sub tab');
  function draw(){
    t0.className=tab?'sub tab':'tab';t1.className=tab?'tab':'sub tab';
    box.textContent='';
    if(!list){box.appendChild(el('p',{text:failed?T('読みこめませんでした。もう一度開いてね。','よみこめませんでした。もういちど ひらいてね。'):T('読みこみ中…','よみこみ ちゅう…')}));return}
    var q=norm(search.value),hit=list.filter(function(x){return (!tab||x.good)&&norm(x.title).indexOf(q)>=0})
      .sort(function(a,b){return tab?(b.stars-a.stars||b.good-a.good||b.readers-a.readers):b.readers-a.readers});
    if(!hit.length)box.appendChild(el('p',{text:T('まだないよ。','まだ ないよ。')}));
    hit.slice(0,60).forEach(function(x){
      var colors=x.feel.map(function(n,i){return n?el('span',{},[el('i',{'class':'dot',style:'background:'+FEEL[i][0]}),funName(i)+' ']):null});
      box.appendChild(el('div',{'class':'card'},[el('b',{text:x.title}),el('div',{text:x.author||''}),
        el('div',{text:x.readers+T('人が読んだ','にんが よんだ')+(x.stars?'　★'+x.stars:'')+'　'+x.pages+'ページ'}),
        tab?el('div',{},colors):null,
        btn(T('この本を読む','この ほんを よむ'),function(){pick(x)},'sub')]));
    });
  }
  function pick(x){
    var now=mine(data.no).filter(function(b){return b.status==='reading'&&keyOf(b)===keyOf(x)})[0];
    if(now){bookMenu(now);return}
    show([el('div',{'class':'card'},[el('b',{text:x.title}),el('div',{text:x.author||''}),el('div',{text:x.pages+'ページ'})]),
      btn(T('この本を読みはじめる','この ほんを よみはじめる'),function(){newBook({isbn:x.isbn,title:x.title,author:x.author,pages:x.pages,flag:x.g?'g':''});home()}),
      btn('やめる',everyone,'sub')]);
  }
  search.oninput=draw;
  show([el('h2',{text:T('みんなの本','みんなの ほん')}),el('div',{'class':'row'},[t0,t1]),search,box,btn(T('本棚にもどる','ほんだなに もどる'),home,'sub')]);
  if(API)api({action:'everyone'}).then(function(j){list=j.books||[]}).catch(function(){failed=true}).then(function(){if(box.isConnected)draw()});
  else list=localEveryone();
  draw();
}

/* ---------- 本の操作 ---------- */
function bookMenu(b){
  var info=md(b.start)+'から'+(b.end?md(b.end)+'まで・'+days(b.start,b.end)+T('日間','にちかん'):'・'+days(b.start,today())+T('日目','にちめ'));
  var head=el('div',{'class':'card'},[el('b',{text:b.title}),el('div',{text:b.author||''}),el('div',{text:info+'・'+b.pages+'ページ'}),
    b.status==='stopped'?el('div',{text:b.readPages+T('ページまで読んだ','ページまで よんだ')}):null,
    b.fun?el('div',{text:T('気持ち：','きもち：')+funName(b.fun-1)}):null,b.rec?el('div',{text:T('★ 友だちにしょうかいしたい','★ ともだちに しょうかい したい')}):null,
    b.comment?el('div',{text:starterName(b.starter)+(b.starter?'、':'')+b.comment}):null]);
  var nodes=[head];
  if(b.status==='reading'){
    nodes.push(btn(T('読み終わった！','よみおわった！'),function(){review(b,'done')}),btn(T('読み切れなかった','よみきれなかった'),function(){stopped(b)},'sub'));
  }else{
    nodes.push(btn(T('感想をかく・なおす','かんそうを かく・なおす'),function(){review(b,b.status)},'sub'),
      btn(T('もう一度つづきを読む','もういちど つづきを よむ'),function(){b.status='reading';b.end='';put(b);home()},'sub'));
  }
  nodes.push(btn(T('本棚にもどる','ほんだなに もどる'),home,'sub'),btn(T('まちがえたので消す','まちがえたので けす'),function(){
    show([el('div',{'class':'card',text:'「'+b.title+T('」を消しますか？','」を けしますか？')}),btn(T('消す','けす'),function(){b.deleted=true;put(b);home()},'sub'),btn(T('消さない','けさない'),function(){bookMenu(b)})]);
  },'link'));
  show(nodes);
}
function stopped(b){
  var inp=el('input',{inputmode:'numeric',id:'rp',value:b.readPages||''}),msg=el('p',{});
  show([el('h2',{text:T('何ページまで読んだ？','なんページまで よんだ？')}),el('p',{text:T('読んだ分も、本棚につみあがるよ。','よんだ ぶんも、ほんだなに つみあがるよ。')}),inp,msg,
    btn(T('これで記録する','これで きろくする'),function(){
      var n=Math.floor(Number(inp.value));
      if(!(n>=0&&n<=Number(b.pages))){msg.textContent='0〜'+b.pages+T('の数字を入れてね。','の すうじを いれてね。');return}
      b.readPages=n;review(b,'stopped');
    }),btn('もどる',function(){bookMenu(b)},'sub')]);
}
function chips(list,value,onPick){
  var box=el('div',{'class':'chips'});
  list.forEach(function(t,i){var x=btn(starterName(t),function(){
    var on=x.className!=='on';Array.prototype.forEach.call(box.children,function(c){c.className=''});x.className=on?'on':'';onPick(on?i+1:0)},value===i+1?'on':'');
    box.appendChild(x)});
  return box;
}
function review(b,next){
  var fun=b.fun||0,rec=b.rec?1:0,st=STARTERS.indexOf(b.starter)+1;
  var ta=el('textarea',{rows:'2',maxlength:'100',placeholder:T('ひとこと（書かなくてもOK）','ひとこと（かかなくても OK）')});ta.value=b.comment||'';
  var faces=el('div',{'class':'faces'});
  [2,1,0,3].forEach(function(i){
    var x=el('button',{type:'button',text:funName(i),style:'background:'+FEEL[i][0]+';color:'+FEEL[i][1],'class':fun===i+1?'on':'',on:function(){
      fun=fun===i+1?0:i+1;Array.prototype.forEach.call(faces.children,function(c){c.className=''});if(fun)x.className='on'}});
    faces.appendChild(x);
  });
  var star=btn('',function(){rec=rec?0:1;mark()},'sub');
  function mark(){star.textContent=(rec?'★':'☆')+T(' 友だちにしょうかいしたい',' ともだちに しょうかい したい');star.className=rec?'':'sub'}
  mark();
  function finish(){
    var before=bingo(mine(b.no));
    b.status=next;if(!b.end)b.end=today();
    b.fun=fun;b.rec=rec;b.comment=ta.value.trim();b.starter=b.comment&&st?STARTERS[st-1]:'';
    put(b);
    var after=bingo(mine(b.no));
    if(after.full>before.full)cheer(true);else if(after.lines>before.lines)cheer(false);else home();
  }
  show([el('h2',{text:next==='done'?T('読み終わったね！','よみおわったね！'):T('ここまで読んだね','ここまで よんだね')}),
    el('label',{'class':'h',text:T('どんな気持ち？（色が本につくよ）','どんな きもち？（いろが ほんに つくよ）')}),faces,star,
    el('label',{'class':'h',text:T('書き出し（えらんでもえらばなくてもOK）','かきだし（えらんでも えらばなくても OK）')}),chips(STARTERS,st,function(v){st=v}),
    ta,btn(T('本棚に入れる','ほんだなに いれる'),finish),btn('もどる',function(){bookMenu(b)},'sub')]);
}

/* ---------- 本のとうろく（バーコード） ---------- */
function isIsbn(s){if(!/^97[89]\d{10}$/.test(s))return false;var t=0;for(var i=0;i<13;i++)t+=Number(s[i])*(i%2?3:1);return t%10===0}
function decode(src,x,y,w,h,max){
  var k=Math.min(1,max/w),cv=document.createElement('canvas');
  cv.width=Math.max(1,Math.round(w*k));cv.height=Math.max(1,Math.round(h*k));
  cv.getContext('2d').drawImage(src,x,y,w,h,0,0,cv.width,cv.height);
  try{
    var m=new Map();m.set(ZXing.DecodeHintType.POSSIBLE_FORMATS,[ZXing.BarcodeFormat.EAN_13]);m.set(ZXing.DecodeHintType.TRY_HARDER,true);
    var bmp=new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(cv)));
    var c=new ZXing.MultiFormatReader().decode(bmp,m).getText();
    return isIsbn(c)?c:null;
  }catch(e){return null}
}
var stream=null,timer=null,run=0;
function stopCam(){run++;clearTimeout(timer);if(stream){stream.getTracks().forEach(function(t){t.stop()});stream=null}}
function scan(v,id){
  if(id!==run)return;
  var vw=v.videoWidth,vh=v.videoHeight;
  if(vw&&vh){
    var w=Math.min(vw,vh*4/3),h=w*3/4,x=(vw-w)/2,y=(vh-h)/2,fx=x+w*.08,fy=y+h*.30,fw=w*.84,fh=h*.40;
    var areas=[[fx,fy,fw,fh*.55],[fx,fy,fw,fh],[fx,fy+fh*.45,fw,fh*.55],[x,y,w,h*.5],[x,y+h*.2,w,h*.35]];
    for(var i=0;i<areas.length;i++){var c=decode(v,areas[i][0],areas[i][1],areas[i][2],areas[i][3],1200);if(c){lookup(c);return}}
  }
  timer=setTimeout(function(){scan(v,id)},200);
}
function addBook(){
  var msg=el('p',{}),video=el('video',{playsinline:'',autoplay:''});video.muted=true;
  var cam=el('div',{hidden:''},[el('div',{'class':'view'},[video,el('div',{'class':'frame'})]),el('p',{text:T('赤いわくに、978からはじまる方を入れてね。','あかい わくに、978から はじまる ほうを いれてね。')})]);
  var file=el('input',{type:'file',accept:'image/*',capture:'environment',hidden:''});
  file.onchange=function(){
    var f=file.files[0];file.value='';if(!f)return;stopCam();
    var url=URL.createObjectURL(f),img=new Image();
    img.onload=function(){
      var found=null,areas=[[0,0,1,1],[.1,.2,.8,.6],[.2,.3,.6,.4],[0,0,1,.55],[0,.45,1,.55]];
      [1600,1000].forEach(function(w){areas.forEach(function(a){if(!found)found=decode(img,img.width*a[0],img.height*a[1],img.width*a[2],img.height*a[3],w)})});
      URL.revokeObjectURL(url);
      if(found)lookup(found);else msg.textContent=T('読めませんでした。978の方を大きくうつしてね。','よめませんでした。978の ほうを おおきく うつしてね。');
    };
    img.onerror=function(){msg.textContent=T('写真がひらけませんでした。','しゃしんが ひらけませんでした。')};
    img.src=url;
  };
  var num=el('input',{inputmode:'numeric',maxlength:'17',placeholder:'978…'});
  var camBtn=btn(T('カメラでバーコードを読む','カメラで バーコードを よむ'),function(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){msg.textContent=T('ここではカメラが使えません。下の方法でためしてね。','ここでは カメラが つかえません。したの やりかたで ためしてね。');return}
    stopCam();var id=run;cam.hidden=false;camBtn.hidden=true;
    navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}}}).then(function(s){
      if(id!==run){s.getTracks().forEach(function(t){t.stop()});return}
      stream=s;video.srcObject=s;return video.play().then(function(){scan(video,id)});
    }).catch(function(){if(id!==run)return;stopCam();cam.hidden=true;camBtn.hidden=false;msg.textContent=T('カメラがひらけませんでした。下の方法でためしてね。','カメラが ひらけませんでした。したの やりかたで ためしてね。')});
  });
  show([el('h2',{text:T('読む本をとうろくする','よむ ほんを とうろくする')}),camBtn,cam,msg,
    el('label',{'class':'btn sub'},[T('写真をとって読む','しゃしんを とって よむ'),file]),
    el('label',{'class':'h',text:T('番号を打つ（13けた）','ばんごうを うつ（13けた）')}),num,
    btn(T('この番号でしらべる','この ばんごうで しらべる'),function(){var c=num.value.replace(/\D/g,'');if(isIsbn(c))lookup(c);else msg.textContent=T('13けたの数字をたしかめてね。','13けたの すうじを たしかめてね。')},'sub'),
    btn(T('バーコードがない本','バーコードが ない ほん'),function(){form('')},'sub'),
    btn(T('本棚にもどる','ほんだなに もどる'),home,'link')]);
}
function getText(url){
  var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort()},8000);
  return fetch(url,{signal:ctl.signal}).then(function(r){if(!r.ok)throw new Error(r.status);return r.text()}).finally(function(){clearTimeout(tm)});
}
function lookup(code){
  stopCam();
  var f=form(code),id=run;
  function fill(inp,v){if(v&&!inp.value)inp.value=v}
  var shared=sharedPages(code);
  function ndl(again){
    return getText('https://ndlsearch.ndl.go.jp/api/opensearch?isbn='+code).then(function(x){
      var items=Array.prototype.slice.call(new DOMParser().parseFromString(x,'application/xml').getElementsByTagName('item'));
      if(!items.length)return;
      function g(it,n){var e=it.getElementsByTagName(n)[0];return e?e.textContent.trim():''}
      var it=items.filter(function(i){return g(i,'dc:extent')})[0]||items[0];
      fill(f.title,g(it,'dc:title')||g(it,'title'));fill(f.author,clean(g(it,'author')||g(it,'dc:creator')));
      var m=g(it,'dc:extent').match(/(\d+)\s*(p|ページ|頁)/);fill(f.pages,m?m[1]:'');
    }).catch(function(){
      if(!again&&id===run)return new Promise(function(ok){setTimeout(ok,3000)}).then(function(){return ndl(true)});
    });
  }
  getText('https://api.openbd.jp/v1/get?isbn='+code).then(function(t){
    var d=JSON.parse(t)[0];if(d){fill(f.title,d.summary.title);fill(f.author,clean(d.summary.author))}
  }).catch(function(){}).then(function(){return ndl(false)}).then(function(){return shared}).then(function(h){
    if(h.fixed&&!f.state.typed)f.pages.value=String(h.pages);
    fill(f.pages,h.pages?String(h.pages):'');
    var guess=!f.pages.value;fill(f.pages,'32');if(guess)f.state.guess=true;
    f.msg.textContent=guess?(f.title.value?'':T('題名は本を見て入れてね。','だいめいは ほんを みて いれてね。'))+T('ページ数は、ためしに「32」を入れてあるよ。本とちがったら直してね。','ページすうは、ためしに「32」を いれてあるよ。ほんと ちがったら なおしてね。')
      :f.title.value?T('この本でいいかな？','この ほんで いいかな？'):T('出てこないところは、本を見て入れてね。','でてこない ところは、ほんを みて いれてね。');
  });
}
/* 同じ本に前に入れられたページ数。この端末になければ、スプレッドシートに聞く。fixed は先生が直した数 */
function sharedPages(code){
  var own=Object.keys(data.books).map(function(i){return data.books[i]})
    .filter(function(b){return b.isbn===code&&!b.deleted&&b.flag!=='g'&&Number(b.pages)!==32&&Number(b.pages)>0})
    .sort(function(a,b){return b.updated-a.updated})[0];
  var mineOnly={pages:own?Number(own.pages):0,fixed:false};
  if(!API)return Promise.resolve(mineOnly);
  var wait=new Promise(function(ok){setTimeout(function(){ok(null)},8000)});
  return Promise.race([api({action:'pages',isbn:code}),wait])
    .catch(function(){return null}).then(function(j){return j&&j.pages?{pages:Number(j.pages),fixed:!!j.fixed}:mineOnly});
}
/* 著者名についた生まれ年（,1977-）を取る */
function clean(a){return String(a||'').replace(/[,，]\s*\d{4}-(\d{4})?/g,'').trim()}
function form(code){
  var title=el('input',{id:'title',maxlength:'100'}),author=el('input',{id:'author',maxlength:'100'}),pages=el('input',{id:'pages',inputmode:'numeric',maxlength:'4'});
  var msg=el('p',{text:code?T('本をしらべています…','ほんを しらべています…'):T('本を見て入れてね。','ほんを みて いれてね。')});
  var past=code?null:el('div',{}),state={guess:false,typed:false,ok:0},ask=el('p',{});
  pages.oninput=function(){state.typed=true;state.guess=false;ask.textContent=''};
  show([msg,past,el('label',{'class':'h',text:T('題名','だいめい')}),title,el('label',{'class':'h',text:T('書いた人','かいた ひと')}),author,
    el('label',{'class':'h',text:T('ページ数（本のさいごの方を見てね）','ページすう（ほんの さいごの ほうを みてね）')}),pages,
    btn(T('ページ数が分からない（32ページにする）','ページすうが わからない（32ページに する）'),function(){pages.value='32';state.guess=true;state.typed=false;msg.textContent=T('32ページにしたよ。','32ページに したよ。')},'sub'),
    ask,btn(T('この本を読みはじめる','この ほんを よみはじめる'),function(){
      var p=Math.floor(Number(pages.value));
      if(!title.value.trim()){msg.textContent=T('題名を入れてね。','だいめいを いれてね。');return}
      if(!(p>=1&&p<=2000)){msg.textContent=T('ページ数を数字で入れてね。','ページすうを すうじで いれてね。');return}
      if(state.typed&&p>=100&&state.ok!==p){
        state.ok=p;
        ask.textContent=T('本の最後のページも '+p+' くらい？ よければ、もう一度おしてね。','ほんの さいごの ページも '+p+' くらい？ よければ、もういちど おしてね。');return;
      }
      newBook({isbn:code,title:title.value.trim(),author:author.value.trim(),pages:p,flag:state.guess&&p===32?'g':''});
      home();
    }),btn('やめる',home,'sub')]);
  if(past)suggest(past,title,author,pages,msg,state);
  return {title:title,author:author,pages:pages,msg:msg,state:state};
}
/* バーコードがない本：前に登録した本をタップで選べる。題名を打つとしぼれる */
function suggest(box,title,author,pages,msg,state){
  var own=Object.keys(data.books).map(function(i){return data.books[i]}).filter(function(b){return !b.isbn&&!b.deleted&&b.title})
    .sort(function(a,b){return b.updated-a.updated});
  var list=[];
  function add(books){var seen={};list=books.concat(list).filter(function(b){if(seen[b.title])return false;seen[b.title]=1;return true})}
  function draw(){
    var q=norm(title.value),hit=list.filter(function(b){return norm(b.title).indexOf(q)>=0});
    box.textContent='';
    if(!hit.length)return;
    box.appendChild(el('label',{'class':'h',text:T('前に登録した本（あったら、おしてね）','まえに とうろくした ほん（あったら、おしてね）')}));
    box.appendChild(el('div',{'class':'chips'},hit.slice(0,12).map(function(b){return btn(b.title,function(){
      title.value=b.title;author.value=b.author||'';pages.value=b.pages;box.textContent='';state.typed=false;state.guess=b.g||b.flag==='g';msg.textContent=T('この本でいいかな？','この ほんで いいかな？');
    })})));
  }
  add(own);title.oninput=draw;draw();
  if(API)api({action:'books'}).then(function(j){add(j.books||[]);if(box.isConnected)draw()}).catch(function(){});
}

/* ---------- 先生 ---------- */
var teacherPw='';
function teacherLogin(){
  var pw=el('input',{type:'password',autocomplete:'off'}),msg=el('p',{text:API?'':'まだスプレッドシートにつながっていません。配布リンクから開いてください。'});
  $('who').hidden=true;
  show([el('h2',{text:'先生用'}),el('label',{'class':'h',text:'パスワード'}),pw,msg,
    btn('見る',function(){
      if(!API)return;
      msg.textContent='読みこみ中…';
      api({action:'teacher',pw:pw.value}).then(function(j){teacherPw=pw.value;teacher(j.records,CLS||'1')}).catch(function(e){msg.textContent='見られませんでした（'+e.message+'）'});
    }),btn('もどる',home,'sub')]);
}
function teacher(all,cls){
  var by={};all.forEach(function(b){if(!b.deleted&&b.cls===cls)(by[b.no]=by[b.no]||[]).push(b)});
  var tabs=el('div',{'class':'row'},['1','2','3','4','5','6'].map(function(c){return btn(c+'年',function(){teacher(all,c)},c===cls?'tab':'sub tab')}));
  var tb=el('table',{},[el('tr',{},['番','読了・ページ','いま読んでいる本','最後の記録'].map(function(t){return el('th',{text:t})}))]);
  var nos=Object.keys(by).map(Number),max=Math.max.apply(null,[0].concat(nos));
  for(var n=1;n<=max;n++)(function(n){
    var list=by[n]||[],last=list.reduce(function(m,b){var d=b.end>b.start?b.end:b.start;return d>m?d:m},'');
    var read=list.filter(function(b){return b.status==='reading'});
    var quiet=!last||days(last,today())>7;
    tb.appendChild(el('tr',quiet?{'class':'call'}:{},[
      el('td',{},[btn(String(n),function(){detail(n,list,all,cls)},'sub mini')]),
      el('td',{text:list.filter(function(b){return b.status==='done'}).length+'さつ・'+list.reduce(function(t,b){return t+got(b)},0)+'ページ'}),
      el('td',{text:read.map(function(b){return b.title+'（'+days(b.start,today())+'日目）'}).join('、')||'―'}),
      el('td',{text:last?md(last):'まだ'})]));
  })(n);
  show([el('h2',{text:'みんなの読書'}),tabs,el('p',{text:max?'色のついた行は、1週間記録がない子です。番号をタップすると本と感想が見られます。':cls+'年は、まだ記録がありません。'}),max?tb:null,btn('とじる',home,'sub')]);
}
function detail(n,list,all,cls){
  var nodes=[el('h2',{text:cls+'年 '+n+'番の本'}),btn('一覧にもどる',function(){teacher(all,cls)},'sub')];
  list.slice().sort(function(a,b){return a.start<b.start?1:-1}).forEach(function(b){
    var st=b.status==='done'?'読み切った':b.status==='stopped'?b.readPages+'ページまで':'読んでいる';
    nodes.push(el('div',{'class':'card'},[el('b',{text:b.title}),
      el('div',{text:st+'／'+md(b.start)+'〜'+(b.end?md(b.end)+'（'+days(b.start,b.end)+'日間）':'')+'／'+b.pages+'ページ'}),
      b.fun||b.rec?el('div',{text:[b.fun?'気持ち：'+FUN[b.fun-1]:'',b.rec?'★ しょうかいしたい':''].filter(Boolean).join('　')}):null,
      b.comment?el('div',{text:'「'+(b.starter?b.starter+'、':'')+b.comment+'」'}):null,
      b.flag?el('div',{text:b.flag==='g'?'ページ数は仮の32です':'ページ数は先生が直しました'}):null,
      btn('ページ数を直す',function(){fixPages(b,n,all,cls)},'sub mini')]));
  });
  if(!list.length)nodes.push(el('p',{text:'まだ記録がありません。'}));
  show(nodes);
}

function fixPages(b,n,all,cls){
  var back=function(records){detail(n,records.filter(function(x){return !x.deleted&&x.cls===cls&&x.no===n}),records,cls)};
  var inp=el('input',{inputmode:'numeric',maxlength:'4',value:b.pages}),msg=el('p',{}),busy=false;
  show([el('h2',{text:'「'+b.title+'」のページ数を直す'}),el('p',{text:'この本の記録がみんな、この数になります。'}),inp,msg,
    btn('この数にする',function(){
      var p=Number(inp.value);
      if(!(p>=1&&p<=2000&&p===Math.floor(p))){msg.textContent='1〜2000の数字を入れてください。';return}
      if(busy)return;busy=true;msg.textContent='直しています…';
      api({action:'fix',pw:teacherPw,isbn:b.isbn,title:b.title,pages:p}).then(function(j){back(j.records)})
        .catch(function(e){busy=false;msg.textContent='直せませんでした（'+e.message+'）'});
    }),btn('もどる',function(){back(all)},'sub')]);
}

$('who').onclick=pickNo;
setTitle();home();sync();
})();
