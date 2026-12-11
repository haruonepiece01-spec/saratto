(function(){
'use strict';
var COLORS=['#2f7d57','#c2553f','#3a6ea5','#8a5fa8','#b7791f','#27808a','#a84468','#5d6b2f'];
var STARTERS=['いちばん心にのこったのは','おもしろかったのは','びっくりしたのは','もし自分だったら','はじめて知ったのは'];
var FUN=['まあまあ','おもしろい','さいこう'],REC=['少し','おすすめ','ぜったい読んで'];
var $=function(i){return document.getElementById(i)};

/* 配布リンクの # のあと：s=ウェブアプリのID、k=学級のかぎ */
var q=new URLSearchParams(location.hash.slice(1));
var API=q.get('s')?'https://script.google.com/macros/s/'+encodeURIComponent(q.get('s'))+'/exec':'';
var KEY=q.get('k')||'';
var CLS=/^[1-6]$/.test(q.get('c'))?q.get('c'):'';
var STORE='dokusho.v1.'+KEY+'.'+CLS;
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
function color(b){var t=0;String(b.id).split('').forEach(function(c){t+=c.charCodeAt(0)});return COLORS[t%COLORS.length]}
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
  if(!API){status('おためし中（この端末だけに保存）');return}
  if(!CLS){status('配布リンクから開き直してください');return}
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
  })},Promise.resolve()).then(function(){status('保存できました');if(changed&&$('home'))home()})
  .catch(function(){status('まだ送れていません（あとで自動で送ります）')})
  .then(function(){syncing=false;if(again){again=false;sync()}});
}
window.addEventListener('online',sync);

/* ---------- 出席番号 ---------- */
function pickNo(){
  $('who').hidden=true;
  var grid=el('div',{'class':'nums'});
  for(var i=1;i<=40;i++)(function(n){grid.appendChild(btn(String(n),function(){data.no=n;save();home();sync()},'sub'))})(i);
  show([el('h2',{text:'出席番号をえらぼう'}),grid,btn('先生',teacherLogin,'link')]);
}

/* ---------- 本棚 ---------- */
var side=false;
function home(){
  if(!data.no){pickNo();return}
  $('who').hidden=false;$('who').textContent=(CLS?CLS+'年 ':'')+data.no+'番';
  var books=mine(data.no),reading=books.filter(function(b){return b.status==='reading'}),shelf=books.filter(function(b){return b.status!=='reading'});
  var total=shelf.reduce(function(t,b){return t+got(b)},0);
  var done=shelf.filter(function(b){return b.status==='done'}).length;
  var nodes=[el('div',{id:'home'}),btn('＋ 読む本をとうろくする',addBook)];
  if(reading.length){
    nodes.push(el('h2',{text:'いま読んでいる本（タップして記録）'}));
    reading.forEach(function(b){
      var x=el('button',{type:'button','class':'reading sub',on:function(){bookMenu(b)}},[
        el('i',{style:'background:'+color(b)}),el('span',{},[b.title,el('small',{text:md(b.start)+'から・'+days(b.start,today())+'日目'})])]);
      nodes.push(x);
    });
  }
  nodes.push(el('div',{'class':'card stat'},[el('div',{},[side?'ならべた長さ':'つみあげた高さ',el('b',{text:cm(total)}),'cm']),
    el('div',{text:'読み切った本 '+done+'さつ ／ '+total+'ページ'})]));
  var up=btn('たてにつむ',function(){side=false;home()},side?'sub':''),yoko=btn('よこにならべる',function(){side=true;home()},side?'':'sub');
  nodes.push(el('div',{'class':'row'},[up,yoko]));
  nodes=nodes.concat(side?shelves(shelf):[stack(shelf)]);
  show(nodes);
}
function spine(b,style){
  return el('button',{type:'button','class':'book',style:'background:'+color(b)+';'+style+(b.status==='stopped'?';opacity:.65':''),text:b.title,'aria-label':b.title,on:function(){bookMenu(b)}});
}
function stack(list){
  var s=el('div',{id:'stack'});
  if(!list.length)s.appendChild(el('div',{'class':'empty',text:'読み終わった本が、ここにつみあがるよ'}));
  list.forEach(function(b,i){
    var h=Math.round(Math.max(30,Math.min(110,24+got(b)*0.18)));
    s.appendChild(spine(b,'height:'+h+'px;width:'+(70+(i*37%5)*5)+'%'));
  });
  return s;
}
/* よこならび：1だん30cm（3000ページ）。うまったら次のだんへ */
function shelves(list){
  var rows=[[]],used=0,w=($('screen').clientWidth||340)-14,x=0;
  list.forEach(function(b){
    var t=Math.round(Math.max(30,Math.min(70,22+got(b)*0.1)));
    if(x+t+2>w){rows.push([]);x=0}
    x+=t+2;rows[rows.length-1].push(spine(b,'width:'+t+'px;height:'+(130+(String(b.id).charCodeAt(String(b.id).length-1)%4)*12)+'px'));
  });
  var out=rows.map(function(r){return el('div',{'class':'shelf'},r.length?r:[el('div',{'class':'empty',text:'本棚をうめていこう'})])});
  out.unshift(el('div',{'class':'stat',text:'本棚 '+rows.length+'だん目'}));
  return out;
}

