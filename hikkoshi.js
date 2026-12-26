/* 記録の引きつぎ（前の住所 haruonepiece01-spec.github.io → saratto-app.com）
   ・saratto-app.com で開いたときだけ動く。ほかの住所では何もしない
   ・各アプリの <head> で読みこむ（アプリが記録を読む前に、とりこみを終えるため）
   ・記録は # のうしろに入れて運ぶので、サーバーには送られない
   ・前の住所の記録は消さない（写すだけ） */
(function(){
  "use strict";
  var NEW = "https://saratto-app.com", OLD = "https://haruonepiece01-spec.github.io/saratto-tobibako/hikkoshi.html";
  if (location.origin !== NEW || window.top !== window) return;
  var DONE = "hikkoshi_done", ASK_UNTIL = Date.UTC(2027, 3, 30);
  // 前の住所のページ（hikkoshi.html）と同じ決まり。ほかの名前の記録は受けとらない
  var OK = /^(saratto[-_](bunsho4|kotaeru|suukan|todofuken|denki|kake21|sakkyoku|hako|1000-kazu|ookinakazu1|history6|shikaku3|shosu3|tokei-1nen)|strata_quiz_record_v1$|shosu4e_|hs_rdraft$|hs_rside$|hako_(vid|me)$)/;
  var SIDE = /^hako_/;
  var L, S; try { L = localStorage; S = sessionStorage; L.getItem(DONE); } catch (e) { return; }
  var path = location.pathname;

  function mine(){ return Object.keys(L).filter(function(k){ return OK.test(k); }); }
  function go(part){ location.replace(OLD + "#n=" + S.getItem("hk_n") + "&i=" + part + "&p=" + encodeURIComponent(path)); }
  function start(before){
    var a = new Uint8Array(12); crypto.getRandomValues(a);
    S.setItem("hk_n", Array.prototype.map.call(a, function(b){ return ("0" + b.toString(16)).slice(-2); }).join(""));
    S.setItem("hk_before", JSON.stringify(before)); S.removeItem("hk_buf");
    location.href = OLD + "#n=" + S.getItem("hk_n") + "&i=0&p=" + encodeURIComponent(path);
  }
  function clean(){ ["hk_n", "hk_before", "hk_buf"].forEach(function(k){ S.removeItem(k); }); }
  function put(d, keys){
    var bad = 0;
    keys.forEach(function(k){ try { L.setItem(k, d[k]); } catch (e) { bad++; } });
    return bad;
  }
  function ready(f){ if (document.body) f(); else document.addEventListener("DOMContentLoaded", f); }

  function card(title, text, btns){
    ready(function(){
      var o = document.createElement("div");
      o.id = "hkCard"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", title);
      o.style.cssText = "position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(29,33,31,.45);font-family:'Hiragino Maru Gothic ProN','Noto Sans JP',system-ui,sans-serif";
      var c = document.createElement("div");
      c.style.cssText = "width:100%;max-width:420px;max-height:92vh;overflow:auto;background:#fff;color:#1D211F;border-radius:22px;padding:24px 20px 20px;box-shadow:0 16px 40px rgba(29,33,31,.25);text-align:center;line-height:1.7";
      var h = document.createElement("div"); h.textContent = title; h.style.cssText = "font-size:20px;font-weight:900;margin:0 0 8px";
      var p = document.createElement("div"); p.textContent = text; p.style.cssText = "font-size:15px;white-space:pre-line;margin:0 0 16px";
      c.appendChild(h); c.appendChild(p);
      btns.forEach(function(b, i){
        var x = document.createElement("button"); x.type = "button"; x.textContent = b[0];
        x.style.cssText = "display:block;width:100%;min-height:52px;margin:10px 0 0;padding:10px 14px;border-radius:14px;font:inherit;font-size:16px;font-weight:700;cursor:pointer;" + (i ? "background:#fff;color:#1D211F;border:2px solid #E6E2DA" : "background:#1E8A5E;color:#fff;border:0;box-shadow:0 4px 0 #156B48");
        x.addEventListener("click", function(){ o.remove(); if (b[1]) b[1](); });
        c.appendChild(x);
      });
      ["keydown", "pointerdown", "touchstart", "mousedown"].forEach(function(t){ o.addEventListener(t, function(e){ e.stopPropagation(); }); });
      o.appendChild(c); document.body.appendChild(o); c.querySelector("button").focus();
    });
  }
  function failed(){
    clean();
    card("うまく もってこられませんでした", "まえの きろくは きえていません。\nもういちど ためすか、先生に きいてください。", [["もういちど ためす", function(){ start(mine()); }], ["あとにする"]]);
  }
  function finish(d){
    var before = []; try { before = JSON.parse(S.getItem("hk_before")) || []; } catch (e) {}
    clean();
    var keys = Object.keys(d).filter(function(k){ return OK.test(k) && typeof d[k] === "string"; });
    var clash = keys.filter(function(k){ return before.indexOf(k) >= 0 && L.getItem(k) !== null && L.getItem(k) !== d[k]; });
    var real = clash.filter(function(k){ return !SIDE.test(k); });
    var bad = put(d, keys.filter(function(k){ return clash.indexOf(k) < 0; }));
    if (bad) return failed();
    L.setItem(DONE, "1");
    var n = keys.filter(function(k){ return !SIDE.test(k); }).length;
    if (real.length) return card("どちらの きろくを のこしますか？", "ここにも、まえのサイトにも、きろくが あります。", [
      ["いまの きろくを のこす"],
      ["まえの きろくに する", function(){ if (put(d, real)) failed(); else location.reload(); }]]);
    if (n) card("きろくを もってきました", "つづきから できます。", [["はじめる"]]);
    else card("まえの きろくは ありませんでした", "このまま つかえます。", [["はじめる"]]);
  }

  // 前の住所から もどってきたとき
  var m = location.hash.match(/^#hk=([0-9a-f]{24})\.(\d{1,3})\.(\d{1,3})\.([dpx])\.([A-Za-z0-9_-]*)$/);
  if (m) {
    history.replaceState(null, "", path + location.search);
    if (m[1] !== S.getItem("hk_n")) return;   // 自分で始めた引きつぎでなければ受けとらない
    if (m[4] === "x") return failed();
    var i = +m[2], N = +m[3], buf;
    try {
      buf = (i ? S.getItem("hk_buf") || "" : "") + m[5];
      if (i + 1 < N) { S.setItem("hk_buf", buf); go(i + 1); return; }
      var b = atob(buf.replace(/-/g, "+").replace(/_/g, "/")), u = new Uint8Array(b.length);
      for (var j = 0; j < b.length; j++) u[j] = b.charCodeAt(j);
      if (m[4] === "p") finish(JSON.parse(new TextDecoder().decode(u)));
      else new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text().then(function(t){
        finishLater(JSON.parse(t));   // 読みとりを待つ間にアプリが動きだすので、開き直してから書きこむ
      }).catch(failed);
    } catch (e) { failed(); }
    return;
  }
  function finishLater(d){ S.removeItem("hk_buf"); S.setItem("hk_ready", "1"); try { S.setItem("hk_data", JSON.stringify(d)); } catch (e) { S.removeItem("hk_ready"); S.removeItem("hk_data"); return finish(d); } location.reload(); }
  if (S.getItem("hk_ready")) {
    var t = S.getItem("hk_data"); S.removeItem("hk_ready"); S.removeItem("hk_data");
    try { finish(JSON.parse(t)); } catch (e) { failed(); }
    return;
  }
  // はじめて開いたとき（1台で1回だけ）／あとから「?hikkoshi=1」で
  var again = /[?&]hikkoshi=1/.test(location.search);
  if (again || (!L.getItem(DONE) && Date.now() < ASK_UNTIL)) {
    var had = mine();
    card("まえの きろくは ありますか？", "サイトの じゅうしょ（URL）が かわりました。\nまえに つかっていた人は、きろくを もってこられます。", [
      ["まえの きろくを もってくる", function(){ start(had); }],
      ["はじめて つかう", function(){ L.setItem(DONE, "1"); }]]);
  }
})();