/* ---------- 本の操作 ---------- */
function bookMenu(b){
  var info=md(b.start)+'から'+(b.end?md(b.end)+'まで・'+days(b.start,b.end)+'日間':'・'+days(b.start,today())+'日目');
  var head=el('div',{'class':'card'},[el('b',{text:b.title}),el('div',{text:b.author||''}),el('div',{text:info+'・'+b.pages+'ページ'}),
    b.status==='stopped'?el('div',{text:b.readPages+'ページまで読んだ'}):null,
    b.fun?el('div',{text:'おもしろさ：'+FUN[b.fun-1]}):null,b.rec?el('div',{text:'おすすめ度：'+REC[b.rec-1]}):null,
    b.comment?el('div',{text:b.starter+(b.starter?'、':'')+b.comment}):null]);
  var nodes=[head];
  if(b.status==='reading'){
    nodes.push(btn('読み終わった！',function(){review(b,'done')}),btn('読み切れなかった',function(){stopped(b)},'sub'));
  }else{
    nodes.push(btn('感想をかく・なおす',function(){review(b,b.status)},'sub'),
      btn('もう一度つづきを読む',function(){b.status='reading';b.end='';put(b);home()},'sub'));
  }
  nodes.push(btn('本棚にもどる',home,'sub'),btn('まちがえたので消す',function(){
    show([el('div',{'class':'card',text:'「'+b.title+'」を消しますか？'}),btn('消す',function(){b.deleted=true;put(b);home()},'sub'),btn('消さない',function(){bookMenu(b)})]);
  },'link'));
  show(nodes);
}
function stopped(b){
  var inp=el('input',{inputmode:'numeric',id:'rp',value:b.readPages||''}),msg=el('p',{});
  show([el('h2',{text:'何ページまで読んだ？'}),el('p',{text:'読んだ分も、本棚につみあがるよ。'}),inp,msg,
    btn('これで記録する',function(){
      var n=Math.floor(Number(inp.value));
      if(!(n>=0&&n<=Number(b.pages))){msg.textContent='0〜'+b.pages+'の数字を入れてね。';return}
      b.readPages=n;review(b,'stopped');
    }),btn('もどる',function(){bookMenu(b)},'sub')]);
}
function chips(list,value,onPick){
  var box=el('div',{'class':'chips'});
  list.forEach(function(t,i){var x=btn(t,function(){
    var on=x.className!=='on';Array.prototype.forEach.call(box.children,function(c){c.className=''});x.className=on?'on':'';onPick(on?i+1:0)},value===i+1?'on':'');
    box.appendChild(x)});
  return box;
}
function review(b,next){
  var fun=b.fun||0,rec=b.rec||0,st=STARTERS.indexOf(b.starter)+1;
  var ta=el('textarea',{rows:'2',maxlength:'100',placeholder:'ひとこと（書かなくてもOK）'});ta.value=b.comment||'';
  function finish(){
    b.status=next;if(!b.end)b.end=today();
    b.fun=fun;b.rec=rec;b.comment=ta.value.trim();b.starter=b.comment&&st?STARTERS[st-1]:'';
    put(b);home();
  }
  show([el('h2',{text:next==='done'?'読み終わったね！':'ここまで読んだね'}),
    el('label',{'class':'h',text:'おもしろさ'}),chips(FUN,fun,function(v){fun=v}),
    el('label',{'class':'h',text:'友だちにおすすめしたい？'}),chips(REC,rec,function(v){rec=v}),
    el('label',{'class':'h',text:'書き出し（えらんでもえらばなくてもOK）'}),chips(STARTERS,st,function(v){st=v}),
    ta,btn('本棚に入れる',finish),btn('もどる',function(){bookMenu(b)},'sub')]);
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
  var cam=el('div',{hidden:''},[el('div',{'class':'view'},[video,el('div',{'class':'frame'})]),el('p',{text:'赤いわくに、978からはじまる方を入れてね。'})]);
  var file=el('input',{type:'file',accept:'image/*',capture:'environment',hidden:''});
  file.onchange=function(){
    var f=file.files[0];file.value='';if(!f)return;stopCam();
    var url=URL.createObjectURL(f),img=new Image();
    img.onload=function(){
      var found=null,areas=[[0,0,1,1],[.1,.2,.8,.6],[.2,.3,.6,.4],[0,0,1,.55],[0,.45,1,.55]];
      [1600,1000].forEach(function(w){areas.forEach(function(a){if(!found)found=decode(img,img.width*a[0],img.height*a[1],img.width*a[2],img.height*a[3],w)})});
      URL.revokeObjectURL(url);
      if(found)lookup(found);else msg.textContent='読めませんでした。978の方を大きくうつしてね。';
    };
    img.onerror=function(){msg.textContent='写真がひらけませんでした。'};
    img.src=url;
  };
  var num=el('input',{inputmode:'numeric',maxlength:'17',placeholder:'978…'});
  var camBtn=btn('カメラでバーコードを読む',function(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){msg.textContent='ここではカメラが使えません。下の方法でためしてね。';return}
    stopCam();var id=run;cam.hidden=false;camBtn.hidden=true;
    navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}}}).then(function(s){
      if(id!==run){s.getTracks().forEach(function(t){t.stop()});return}
      stream=s;video.srcObject=s;return video.play().then(function(){scan(video,id)});
    }).catch(function(){if(id!==run)return;stopCam();cam.hidden=true;camBtn.hidden=false;msg.textContent='カメラがひらけませんでした。下の方法でためしてね。'});
  });
  show([el('h2',{text:'読む本をとうろくする'}),camBtn,cam,msg,
    el('label',{'class':'btn sub'},['写真をとって読む',file]),
    el('label',{'class':'h',text:'番号を打つ（13けた）'}),num,
    btn('この番号でしらべる',function(){var c=num.value.replace(/\D/g,'');if(isIsbn(c))lookup(c);else msg.textContent='13けたの数字をたしかめてね。'},'sub'),
    btn('バーコードがない本',function(){form('')},'sub'),
    btn('本棚にもどる',home,'link')]);
}
function getText(url){
  var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort()},8000);
  return fetch(url,{signal:ctl.signal}).then(function(r){if(!r.ok)throw new Error(r.status);return r.text()}).finally(function(){clearTimeout(tm)});
}
function lookup(code){
  stopCam();
  var f=form(code),id=run;
  function fill(inp,v){if(v&&!inp.value)inp.value=v}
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
  }).catch(function(){}).then(function(){return ndl(false)}).then(function(){
    f.msg.textContent=f.title.value&&f.pages.value?'この本でいいかな？':'出てこないところは、本を見て入れてね。';
  });
}
/* 著者名についた生まれ年（,1977-）を取る */
function clean(a){return String(a||'').replace(/[,，]\s*\d{4}-(\d{4})?/g,'').trim()}
function form(code){
  var title=el('input',{id:'title',maxlength:'100'}),author=el('input',{id:'author',maxlength:'100'}),pages=el('input',{id:'pages',inputmode:'numeric',maxlength:'4'});
  var msg=el('p',{text:code?'本をしらべています…':'本を見て入れてね。'});
  show([msg,el('label',{'class':'h',text:'題名'}),title,el('label',{'class':'h',text:'書いた人'}),author,
    el('label',{'class':'h',text:'ページ数（本のさいごの方を見てね）'}),pages,
    btn('ページ数が分からない（32ページにする）',function(){pages.value='32';msg.textContent='32ページにしたよ。'},'sub'),
    btn('この本を読みはじめる',function(){
      var p=Math.floor(Number(pages.value));
      if(!title.value.trim()){msg.textContent='題名を入れてね。';return}
      if(!(p>=1&&p<=2000)){msg.textContent='ページ数を数字で入れてね。';return}
      put({cls:CLS,id:data.no+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),no:data.no,isbn:code,title:title.value.trim(),author:author.value.trim(),pages:p,
        status:'reading',start:today(),end:'',readPages:0,fun:0,rec:0,starter:'',comment:'',deleted:false});
      home();
    }),btn('やめる',home,'sub')]);
  return {title:title,author:author,pages:pages,msg:msg};
}

/* ---------- 先生 ---------- */
function teacherLogin(){
  var pw=el('input',{type:'password',autocomplete:'off'}),msg=el('p',{text:API?'':'まだスプレッドシートにつながっていません。配布リンクから開いてください。'});
  $('who').hidden=true;
  show([el('h2',{text:'先生用'}),el('label',{'class':'h',text:'パスワード'}),pw,msg,
    btn('見る',function(){
      if(!API)return;
      msg.textContent='読みこみ中…';
      api({action:'teacher',pw:pw.value}).then(function(j){teacher(j.records,CLS||'1')}).catch(function(e){msg.textContent='見られませんでした（'+e.message+'）'});
    }),btn('もどる',home,'sub')]);
}
function teacher(all,cls){
  var by={};all.forEach(function(b){if(!b.deleted&&b.cls===cls)(by[b.no]=by[b.no]||[]).push(b)});
  var tabs=el('div',{'class':'row'},['1','2','3','4','5','6'].map(function(c){return btn(c+'年',function(){teacher(all,c)},c===cls?'':'sub')}));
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
      b.fun||b.rec?el('div',{text:[b.fun?'おもしろさ：'+FUN[b.fun-1]:'',b.rec?'おすすめ度：'+REC[b.rec-1]:''].filter(Boolean).join('　')}):null,
      b.comment?el('div',{text:'「'+(b.starter?b.starter+'、':'')+b.comment+'」'}):null]));
  });
  if(!list.length)nodes.push(el('p',{text:'まだ記録がありません。'}));
  show(nodes);
}

$('who').onclick=pickNo;
home();sync();
})();
