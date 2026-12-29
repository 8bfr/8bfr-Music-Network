// ═══════════════════════════════════════════════════════
// 8BFR GLOBAL PERKS CHECK
// ═══════════════════════════════════════════════════════
(function(){
  var OWNER_ID = 'cb556180-f032-4b21-9470-1d786f2664ab';
  var PERK_ROLES = ['owner','co-owner'];
  var ADMIN_ROLES = ['owner','co-owner','admin'];

  window._8bfr = {
    hasPerks: false,
    isOwner: false,
    isCoOwner: false,
    isAdmin: false,
    role: null,
    badges: [],
    userId: null,
    user: null,
    ready: null
  };

  window._8bfr.ready = new Promise(function(resolve){
    function check(){
      if(!window.supabase || !window.supabase.createClient){
        resolve(); return;
      }
      var db = window.supabase.createClient(
        'https://hbyoilmzlmqnapwodfxh.supabase.co',
        'sb_publishable_G3pWRcqE2Tgd6xFyWvG4eg_pcrf2r6y'
      );
      window._8bfrDb = db;
      // Session may not be restored yet on page load - retry a few times
      (async function(){
        var session=null;
        for(var t=0;t<8&&!session;t++){
          try{var res=await db.auth.getSession();session=res.data&&res.data.session;}catch(e){}
          if(!session)await new Promise(function(r){setTimeout(r,400);});
        }
        return {data:{session:session}};
      })().then(function(res){
        var session = res.data && res.data.session;
        if(!session || !session.user){ resolve(); return; }
        window._8bfr.user = session.user;
        window._8bfr.userId = session.user.id;

        db.from('profiles').select('role,badges').eq('user_id', session.user.id).single()
          .then(function(pr){
            if(pr.data){
              var role = pr.data.role || 'fan';
              var badges = pr.data.badges || [];
              window._8bfr.role = role;
              window._8bfr.badges = badges;
              window._8bfr.isOwner = (role === 'owner' || session.user.id === OWNER_ID);
              // Remove protection immediately if owner
              if(window._8bfr.isOwner){
                var ov=document.getElementById('_8bfr_protect_overlay');if(ov)ov.remove();
                var ps=document.getElementById('_8bfr_protect_style');if(ps)ps.remove();
              }
              window._8bfr.isCoOwner = (role === 'co-owner');
              window._8bfr.hasPerks = (PERK_ROLES.indexOf(role) !== -1 || session.user.id === OWNER_ID);
              window._8bfr.isAdmin = (ADMIN_ROLES.indexOf(role) !== -1 || session.user.id === OWNER_ID);
            }
            resolve();
          }).catch(function(){ resolve(); });
      }).catch(function(){ resolve(); });
    }

    if(document.readyState === 'loading'){
      document.addEventListener('DOMContentLoaded', check);
    } else {
      check();
    }
  });
})();


// ========== FEATURED ADS + BUTTONS (index.html only, with swipe) ==========
(function () {
  if (window._8bfrInlineCarousel) return;
  var track = document.getElementById("adTrack");
  if (!track) return;

  var SUPABASE_URL = "https://hbyoilmzlmqnapwodfxh.supabase.co";
  var SUPABASE_ANON_KEY = "sb_publishable_G3pWRcqE2Tgd6xFyWvG4eg_pcrf2r6y";

  var defaultAds = [
    { img: "assets/images/ad_banner_1.jpg", url: "ads.html#ad1" },
    { img: "assets/images/ad_banner_2.jpg", url: "ads.html#ad2" },
    { img: "assets/images/ad_banner_3.jpg", url: "ads.html#ad3" },
    { img: "assets/images/ad_banner_4.jpg", url: "ads.html#ad4" },
    { img: "assets/images/ad_banner_5.jpg", url: "ads.html#ad5" }
  ];

  var ads = defaultAds.slice();
  var prev = document.getElementById("adPrev");
  var next = document.getElementById("adNext");
  var pause = document.getElementById("adPause");
  var index = 0;
  var paused = false;
  var timer = null;

  function createSlide(i) {
    var data = ads[i];
    var a = document.createElement("a");
    a.className = "ad-slide";
    a.href = data.url || "#";
    a.target = "_blank";
    a.rel = "noopener";
    var img = new Image();
    img.src = data.img;
    img.alt = "Featured ad banner " + (i + 1);
    a.appendChild(img);
    return a;
  }

  function showSlide(nextIndex) {
    if (ads.length === 0) return;
    index = (nextIndex + ads.length) % ads.length;
    var oldSlide = track.querySelector(".ad-slide.show");
    var newSlide = createSlide(index);
    track.appendChild(newSlide);
    requestAnimationFrame(function() { newSlide.classList.add("show"); });
    if (oldSlide) { setTimeout(function() { oldSlide.remove(); }, 380); }
  }

  function schedule() {
    clearTimeout(timer);
    if (paused) return;
    timer = setTimeout(function() { showSlide(index + 1); schedule(); }, 5000);
  }

  if (prev) { prev.addEventListener("click", function() { if (!paused && pause) { paused = true; pause.textContent = "Play"; } showSlide(index - 1); }); }
  if (next) { next.addEventListener("click", function() { if (!paused && pause) { paused = true; pause.textContent = "Play"; } showSlide(index + 1); }); }
  if (pause) { pause.addEventListener("click", function() { paused = !paused; pause.textContent = paused ? "Play" : "Pause"; if (!paused) schedule(); else clearTimeout(timer); }); }

  var startX = 0; var deltaX = 0; var dragging = false;
  track.addEventListener("touchstart", function(e) { dragging = true; startX = e.touches[0].clientX; deltaX = 0; clearTimeout(timer); }, { passive: true });
  track.addEventListener("touchmove", function(e) { if (!dragging) return; deltaX = e.touches[0].clientX - startX; }, { passive: true });
  track.addEventListener("touchend", function() {
    if (!dragging) return; dragging = false;
    if (Math.abs(deltaX) > 40) { if (!paused && pause) { paused = true; pause.textContent = "Play"; } if (deltaX < 0) showSlide(index + 1); else showSlide(index - 1); }
    schedule();
  }, { passive: true });

  function loadFeaturedAds() {
    try {
      var client = null;
      if (window._8bfrSupabaseClient) { client = window._8bfrSupabaseClient; }
      else if (window.supabase && window.supabase.createClient) { client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY); }
      if (!client) { showSlide(0); schedule(); return; }
      var now = new Date().toISOString();
      client.from("ads").select("*").eq("status","approved").eq("approved",true).eq("ad_type","featured").gte("expires_at",now).order("created_at",{ascending:false})
        .then(function(res) {
          if (res.data && res.data.length > 0) {
            var liveAds = res.data.map(function(ad) { return { img: ad.image_url || "assets/images/ad_banner_1.jpg", url: ad.link_url || "all-ads.html" }; });
            if (liveAds.length < defaultAds.length) { for (var i = liveAds.length; i < defaultAds.length; i++) { liveAds.push(defaultAds[i]); } }
            ads = liveAds;
          }
          showSlide(0); schedule();
        }).catch(function() { showSlide(0); schedule(); });
    } catch (e) { showSlide(0); schedule(); }
  }
  loadFeaturedAds();
})();

// ========== GLOBAL 8BFR UI (menu, bubbles, avatars, auth gate) ==========
(function () {
  var SUPABASE_URL = "https://hbyoilmzlmqnapwodfxh.supabase.co";
  var SUPABASE_ANON_KEY = "sb_publishable_G3pWRcqE2Tgd6xFyWvG4eg_pcrf2r6y";

  function loadSupabaseClient(callback) {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return;
    if (window._8bfrSupabaseClient) { callback(window._8bfrSupabaseClient); return; }
    function init() {
      if (!window.supabase || !window.supabase.createClient) return;
      window._8bfrSupabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      callback(window._8bfrSupabaseClient);
    }
    if (window.supabase && window.supabase.createClient) { init(); }
    else {
      var existing = document.querySelector("script[data-8bfr-supabase]");
      if (!existing) {
        var s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
        s.defer = true; s.dataset["8bfrSupabase"] = "1"; s.onload = init;
        document.head.appendChild(s);
      } else { existing.addEventListener("load", init, { once: true }); }
    }
  }

  function showAuthOverlay() {
    if (document.getElementById("authGateOverlay")) return;
    var overlay = document.createElement("div");
    overlay.id = "authGateOverlay";
    overlay.innerHTML = '<div id="authGateCard"><h2>&#x1F512; Login Required</h2><p>Sign in to access this page and join the 8BFR community.</p><div class="auth-buttons"><a href="login.html">Log In</a><a href="signup.html">Sign Up</a><a href="index.html">&#x2190; Back to Home</a></div></div>';
    document.body.appendChild(overlay);
  }

  function enforceAuthGate() {
    var publicPages = ["index.html","login.html","signup.html","reset-password.html","reset_password.html","logout.html","profile.html","ai-studio.html","creator-tools.html","ai-tools.html","find-8bfr.html"];
    var path = window.location.pathname.split("/").pop();
    if (!path) path = "index.html";
    if (publicPages.indexOf(path) !== -1) return;
    var authTimeout = setTimeout(function() { showAuthOverlay(); }, 20000);
    loadSupabaseClient(function(client) {
      client.auth.getSession().then(function(res) {
        clearTimeout(authTimeout);
        if (!res.data || !res.data.session) { showAuthOverlay(); }
      }).catch(function() { clearTimeout(authTimeout); showAuthOverlay(); });
    });
  }

  function injectGlobalUI() {
    if (document.getElementById("fab")) { enforceAuthGate(); return; }
    var noCarrie = document.body && document.body.dataset.noGlobalCarrie === "true";
    var currentPage = window.location.pathname.split("/").pop() || "index.html";

    var css = document.createElement("style");
    css.textContent = '\
:root{ --ring:rgba(124,58,237,.65); --glass:rgba(12,6,24,.88); --chip-bg:rgba(18,3,39,.96); --chip-hover:rgba(55,9,90,1); }\
#menuStripe{ position:fixed; top:0; right:0; bottom:0; width:280px; background:radial-gradient(circle at 0 0,rgba(15,23,42,.95),rgba(24,0,48,.98)); border-left:1px solid rgba(124,58,237,.6); z-index:9991; display:none; }\
#menuStripeText{ position:absolute; top:50%; left:50%; transform:translate(-50%,-50%) rotate(-90deg); font-size:.75rem; letter-spacing:.35em; text-transform:uppercase; color:#a855f7; opacity:.9; }\
body.menu-open #menuStripe{ display:block; }\
body.menu-open #pageWrap{ margin-right:280px; }\
#fab{ position:fixed; top:10px; right:14px; z-index:9999; width:56px; height:56px; border-radius:9999px; display:grid; place-items:center; background:radial-gradient(120% 120% at 30% 20%,rgba(124,58,237,.60),rgba(10,10,20,.80)); border:1px solid rgba(124,58,237,.60); box-shadow:0 0 14px rgba(124,58,237,.40),0 0 18px rgba(0,217,255,.25) inset; cursor:pointer; transition:filter .2s ease; }\
#fab:hover{ filter:brightness(1.1); }\
#fab svg{ display:block; }\
#menu-backdrop{ position:fixed; inset:0; background:rgba(0,0,0,.25); backdrop-filter:blur(2px); z-index:9990; opacity:0; pointer-events:none; transition:opacity .2s ease; }\
#menu-backdrop.open{ opacity:1; pointer-events:auto; }\
#menu{ position:fixed; top:72px; right:0; width:min(92vw,280px); max-height:calc(100vh - 88px); overflow-y:auto; overflow-x:hidden; z-index:9998; transform:translateX(115%); transition:transform .25s ease; backdrop-filter:blur(12px); background:var(--glass); border:1px solid var(--ring); border-radius:14px 0 0 14px; box-shadow:0 14px 32px rgba(0,0,0,.6); padding:8px 7px 10px; }\
#menu.open{ transform:translateX(0); }\
#menu h2{ font-size:.85rem; text-transform:uppercase; letter-spacing:.12em; opacity:.9; margin:2px 6px 4px; }\
.menu-group{ margin:4px 0 6px; padding:4px 4px 6px; border-radius:10px; border:1px solid rgba(139,92,246,.48); background:rgba(10,2,26,.85); }\
.menu-group-title{ font-size:.78rem; font-weight:600; opacity:.9; margin-bottom:3px; cursor:pointer; display:flex; align-items:center; }\
.menu-group-title::after{ content:"\\25BE"; font-size:.65rem; opacity:.7; margin-left:6px; flex-shrink:0; transition:transform .2s ease; }\
.menu-group.collapsed .menu-group-title::after{ transform:rotate(-90deg); }\
.menu-links{ display:flex; flex-wrap:wrap; gap:4px; }\
.menu-group.collapsed .menu-links{ display:none; }\
.menu-chip{ display:inline-block; padding:3px 10px; border-radius:999px; font-size:.75rem; text-decoration:none; background:var(--chip-bg); border:1px solid rgba(129,140,248,.9); color:#eae6ff; white-space:nowrap; }\
.menu-chip-line{ flex:0 0 100%; text-align:center; padding:6px 10px; font-size:.8rem; }\
.menu-chip-submit{ flex:0 0 100%; text-align:center; padding:4px 10px; font-size:.72rem; background:rgba(124,58,237,.18); border-style:dashed; }\
.menu-chip:hover{ background:var(--chip-hover); }\
.menu-chip-network{ position:relative; overflow:hidden; }\
.menu-chip-network .menu-label-main,.menu-chip-network .menu-label-alt{ display:inline-block; transition:opacity .3s ease; }\
.menu-chip-network .menu-label-alt{ position:absolute; left:50%; transform:translateX(-50%); }\
.menu-chip-network .menu-label-main{ animation:networkLabelMain 3s ease-in-out infinite; }\
.menu-chip-network .menu-label-alt{ animation:networkLabelAlt 3s ease-in-out infinite; }\
@keyframes networkLabelMain{ 0%,45%{opacity:1;} 55%,100%{opacity:0;} }\
@keyframes networkLabelAlt{ 0%,45%{opacity:0;} 55%,100%{opacity:1;} }\
.menu-chip-ai{ background:linear-gradient(135deg,rgba(124,58,237,.4),rgba(0,217,255,.2)) !important; border-color:rgba(0,217,255,.6) !important; color:#00d9ff !important; font-weight:700 !important; }\
.menu-chip-ai:hover{ background:linear-gradient(135deg,rgba(124,58,237,.6),rgba(0,217,255,.35)) !important; box-shadow:0 0 12px rgba(0,217,255,.4); }\
#bubbleStack{ position:fixed; top:0; left:0; right:0; z-index:9989; display:flex; flex-direction:row; align-items:center; gap:4px; padding:6px 74px 6px 12px; background:rgba(10,2,26,.92); border-bottom:1px solid rgba(124,58,237,.4); backdrop-filter:blur(10px); overflow-x:auto; scrollbar-width:none; -webkit-overflow-scrolling:touch; height:52px; }\
body.bbl-on{ padding-top:52px !important; }\
body.bbl-on .hdr,body.bbl-on .header,body.bbl-on .top,body.bbl-on .nav{ top:52px !important; }\
#bubbleStack::-webkit-scrollbar{ display:none; }\
.bubble-row{ display:flex; flex-direction:column; align-items:center; gap:1px; flex-shrink:0; }\
.bubble-label{ font-size:.58rem; color:#fff; opacity:.85; white-space:nowrap; }\
#bubble-top-single{ position:fixed; right:16px; bottom:82px; z-index:9996; transition:right .25s ease; }\
body.menu-open #bubble-top-single,body.menu-open #carrieWrap{ right:340px; }\
.bubble{ width:34px; height:34px; border-radius:999px; display:grid; place-items:center; background:rgba(18,3,39,.94); border:1px solid rgba(129,140,248,.9); box-shadow:0 0 8px rgba(124,58,237,.35); cursor:pointer; transition:background .2s ease,transform .1s ease; font-size:.85rem; }\
.bubble:hover{ background:rgba(60,15,90,.95); transform:scale(1.08); }\
#carrieWrap{ position:fixed; right:16px; bottom:72px; z-index:9997; user-select:none; touch-action:none; transition:right .25s ease; }\
.global-avatar{ width:min(28vw,140px); object-fit:contain; background:transparent!important; display:none; filter:drop-shadow(0 14px 32px rgba(15,6,40,.9)) drop-shadow(0 0 18px rgba(124,58,237,.55)); }\
.global-avatar.active{ display:block; }\
#carrieBubble{ position:absolute; bottom:100%; right:40px; margin-bottom:4px; padding:3px 10px; border-radius:999px; font-size:.72rem; background:rgba(15,23,42,.95); color:#e5e7eb; border:1px solid rgba(129,140,248,.9); white-space:nowrap; }\
#carrieBubble::after{ content:""; position:absolute; top:100%; right:16px; border-width:6px 6px 0 6px; border-style:solid; border-color:rgba(15,23,42,.95) transparent transparent transparent; }\
#avatarSwitcher{ display:none; flex-direction:column; gap:4px; margin-bottom:6px; } #carrieWrap.switcher-open #avatarSwitcher{ display:flex; }\
.avatar-switcher-row{ display:flex; gap:3px; flex-wrap:wrap; }\
.avatar-char-btn,.avatar-style-btn{ padding:2px 8px; border-radius:999px; border:1px solid rgba(129,140,248,.6); background:rgba(15,23,42,.85); color:#e5e7eb; font-size:.62rem; cursor:pointer; white-space:nowrap; }\
.avatar-char-btn.active,.avatar-style-btn.active{ border-color:#a855f7; background:rgba(88,28,135,0.95); color:#fff; }\
#authGateOverlay{ position:fixed; inset:0; z-index:12000; background:radial-gradient(circle at 10% -10%,rgba(124,58,237,.45),rgba(3,0,10,.96)); display:flex; align-items:center; justify-content:center; }\
#authGateCard{ width:min(92vw,360px); border-radius:18px; border:1px solid rgba(129,140,248,.85); background:rgba(10,2,26,.96); box-shadow:0 20px 40px rgba(0,0,0,.85); padding:1.4rem 1.5rem; text-align:center; }\
#authGateCard h2{ font-size:1.05rem; font-weight:700; margin-bottom:.4rem; }\
#authGateCard p{ font-size:.8rem; opacity:.82; margin-bottom:.8rem; }\
#authGateCard .auth-buttons{ display:flex; flex-direction:column; gap:.4rem; }\
#authGateCard .auth-buttons a{ display:block; border-radius:.9rem; padding:.45rem .7rem; font-size:.8rem; text-decoration:none; border:1px solid rgba(129,140,248,.9); background:rgba(15,23,42,.9); color:#e5e7eb; }\
#authGateCard .auth-buttons a:first-child{ background:#7c3aed; border-color:#7c3aed; color:#fff; }\
@media(max-width:480px){ .global-avatar{ width:min(28vw,140px); } body.menu-open #bubble-top-single,body.menu-open #carrieWrap{ right:300px; } }\
';
    document.head.appendChild(css);

    var ui = document.createElement("div");
    var html = '\
<div id="menuStripe"><div id="menuStripeText">STREAM 8BFR ON SPOTIFY</div></div>\
<button id="fab" aria-label="Open navigation">\
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#00d9ff" stroke-width="2" stroke-linecap="round">\
    <path d="M4 6h16M4 12h12M4 18h8"/>\
  </svg>\
</button>\
<div id="menu-backdrop"></div>\
<nav id="menu" aria-hidden="true">\
  <h2>8BFR Navigation</h2>\
  <a href="find-8bfr.html" class="menu-chip" style="display:block;text-align:center;margin:2px 4px 8px;background:linear-gradient(135deg,rgba(124,58,237,.5),rgba(0,217,255,.25));border-color:rgba(0,217,255,.6);color:#fff;font-weight:700;">&#x1F50D; Find 8BFR</a>\
  <div class="menu-group collapsed">\
    <div class="menu-group-title">Home &amp; Core</div>\
    <div class="menu-links">\
      <a href="index.html" class="menu-chip">&#x1F3E0; Home</a>\
      <a href="search.html" class="menu-chip menu-chip-network"><span class="menu-label-main">Network</span><span class="menu-label-alt">Search</span></a>\
      <a href="feed.html" class="menu-chip">&#x1F4F0; Community Feed</a>\
      <a href="create-post.html" class="menu-chip">&#x1F4F7; Create Post</a>\
      <a href="live.html" class="menu-chip">&#x1F4E1; Live</a>\
      <a href="stats.html" class="menu-chip">&#x1F4CA; Stats</a>\
      <a href="stories.html" class="menu-chip">&#x1F4D6; Stories</a>\
      <a href="announcements.html" class="menu-chip">&#x1F4E3; Announcements</a>\
      <a href="blog.html" class="menu-chip">&#x270D;&#xFE0F; Blog</a>\
      <a href="algorithm-points.html" class="menu-chip">&#x1F4CA; Algorithm Points</a>\
      <a href="about.html" class="menu-chip">&#x2139;&#xFE0F; About</a>\
      <a href="contact.html" class="menu-chip">&#x1F4EC; Contact</a>\
      <a href="find-8bfr.html" class="menu-chip">&#x1F50D; Find 8BFR</a>\
    </div>\
  </div>\
  <div class="menu-group collapsed">\
    <div class="menu-group-title">Music &amp; Content</div>\
    <div class="menu-links">\
      <a href="song.html" class="menu-chip">&#x1F3B5; Songs</a>\
      <a href="singles.html" class="menu-chip">&#x1F4BF; Singles</a>\
      <a href="albums.html" class="menu-chip">&#x1F4C0; Albums</a>\
      <a href="beats-store.html" class="menu-chip">&#x1F6D2; Beat Store</a>\
      <a href="playlists.html" class="menu-chip">&#x25B6;&#xFE0F; Playlists</a>\
      <a href="genres.html" class="menu-chip">&#x1F3BC; Genres</a>\
      <a href="charts.html" class="menu-chip">&#x1F4C8; Charts</a>\
      <a href="radio.html" class="menu-chip menu-chip-line">&#x1F4FB; Sitewide Radio Explicit</a>\
      <a href="upload.html" class="menu-chip menu-chip-submit">&#x2B06; Submit Song</a>\
      <a href="upload.html" class="menu-chip menu-chip-submit">&#x2B06; Submit Beat</a>\
      <a href="https://8bfr.github.io/8bfr-radio/" target="_blank" rel="noopener" class="menu-chip menu-chip-line">&#x1F4FB; External Radio Clean 24/7</a>\
      <a href="https://8bfr.github.io/8bfr-radio/submit.html" target="_blank" rel="noopener" class="menu-chip menu-chip-submit">&#x2B06; Submit Song</a>\
      <a href="https://8bfr.github.io/8bfr-radio/submit.html" target="_blank" rel="noopener" class="menu-chip menu-chip-submit">&#x2B06; Submit Beat</a>\
      <a href="https://8bfr.github.io/8bfr-radio/beats.html" target="_blank" rel="noopener" class="menu-chip menu-chip-line">&#x1F941; External Beat Radio Clean 24/7</a>\
      <a href="https://8bfr.github.io/8bfr-radio/submit.html" target="_blank" rel="noopener" class="menu-chip menu-chip-submit">&#x2B06; Submit Song</a>\
      <a href="https://8bfr.github.io/8bfr-radio/submit.html" target="_blank" rel="noopener" class="menu-chip menu-chip-submit">&#x2B06; Submit Beat</a>\
      <a href="https://8bfr.github.io/8bfr-radio/podcast.html" target="_blank" rel="noopener" class="menu-chip">&#x1F399; Podcast</a>\
      <a href="featured.html" class="menu-chip">&#x2B50; Featured Artist</a>\
      <a href="featured-songs.html" class="menu-chip">&#x1F3B5; Featured Songs</a>\
      <a href="fan-zone.html" class="menu-chip">&#x1F3A4; Fan Zone</a>\
      <a href="dedications.html" class="menu-chip">&#x1F48C; Dedications</a>\
      <a href="dedication.html" class="menu-chip">&#x1F49C; Mom Thank You</a>\
    </div>\
  </div>\
  <div class="menu-group collapsed">\
    <div class="menu-group-title">&#x1F916; AI Tools</div>\
    <div class="menu-links">\
      <a href="ai-studio.html" class="menu-chip menu-chip-ai">&#x1F916; AI Studio</a>\
    </div>\
  </div>\
  <div class="menu-group collapsed">\
    <div class="menu-group-title">&#x1F3AE; Games</div>\
    <div class="menu-links">\
      <a href="games.html" class="menu-chip">&#x1F3AE; Play Games</a>\
      <a href="multiplayer-games.html" class="menu-chip">&#x1F3B1; Multiplayer Arena</a>\
      <a href="coinshop.html" class="menu-chip">&#x1FA99; Spend Coins</a>\
    </div>\
  </div>\
  <div class="menu-group collapsed">\
    <div class="menu-group-title">Profiles &amp; Community</div>\
    <div class="menu-links">\
      <a href="members.html" class="menu-chip">&#x1F465; Browse Members</a>\
      <a href="page.html" class="menu-chip">&#x1F4C4; Pages</a>\
      <a href="group.html" class="menu-chip">&#x1F465; Groups</a>\
      <a href="profile.html" class="menu-chip">&#x1F464; My Profile</a>\
      <a href="chat.html" class="menu-chip">&#x1F3B5; Music Chats</a> <a href="chat-rooms.html" class="menu-chip">&#x1F465; Community Chat</a>\
      <a href="dm.html" class="menu-chip">&#x2709;&#xFE0F; DM</a>\
      <a href="integration.html" class="menu-chip">&#x1F517; Integrations</a>\
      <a href="referrals.html" class="menu-chip">&#x1F381; Invite Friends</a>\
    </div>\
  </div>\
  <div class="menu-group collapsed">\
    <div class="menu-group-title">My Account &amp; Payments</div>\
    <div class="menu-links">\
      <a href="settings.html" class="menu-chip">&#x2699;&#xFE0F; Settings</a>\
      <a href="purchases.html" class="menu-chip">&#x1F6D2; My Purchases</a>\
      <a href="artist-payouts.html" class="menu-chip">&#x1F4B0; Earnings</a>\
      <a href="artist-discounts.html" class="menu-chip">&#x1F3F7;&#xFE0F; My Discounts</a>\
      <a href="notifications.html" class="menu-chip">&#x1F514; Notifications</a>\
      <a href="support.html" class="menu-chip">&#x1F3AB; Support Tickets</a>\
      <a href="messages.html" class="menu-chip">&#x2709;&#xFE0F; Messages</a>\
    </div>\
  </div>\
  <div class="menu-group collapsed">\
    <div class="menu-group-title">Shop &amp; Coins</div>\
    <div class="menu-links">\
      <a href="shop.html" class="menu-chip">&#x1F6D2; Shop</a>\
      <a href="shop-stickers.html" class="menu-chip">&#x1F3A8; Stickers</a>\
      <a href="shop-upgrades.html" class="menu-chip">&#x2B06;&#xFE0F; Shop Upgrades</a>\
      <a href="coinshop.html" class="menu-chip">&#x1FA99; Coin Shop</a>\
      <a href="game-coin-shop.html" class="menu-chip">&#x1F3AE; Game Coin Shop</a>\
      <a href="upgrades.html" class="menu-chip">&#x1F680; Upgrades</a>\
      <a href="pricing.html" class="menu-chip">&#x1F4B3; Pricing</a>\
      <a href="donate.html" class="menu-chip">&#x2764;&#xFE0F; Donate</a>\
      <a href="affiliates.html" class="menu-chip">&#x1F91D; Affiliates</a>\
      <a href="partners.html" class="menu-chip">&#x1F91D; Partners</a>\
      <a href="suggested-links.html" class="menu-chip">&#x1F517; Suggested Links</a>\
      <a href="products.html" class="menu-chip">&#x1F6CD;&#xFE0F; 8BFR Products</a>\
    </div>\
  </div>\
  <div class="menu-group collapsed">\
    <div class="menu-group-title">Carrie &amp; Fun</div>\
    <div class="menu-links">\
      <a href="carrie-chat.html" class="menu-chip">&#x1F916; Carrie Chat</a>\
    </div>\
  </div>\
  <div class="menu-group collapsed">\
    <div class="menu-group-title">Admin / Mod / Owner</div>\
    <div class="menu-links">\
      <a href="owner-panel.html" class="menu-chip">&#x1F451; Owner Panel</a>\
      <a href="owner-discounts.html" class="menu-chip">&#x1F3F7; Discounts</a>\
      <a href="page-editor.html" class="menu-chip">&#x1F4DD; Page Editor</a>\
      <a href="owner-studio.html" class="menu-chip">&#x1F3A8; Owner Studio</a>\
      <a href="songwriting.html" class="menu-chip">&#x1F4DD; Songwriting</a>\
      <a href="approval-queue.html" class="menu-chip">&#x2705; Approval Queue</a> <a href="owner-users.html" class="menu-chip">&#x1F465; Manage Users</a>\
      <a href="owner-verifications.html" class="menu-chip">&#x2705; Verifications</a>\
      <a href="owner-tickets.html" class="menu-chip">&#x1F3AB; Support Tickets</a>\
      <a href="owner-dm-monitor.html" class="menu-chip">&#x1F441; DM Monitor</a>\
      <a href="owner-monitor.html" class="menu-chip">&#x1F441; Site Monitor</a>\
      <a href="mod-panel.html" class="menu-chip">&#x1F6E1;&#xFE0F; Mod Panel</a>\
    </div>\
  </div>\
  <div class="menu-group collapsed">\
    <div class="menu-group-title">Info &amp; Legal</div>\
    <div class="menu-links">\
      <a href="faq.html" class="menu-chip">&#x2753; FAQ</a>\
      <a href="help.html" class="menu-chip">&#x1F198; Help</a>\
      <a href="rules.html" class="menu-chip">&#x1F4CB; Rules</a>\
      <a href="privacy.html" class="menu-chip">&#x1F512; Privacy</a>\
      <a href="terms.html" class="menu-chip">&#x1F4C4; Terms</a>\
      <a href="credits.html" class="menu-chip">&#x1F64F; Credits</a>\
      <a href="press.html" class="menu-chip">&#x1F4F0; Press</a>\
      <a href="reset-password.html" class="menu-chip">&#x1F511; Reset Password</a>\
    </div>\
  </div>\
  <div class="menu-group collapsed">\
    <div class="menu-group-title">Login &amp; Auth</div>\
    <div class="menu-links">\
      <a href="login.html" class="menu-chip">&#x1F511; Log In</a>\
      <a href="signup.html" class="menu-chip">&#x2728; Sign Up</a>\
      <a href="logout.html" class="menu-chip">&#x1F6AA; Log Out</a>\
    </div>\
  </div>\
</nav>\
<div id="bubbleStack">\
  <div class="bubble-row"><button class="bubble" id="bubble-profile" title="My Profile" onclick="location.href=\'profile.html\'"><span>&#x1F464;</span></button><span class="bubble-label">Profile</span></div>\
  <div class="bubble-row"><button class="bubble" id="bubble-notif" title="Notifications" onclick="location.href=\'notifications.html\'" style="position:relative;"><span>&#x1F514;</span><span id="bubble-notif-badge" style="position:absolute;top:-4px;right:-4px;background:#ef4444;color:#fff;font-size:.55rem;font-weight:800;min-width:16px;height:16px;border-radius:8px;display:none;align-items:center;justify-content:center;padding:0 3px;">0</span></button><span class="bubble-label">Notifs</span></div>\
  <div class="bubble-row"><button class="bubble" id="bubble-msgs" title="Messages" onclick="location.href=\'messages.html\'"><span>&#x2709;&#xFE0F;</span></button><span class="bubble-label">Msgs</span></div>\
  <div class="bubble-row"><button class="bubble" id="bubble-contact" title="Contact"><span>&#x1F4EC;</span></button><span class="bubble-label">Contact</span></div>\
  <div class="bubble-row"><button class="bubble" id="bubble-donate" title="Donate"><span>&#x1F49C;</span></button><span class="bubble-label">Donate</span></div>\
  <div class="bubble-row"><button class="bubble" id="bubble-footer" title="Go to footer"><span>&#x2B07;&#xFE0F;</span></button><span class="bubble-label">Footer</span></div>\
  <div class="bubble-row"><button class="bubble" id="bubble-theme" title="Light / Dark"><span>&#x262F;&#xFE0F;</span></button><span class="bubble-label">Theme</span></div>\
  <div class="bubble-row"><button class="bubble" id="bubble-themes" title="Browse themes"><span>&#x1F3A8;</span></button><span class="bubble-label">Themes</span></div>\
  <div class="bubble-row"><button class="bubble" id="bubble-stream" title="Stream 8BFR"><span>&#x1F3A7;</span></button><span class="bubble-label">Stream</span></div>\
  <div class="bubble-row"><button class="bubble" id="bubble-plato" title="Plato Games" onclick="window.open(\'https://platoapp.com/link/20dob1b3am35w\',\'_blank\',\'noopener\')"><span>&#x1F3AE;</span></button><span class="bubble-label">Plato</span></div>\
</div>\
<button class="bubble" id="bubble-top-single"><span>&#x2B06;&#xFE0F;</span></button>\
';

    if (!noCarrie) {
      html += '\
<div id="carrieWrap" title="Chat avatar (global)">\
  <div id="avatarSwitcher">\
    <div class="avatar-switcher-row">\
      <button class="avatar-char-btn active" data-char="carrie">Carrie</button>\
      <button class="avatar-char-btn" data-char="james">James</button>\
      <button class="avatar-char-btn" data-char="azreen">Azreen</button>\
    </div>\
    <div class="avatar-switcher-row">\
      <button class="avatar-style-btn active" data-style="business">Business</button>\
      <button class="avatar-style-btn" data-style="casual">Casual</button>\
      <button class="avatar-style-btn" data-style="partner">Partner</button>\
    </div>\
    <div class="avatar-switcher-row" style="margin-top:2px;">\
      <button id="avatarChatBtn" style="width:100%;padding:4px 8px;border-radius:999px;border:1px solid #a855f7;background:rgba(124,58,237,0.5);color:#fff;font-size:.68rem;font-weight:700;cursor:pointer;white-space:nowrap;">&#x1F4AC; Chat</button>\
    </div>\
  </div>\
  <div id="carrieBubble">Chat with me</div>\
  <video id="avatar-carrie-business" class="global-avatar active" src="assets/videos/carrie_business_animate.webm" autoplay loop muted playsinline></video>\
  <video id="avatar-carrie-casual" class="global-avatar" src="assets/videos/Carrie_casual_animate_3_1.webm" autoplay loop muted playsinline></video>\
  <video id="avatar-carrie-partner" class="global-avatar" src="assets/videos/carrie_girlfriend.webm" autoplay loop muted playsinline></video>\
  <video id="avatar-james-business" class="global-avatar" src="assets/videos/james_business.webm" autoplay loop muted playsinline></video>\
  <video id="avatar-james-casual" class="global-avatar" src="assets/videos/james_casual.webm" autoplay loop muted playsinline></video>\
  <video id="avatar-james-partner" class="global-avatar" src="assets/videos/james_boyfriend.webm" autoplay loop muted playsinline></video>\
  <video id="avatar-azreen-business" class="global-avatar" src="assets/videos/azreen_business.webm" autoplay loop muted playsinline></video>\
  <video id="avatar-azreen-casual" class="global-avatar" src="assets/videos/azreen_casual.webm" autoplay loop muted playsinline></video>\
  <video id="avatar-azreen-partner" class="global-avatar" src="assets/videos/azreen_girlfriend.webm" autoplay loop muted playsinline></video>\
</div>\
';
    }

    ui.innerHTML = html;
    document.body.appendChild(ui);

    // Check if bubbles are visible (games hide them) and add class for CSS spacing
    setTimeout(function(){
      var bs = document.getElementById('bubbleStack');
      if(bs && window.getComputedStyle(bs).display !== 'none'){
        document.body.classList.add('bbl-on');
      }
    }, 100);

    var fab = document.getElementById("fab");
    var menu = document.getElementById("menu");
    var backdrop = document.getElementById("menu-backdrop");
    var menuTimer = null;

    function openMenu() {
      if (!menu || !backdrop) return;
      menu.classList.add("open"); backdrop.classList.add("open");
      document.body.classList.add("menu-open"); resetMenuTimer();
      var cw = document.getElementById("carrieWrap");
      var bs = document.getElementById("bubble-top-single");
      if (cw) { cw.style.right = (window.innerWidth <= 480 ? "300px" : "340px"); cw.style.left = ""; cw.style.top = ""; cw.style.bottom = ""; }
      if (bs) { bs.style.right = (window.innerWidth <= 480 ? "300px" : "340px"); }
    }
    function closeMenu() {
      if (!menu || !backdrop) return;
      menu.classList.remove("open"); backdrop.classList.remove("open");
      document.body.classList.remove("menu-open"); clearTimeout(menuTimer); menuTimer = null;
      var cw = document.getElementById("carrieWrap");
      var bs = document.getElementById("bubble-top-single");
      if (cw) { cw.style.right = "16px"; cw.style.left = ""; cw.style.top = ""; cw.style.bottom = ""; }
      if (bs) { bs.style.right = "16px"; }
    }
    function resetMenuTimer() { clearTimeout(menuTimer); menuTimer = setTimeout(closeMenu, 20000); }

    if (fab) { fab.addEventListener("click", function(e) { e.stopPropagation(); if (menu && menu.classList.contains("open")) closeMenu(); else openMenu(); }); }
    if (backdrop) { backdrop.addEventListener("click", closeMenu); }
    document.addEventListener("keydown", function(e) { if (e.key === "Escape") closeMenu(); });
    if (menu) { menu.addEventListener("pointermove", resetMenuTimer); menu.addEventListener("wheel", resetMenuTimer); }

    var groups = menu ? menu.querySelectorAll(".menu-group") : [];
    groups.forEach(function(group) {
      var title = group.querySelector(".menu-group-title");
      if (!title) return;
      title.addEventListener("click", function() {
        var willOpen = group.classList.contains("collapsed");
        groups.forEach(function(g) { g.classList.add("collapsed"); });
        if (willOpen) group.classList.remove("collapsed");
      });
    });

    var carrieWrap = document.getElementById("carrieWrap");
    var carrieBubble = document.getElementById("carrieBubble");
    var avatarSwitcher = document.getElementById("avatarSwitcher");
    var avatarVideos = Array.from(document.querySelectorAll(".global-avatar"));

    var CHAR_KEYS = ["carrie", "james", "azreen"];
    var STYLE_KEYS = ["business", "casual", "partner"];

    function getStoredChar() { try { var r = localStorage.getItem("8bfr_avatar_char"); if (r && CHAR_KEYS.indexOf(r)!==-1) return r; } catch(e){} return "carrie"; }
    function getStoredStyle() { try { var r = localStorage.getItem("8bfr_avatar_style"); if (r && STYLE_KEYS.indexOf(r)!==-1) return r; } catch(e){} return "business"; }
    function saveChar(c) { try { localStorage.setItem("8bfr_avatar_char", c); } catch(e){} }
    function saveStyle(s) { try { localStorage.setItem("8bfr_avatar_style", s); } catch(e){} }

    var currentChar = getStoredChar();
    var currentStyle = getStoredStyle();
    var userScale = 1;

    function applyAvatarScale() {
      avatarVideos.forEach(function(v) { v.style.transform = "scale(" + userScale + ")"; });
      if (carrieBubble) carrieBubble.style.transform = "scale(" + userScale + ")";
    }

    function setActiveAvatar(char, style) {
      currentChar = CHAR_KEYS.indexOf(char)!==-1 ? char : "carrie";
      currentStyle = STYLE_KEYS.indexOf(style)!==-1 ? style : "business";
      var activeId = "avatar-" + currentChar + "-" + currentStyle;
      avatarVideos.forEach(function(v) {
        if (v.id === activeId) {
          v.classList.add("active");
          try { v.muted = true; v.play().catch(function(){}); } catch(e){}
        } else {
          v.classList.remove("active");
          try { v.pause(); } catch(e){}
        }
      });
      if (avatarSwitcher) {
        avatarSwitcher.querySelectorAll(".avatar-char-btn").forEach(function(b) { b.classList.toggle("active", b.dataset.char === currentChar); });
        avatarSwitcher.querySelectorAll(".avatar-style-btn").forEach(function(b) { b.classList.toggle("active", b.dataset.style === currentStyle); });
      }
      saveChar(currentChar); saveStyle(currentStyle); applyAvatarScale();
    }

    if (avatarVideos.length) { setActiveAvatar(currentChar, currentStyle); }

    if (avatarSwitcher) {
      avatarSwitcher.addEventListener("click", function(e) {
        var cb = e.target.closest(".avatar-char-btn");
        var sb = e.target.closest(".avatar-style-btn");
        if (cb && CHAR_KEYS.indexOf(cb.dataset.char)!==-1) setActiveAvatar(cb.dataset.char, currentStyle);
        else if (sb && STYLE_KEYS.indexOf(sb.dataset.style)!==-1) setActiveAvatar(currentChar, sb.dataset.style);
      });
    }

    window.addEventListener("storage", function(ev) {
      if (ev.key === "8bfr_avatar_char" || ev.key === "8bfr_avatar_style") {
        setActiveAvatar(getStoredChar(), getStoredStyle());
      }
    });

    var dragging2 = false; var moved = false; var sx = 0; var sy = 0; var ox = 0; var oy = 0;
    var pinchActive = false; var pinchStartDist = 0; var userScaleStart = 1;
    var mouseResizeActive = false; var mouseResizeStartY = 0;

    function clampScale(v) { return Math.max(0.5, v); }
    function getTouchDist(e) {
      if (!e.touches || e.touches.length < 2) return 0;
      var dx = e.touches[1].clientX - e.touches[0].clientX;
      var dy = e.touches[1].clientY - e.touches[0].clientY;
      return Math.sqrt(dx*dx + dy*dy);
    }
    function ptr(ev) { var t = ev.touches ? ev.touches[0] : ev; return { x: t.clientX, y: t.clientY }; }

    if (carrieWrap) {
      carrieWrap.addEventListener("contextmenu", function(e) { e.preventDefault(); });
      carrieWrap.addEventListener("mousedown", startDragOrResize);
      carrieWrap.addEventListener("touchstart", startTouch, { passive: false });
      carrieWrap.addEventListener("click", function(e) {
        if (e.target.closest("#avatarChatBtn")) { window.location.href = "carrie-chat.html"; return; }
        if (e.target.closest("#avatarSwitcher")) return;
        if (moved || pinchActive || mouseResizeActive) return;
        if (!carrieWrap.classList.contains("switcher-open")) {
          carrieWrap.classList.add("switcher-open");
          setTimeout(function() {
            document.addEventListener("click", function closeSwitcher(ev) {
              if (!carrieWrap.contains(ev.target)) { carrieWrap.classList.remove("switcher-open"); document.removeEventListener("click", closeSwitcher); }
            });
          }, 50);
        } else {
          carrieWrap.classList.remove("switcher-open");
        }
      });
      carrieWrap.addEventListener("touchend", function(e) {
        if (e.target.closest("#avatarChatBtn")) { window.location.href = "carrie-chat.html"; return; }
        if (e.target.closest("#avatarSwitcher")) return;
        if (moved || pinchActive) return;
        e.preventDefault();
        if (!carrieWrap.classList.contains("switcher-open")) {
          carrieWrap.classList.add("switcher-open");
          setTimeout(function() {
            document.addEventListener("touchend", function closeSwitcher(ev) {
              if (!carrieWrap.contains(ev.target)) { carrieWrap.classList.remove("switcher-open"); document.removeEventListener("touchend", closeSwitcher); }
            });
          }, 50);
        } else {
          carrieWrap.classList.remove("switcher-open");
        }
      });
    }

    function startDragOrResize(e) {
      if (e.button === 2) { mouseResizeActive = true; mouseResizeStartY = e.clientY; userScaleStart = userScale; moved = false; dragging2 = false; e.preventDefault(); return; }
      if (e.target.closest("#avatarSwitcher")) return;
      dragging2 = true; moved = false;
      var p = ptr(e); sx = p.x; sy = p.y;
      var r = carrieWrap.getBoundingClientRect(); ox = r.left; oy = r.top;
      carrieWrap.style.right = "auto"; carrieWrap.style.bottom = "auto";
    }

    function startTouch(e) {
      if (e.touches && e.touches.length >= 2) { pinchActive = true; dragging2 = false; moved = false; pinchStartDist = getTouchDist(e); userScaleStart = userScale; e.preventDefault(); return; }
      if (e.target.closest("#avatarSwitcher")) return;
      dragging2 = true; moved = false;
      var p = ptr(e); sx = p.x; sy = p.y;
      var r = carrieWrap.getBoundingClientRect(); ox = r.left; oy = r.top;
      carrieWrap.style.right = "auto"; carrieWrap.style.bottom = "auto";
      e.preventDefault();
    }

    window.addEventListener("mousemove", onMove, { passive: false });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("mouseup", endAll);
    window.addEventListener("touchend", endAll);

    function onMove(e) {
      if (pinchActive && e.touches && e.touches.length >= 2) {
        var dist = getTouchDist(e); if (!dist || !pinchStartDist) return;
        userScale = clampScale(userScaleStart * (dist / pinchStartDist)); applyAvatarScale(); e.preventDefault(); return;
      }
      if (mouseResizeActive && !e.touches) {
        userScale = clampScale(userScaleStart * (1 - (e.clientY - mouseResizeStartY) / 300));
        applyAvatarScale(); e.preventDefault(); return;
      }
      if (!dragging2) return;
      var p = ptr(e); var dx = p.x - sx; var dy = p.y - sy;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
      carrieWrap.style.left = (ox + dx) + "px"; carrieWrap.style.top = (oy + dy) + "px";
      e.preventDefault();
    }

    function endAll(e) { if (e && e.touches && e.touches.length > 0) return; dragging2 = false; pinchActive = false; mouseResizeActive = false; }

    // Only ensure the active avatar video plays (not all 9)
    avatarVideos.forEach(function(v) {
      v.muted = true; v.playsInline = true;
      if(v.classList.contains('active')){ try{v.play().catch(function(){});}catch(e){} }
      else { try{v.pause();}catch(e){} }
    });

    // Pause avatar video when any audio plays on the page (mobile resource conflict)
    document.addEventListener('play', function(e) {
      if(e.target.tagName==='AUDIO'){
        avatarVideos.forEach(function(v){ try{v.pause();}catch(ex){} });
      }
    }, true);
    document.addEventListener('pause', function(e) {
      if(e.target.tagName==='AUDIO'){
        avatarVideos.forEach(function(v){
          if(v.classList.contains('active')){ try{v.play().catch(function(){});}catch(ex){} }
        });
      }
    }, true);

    var contact = document.getElementById("bubble-contact");
    var donate = document.getElementById("bubble-donate");
    var footerBtn = document.getElementById("bubble-footer");
    var topBtn = document.getElementById("bubble-top-single");
    var themeBtn = document.getElementById("bubble-theme");
    var streamBtn = document.getElementById("bubble-stream");

    if (contact) { contact.addEventListener("click", function() { window.location.href = "contact.html"; }); }
    if (donate) { donate.addEventListener("click", function() { var d = document.getElementById("donate"); if (d) d.scrollIntoView({behavior:"smooth"}); else window.location.href = "donate.html"; }); }
    if (footerBtn) { footerBtn.addEventListener("click", function() { window.scrollTo({top:document.body.scrollHeight,behavior:"smooth"}); }); }
    if (topBtn) { topBtn.addEventListener("click", function() { window.scrollTo({top:0,behavior:"smooth"}); }); }

    function applyTheme(name) {
      if (!name || name === 'dark' || name === 'default') {
        document.body.removeAttribute('data-theme');
      } else {
        document.body.setAttribute('data-theme', name);
      }
      try { localStorage.setItem('8bfr-theme', name || 'dark'); } catch(e){}
    }
    function getCurrentTheme() { try { return localStorage.getItem('8bfr-theme') || 'dark'; } catch(e) { return 'dark'; } }

    applyTheme(getCurrentTheme());
    window.__applyTheme = applyTheme;
    window.__getCurrentTheme = getCurrentTheme;

    if (themeBtn) {
      themeBtn.addEventListener("click", function() {
        var cur = getCurrentTheme();
        if (cur === 'light') {
          var saved = 'dark';
          try { saved = localStorage.getItem('8bfr-theme-dark-saved') || 'dark'; } catch(e){}
          applyTheme(saved);
        } else {
          try { localStorage.setItem('8bfr-theme-dark-saved', cur); } catch(e){}
          applyTheme('light');
        }
      });
    }
    if (streamBtn) { streamBtn.addEventListener("click", function() { window.open("https://open.spotify.com/artist/127tw52iDXr7BvgB0IGG2x?si=Ja3kOaL5S36QWOUS6yvnsA","_blank","noopener"); }); }
    var themesBtn = document.getElementById("bubble-themes");
    if (themesBtn) { themesBtn.addEventListener("click", function() { window.location.href = "themes.html"; }); }

    // Notification bell badge
    (function() {
      try {
        var _db = window._8bfrSupabaseClient;
        if (!_db && window.supabase && window.supabase.createClient) {
          _db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        }
        if (!_db) return;
        _db.auth.getSession().then(function(_s) {
          var _uid = _s && _s.data && _s.data.session ? _s.data.session.user.id : null;
          if (!_uid) return;

          function setBellBadge(count) {
            document.querySelectorAll('a[href="notifications.html"]').forEach(function(link) {
              var ex = link.querySelector('.notif-nav-badge');
              if (count > 0) {
                if (!ex) {
                  ex = document.createElement('span');
                  ex.className = 'notif-nav-badge';
                  ex.style.cssText = 'background:#ef4444;color:#fff;font-size:0.6rem;font-weight:700;padding:1px 5px;border-radius:50px;margin-left:3px;vertical-align:middle;display:inline-block;';
                  link.appendChild(ex);
                }
                ex.textContent = count > 99 ? '99+' : count;
              } else if (ex) { ex.remove(); }
            });
            var bb = document.getElementById('bubble-notif-badge');
            if (bb) {
              if (count > 0) {
                bb.textContent = count > 99 ? '99+' : count;
                bb.style.display = 'flex';
              } else {
                bb.style.display = 'none';
              }
            }
          }

          function recountBell() {
            // Flush reads queued by clicks that navigated away before saving
            var q = [];
            try { q = JSON.parse(localStorage.getItem('8bfr_readq') || '[]'); } catch(e) {}
            var proceed = function() {
              _db.from('notifications').select('id,notif_type,metadata,created_at').eq('recipient_id', _uid).eq('is_read', false).limit(200).then(function(res) {
                var rows = res.data || [];
                var seen = {}, seenNamed = {}, count = 0;
                rows.forEach(function(n) {
                  var m = n.metadata || {};
                  if (typeof m === 'string') { try { m = JSON.parse(m); } catch(e) { m = {}; } }
                  /* Same key as the notifications page: never key on the link,
                     copies of one event differ only by having one. */
                  var base = n.notif_type + '|' + (m.post_id || '') + '|' + (n.created_at || '').substring(0, 10);
                  var actor = m.from_id || n.sender_id || n.actor_id || '';
                  if (actor) seenNamed[base] = 1;
                  var k = base + '|' + actor;
                  if (!seen[k]) { seen[k] = 1; count++; }
                });
                /* Nameless copies merged into their named event do not count. */
                var looseSeen = {};
                rows.forEach(function(n) {
                  var m = n.metadata || {};
                  if (typeof m === 'string') { try { m = JSON.parse(m); } catch(e) { m = {}; } }
                  var base = n.notif_type + '|' + (m.post_id || '') + '|' + (n.created_at || '').substring(0, 10);
                  var actor = m.from_id || n.sender_id || n.actor_id || '';
                  if (!actor && seenNamed[base] && !looseSeen[base]) { looseSeen[base] = 1; count--; }
                });
                if (count < 0) count = 0;
                setBellBadge(count);
              });
            };
            if (q.length) {
              _db.from('notifications').update({ is_read: true }).eq('recipient_id', _uid).in('id', q).then(function() {
                try { localStorage.setItem('8bfr_readq', '[]'); } catch(e) {}
                proceed();
              });
            } else proceed();
          }
          recountBell();

          function showToast(notif) {
            var existing = document.getElementById('8bfr-toast');
            if (existing) existing.remove();
            var meta = notif.metadata || {};
            var type = notif.notif_type || 'notification';
            var typeLabels = {follow:'New Follower',like:'Post Liked',comment:'New Comment',reshare:'Reshared',tip:'Coin Tip',dm:'New Message',direct_message:'New Message',friend_request:'Friend Request',friend_accepted:'Friend Accepted',purchase:'New Purchase',badge:'New Badge',referral:'New Referral',system:'System'};
            var title = typeLabels[type] || 'Notification';
            var body = meta.from_name ? meta.from_name : '';
            if (meta.message_preview) body += (body ? ': ' : '') + meta.message_preview;
            else if (meta.message) body += (body ? ': ' : '') + meta.message;
            if (!body) body = meta.body || '';
            var link = meta.link || 'notifications.html';
            if (type === 'dm' && meta.from_id) link = 'dm.html?user=' + meta.from_id;
            var toast = document.createElement('div');
            toast.id = '8bfr-toast';
            toast.style.cssText = 'position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:99999;background:rgba(12,6,24,.96);border:1px solid rgba(124,58,237,.6);border-radius:12px;padding:0.6rem 1rem;max-width:min(90vw,360px);cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.6);animation:toastSlide 0.3s ease;display:flex;gap:0.6rem;align-items:center;';
            toast.innerHTML = '<div style="flex:1;min-width:0;"><div style="font-weight:700;font-size:0.82rem;color:#a855f7;">' + title + '</div>' + (body ? '<div style="font-size:0.78rem;color:rgba(234,230,255,.7);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + body.substring(0, 60) + '</div>' : '') + '</div><div style="color:rgba(234,230,255,.3);font-size:0.7rem;cursor:pointer;" onclick="event.stopPropagation();this.parentElement.remove();">X</div>';
            toast.onclick = function() { toast.remove(); window.location.href = link; };
            document.body.appendChild(toast);
            setTimeout(function() { if (toast.parentElement) toast.remove(); }, 6000);
          }

          if (!document.getElementById('8bfr-toast-css')) {
            var tcss = document.createElement('style');
            tcss.id = '8bfr-toast-css';
            tcss.textContent = '@keyframes toastSlide{from{opacity:0;transform:translateX(-50%) translateY(-20px);}to{opacity:1;transform:translateX(-50%) translateY(0);}}';
            document.head.appendChild(tcss);
          }

          if (window.location.pathname.indexOf('notifications') === -1) {
            _db.channel('global-notif-bell').on('postgres_changes', {
              event: 'INSERT', schema: 'public', table: 'notifications', filter: 'recipient_id=eq.' + _uid
            }, function(payload) {
              recountBell();
              if (payload && payload.new) showToast(payload.new);
            }).subscribe();
          }
        });
      } catch(e) { console.warn('Notif bell:', e); }
    })();

    enforceAuthGate();
  }

  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", injectGlobalUI); }
  else { injectGlobalUI(); }
})();

// ═══ AUTO-INJECT RADIO PLAYER ═══
(function(){
  if(window.Radio)return;
  var s=document.createElement('script');
  s.src='radio-player.js';
  s.defer=true;
  document.head.appendChild(s);
})();

// === AUTO-INJECT EXPLICIT LYRICS WARNING ===
(function(){
  if(window.ExplicitGate)return;
  var s=document.createElement('script');
  s.src='explicit-gate.js';
  s.defer=true;
  document.head.appendChild(s);
})();

// ═══ AUTO-INJECT GAME SESSION MANAGER ═══
(function(){
  if(window.GameSession)return;
  var s=document.createElement('script');
  s.src='game-session.js';
  s.defer=true;
  document.head.appendChild(s);
})();

// ═══ AUTO-INJECT DESIGN SYSTEM STYLESHEET ═══
(function() {
  try {
    // Design system CSS
    if (!document.querySelector('link[href*="design-system.css"]')) {
      var l = document.createElement("link");
      l.rel = "stylesheet";
      l.href = "design-system.css";
      document.head.appendChild(l);
    }
    // PWA manifest
    if (!document.querySelector('link[rel="manifest"]')) {
      var m = document.createElement("link");
      m.rel = "manifest";
      m.href = "manifest.json";
      document.head.appendChild(m);
    }
    // Theme color meta
    if (!document.querySelector('meta[name="theme-color"]')) {
      var tc = document.createElement("meta");
      tc.name = "theme-color";
      tc.content = "#7c3aed";
      document.head.appendChild(tc);
    }
    // Social share meta tags (og: tags)
    if (!document.querySelector('meta[property="og:site_name"]')) {
      var metas = [
        {property:'og:site_name',content:'8BFR Music Network'},
        {property:'og:type',content:'website'},
        {property:'og:image',content:'https://8bfr.com/assets/images/favicon.png'},
        {name:'twitter:card',content:'summary'},
        {name:'twitter:site',content:'@8bfr_official'}
      ];
      metas.forEach(function(m) {
        var tag = document.createElement("meta");
        if (m.property) tag.setAttribute("property", m.property);
        if (m.name) tag.name = m.name;
        tag.content = m.content;
        document.head.appendChild(tag);
      });
    }
    // Apply saved theme
    var t = null;
    try { t = localStorage.getItem("8bfr-theme"); } catch(e){}
    if (t && t !== "dark" && t !== "default") {
      if (document.body) document.body.setAttribute("data-theme", t);
      else document.addEventListener("DOMContentLoaded", function(){ document.body.setAttribute("data-theme", t); });
    }
    // Apply saved avatar size
    var avSize = null;
    try { avSize = localStorage.getItem("8bfr-avatar-size"); } catch(e){}
    if (avSize) {
      if (document.body) document.body.setAttribute("data-avatar-size", avSize);
      else document.addEventListener("DOMContentLoaded", function(){ document.body.setAttribute("data-avatar-size", avSize); });
    } else {
      if (document.body) document.body.setAttribute("data-avatar-size", "small");
      else document.addEventListener("DOMContentLoaded", function(){ document.body.setAttribute("data-avatar-size", "small"); });
    }
  } catch(e) {}
})();

// ═══ AUTO-INJECT COPYRIGHT FOOTER ═══
(function() {
  function addCopyright() {
    try {
      if (document.getElementById('_8bfr_copyright')) return;
      var p = window.location.pathname || '';
      if (/landing\.html|signup\.html|login\.html/i.test(p)) return;
      var el = document.createElement('div');
      el.id = '_8bfr_copyright';
      el.style.cssText = 'position:relative;text-align:center;padding:1.25rem 1rem 4rem;font-size:0.7rem;color:rgba(255,255,255,0.55);font-family:system-ui,sans-serif;letter-spacing:0.3px;line-height:1.5;';
      el.innerHTML = '\u00A9 8BFR Music Network \u00B7 <a href="https://8bfr.com" style="color:rgba(255,255,255,0.7);text-decoration:none;">8bfr.com</a> \u00B7 James J. Siburt \u2014 Founder, CEO, Developer, Owner';
      document.body.appendChild(el);
    } catch(e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addCopyright);
  else addCopyright();
})();

// ═══ DEAD PAGE REDIRECTS ═══
(function() {
  var p = (window.location.pathname || '').toLowerCase();
  var redirects = {
    '/lyric-ai.html': 'ai-studio.html',
    '/lyrics-ai.html': 'ai-studio.html',
    '/song-ai.html': 'ai-studio.html',
    '/voice-ai.html': 'ai-studio.html',
    '/producer-ai.html': 'ai-studio.html',
    '/ai-tools.html': 'ai-studio.html'
  };
  for (var key in redirects) {
    if (p.indexOf(key) !== -1) { window.location.replace(redirects[key]); break; }
  }
})();

// ═══ SCREENSHOT & SCREEN RECORDING PROTECTION ═══
// Owner and co-owner are EXEMPT from all protections
(function() {
  // Skip on landing, signup, login pages
  var p = (window.location.pathname || '').toLowerCase();
  if (/landing|signup|login/.test(p)) return;

  function applyProtection() {
    // Wait for auth check
    if (window._8bfr && window._8bfr.ready) {
      window._8bfr.ready.then(function() {
        if (window._8bfr.isOwner || window._8bfr.isCoOwner) return; // OWNER EXEMPT - never apply
        enableProtection();
      });
    } else {
      // No auth yet - wait longer for auth before applying protection
      // This prevents applying protection before owner status is confirmed
      setTimeout(function(){
        if (window._8bfr && window._8bfr.ready) {
          window._8bfr.ready.then(function() {
            if (window._8bfr.isOwner || window._8bfr.isCoOwner) return;
            enableProtection();
          });
        } else {
          enableProtection(); // No auth at all, protect
        }
      }, 4000); // wait 4s for auth to resolve
    }
  }

  function enableProtection() {
    // 1. Block right-click context menu on media
    function isExempt(){return window._8bfr&&(window._8bfr.isOwner||window._8bfr.isCoOwner);}
    document.addEventListener('contextmenu', function(e) {
      if (isExempt()) return;
      if (e.target.closest('audio,video,img,.song-card,.beat-card,.post-media')) {
        e.preventDefault();
      }
    });

    // 2. Block keyboard shortcuts for screenshots/save
    document.addEventListener('keydown', function(e) {
      if (isExempt()) return;
      // Block PrintScreen
      if (e.key === 'PrintScreen') { e.preventDefault(); }
      // Block Ctrl+S (save page)
      if (e.ctrlKey && e.key === 's') { e.preventDefault(); }
      // Block Ctrl+Shift+S
      if (e.ctrlKey && e.shiftKey && e.key === 'S') { e.preventDefault(); }
      // Block Ctrl+P (print)
      if (e.ctrlKey && e.key === 'p') { e.preventDefault(); }
    });

    // 3. CSS protection - prevent long-press save on mobile, prevent drag
    var style = document.createElement('style');
    style.id='_8bfr_protect_style';
    style.textContent = 'audio,video,img,.song-card,.beat-card,.post-media,.feed-item{-webkit-touch-callout:none;-webkit-user-select:none;-moz-user-select:none;user-select:none;pointer-events:auto;}img{-webkit-user-drag:none;user-drag:none;draggable:false;}';
    document.head.appendChild(style);

    // 4. Blur content when page loses focus (screen recording detection)
    var blurOverlay = null;
    document.addEventListener('visibilitychange', function() {
      if (isExempt()) { var ov0=document.getElementById('_8bfr_protect_overlay'); if(ov0)ov0.remove(); return; }
      if (document.hidden) {
        // Page went to background - could be screen recording
        if (!blurOverlay) {
          blurOverlay = document.createElement('div');
          blurOverlay.id = '_8bfr_protect_overlay';
          blurOverlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(8,0,18,.95);display:flex;align-items:center;justify-content:center;font-family:Work Sans,sans-serif;color:#a855f7;font-size:1.2rem;font-weight:700;';
          blurOverlay.textContent = '8BFR - Content Protected';
        }
        document.body.appendChild(blurOverlay);
      } else {
        // Page came back
        var ov = document.getElementById('_8bfr_protect_overlay');
        if (ov) ov.remove();
      }
    });

    // 5. Disable image dragging
    document.addEventListener('dragstart', function(e) {
      if (isExempt()) return;
      if (e.target.tagName === 'IMG' || e.target.tagName === 'VIDEO' || e.target.tagName === 'AUDIO') {
        e.preventDefault();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyProtection);
  } else {
    applyProtection();
  }
})();

// === AUDIO DOWNLOAD PROTECTION (site-wide) ===
// Song and beat audio is play-only until purchased. Strips the browser's
// built-in Download item from every audio element's menu, including
// players added after page load (profile lists, global radio player).
(function(){
  function protectAudio(el){
    if (!el || el.tagName !== 'AUDIO') return;
    try { el.controlsList.add('nodownload'); } catch(e) {}
    el.setAttribute('controlsList','nodownload');
    if (!el._dlGuarded) { el._dlGuarded = true; el.addEventListener('contextmenu', function(ev){ ev.preventDefault(); }); }
  }
  function scanAll(root){
    (root || document).querySelectorAll('audio').forEach(protectAudio);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ scanAll(); });
  else scanAll();
  var mo = new MutationObserver(function(muts){
    muts.forEach(function(m){
      m.addedNodes.forEach(function(n){
        if (n.nodeType !== 1) return;
        if (n.tagName === 'AUDIO') protectAudio(n);
        if (n.querySelectorAll) scanAll(n);
      });
    });
  });
  function startObs(){ if (document.body) mo.observe(document.body, {childList:true, subtree:true}); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startObs);
  else startObs();
})();

// ═══ UNIVERSAL OWNER MOD ACTIONS ═══
// Available on every page via scripts.js
(function(){
var OWN='cb556180-f032-4b21-9470-1d786f2664ab';
var _modDb=null;
function getDb(){
  if(_modDb)return _modDb;
  try{_modDb=window._8bfrDb||window._db||window.supabase.createClient('https://hbyoilmzlmqnapwodfxh.supabase.co','sb_publishable_G3pWRcqE2Tgd6xFyWvG4eg_pcrf2r6y');}catch(e){}
  return _modDb;
}

window.ownerMod={
  hidePost:async function(postId){
    if(!confirm('Hide this post?'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('posts').update({hidden:true}).eq('id',postId);
    if(r.error){alert('Did not save: '+r.error.message);return;}
    try{await db.from('admin_actions').insert({performed_by:OWN,performed_by_role:'owner',action_type:'hide_post',target_type:'post',target_id:postId,reason:'Owner quick action'});}catch(e){}
    alert('Post hidden.');
  },
  deletePost:async function(postId){
    if(!confirm('PERMANENTLY delete this post?'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('posts').delete().eq('id',postId);
    if(r.error){alert('Did not save: '+r.error.message);return;}
    try{await db.from('admin_actions').insert({performed_by:OWN,performed_by_role:'owner',action_type:'delete_post',target_type:'post',target_id:postId,reason:'Owner quick action'});}catch(e){}
    alert('Post deleted.');location.reload();
  },
  deleteSong:async function(songId){
    if(!confirm('Delete this song?'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('songs').delete().eq('id',songId);
    if(r.error){alert('Did not save: '+r.error.message);return;}
    try{await db.from('admin_actions').insert({performed_by:OWN,performed_by_role:'owner',action_type:'delete_song',target_type:'song',target_id:songId,reason:'Owner quick action'});}catch(e){}
    alert('Song deleted.');location.reload();
  },
  hideSong:async function(songId){
    if(!confirm('Hide this song?'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('songs').update({hidden:true}).eq('id',songId);
    if(r.error){alert('Did not save: '+r.error.message);return;}
    alert('Song hidden.');
  },
  deleteComment:async function(commentId){
    if(!confirm('Delete this comment?'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('comments').delete().eq('id',commentId);
    if(r.error){alert('Did not save: '+r.error.message);return;}
    alert('Comment deleted.');location.reload();
  },
  muteUser:async function(userId,name){
    var hours=prompt('Mute "'+(name||'user')+'" for how many hours?','24');
    if(!hours)return;
    var h=parseInt(hours)||24;
    var db=getDb();if(!db)return;
    var r=await db.from('chat_mutes').upsert({user_id:userId,muted_by:OWN,reason:'Owner mute',expires_at:new Date(Date.now()+h*3600000).toISOString()},{onConflict:'user_id'});
    if(r.error){alert('Did not save: '+r.error.message);return;}
    try{await db.from('admin_actions').insert({performed_by:OWN,performed_by_role:'owner',action_type:'mute_user',target_type:'user',target_id:userId,target_user_id:userId,reason:'Muted '+h+'h'});}catch(e){}
    alert((name||'User')+' muted for '+h+' hours.');
  },
  banUser:async function(userId,name){
    var hours=prompt('Ban "'+(name||'user')+'" for how many hours? (0=permanent)','0');
    if(hours===null)return;
    var reason=prompt('Reason:','Violation of site rules');
    if(!reason)return;
    var h=parseInt(hours)||0;
    var db=getDb();if(!db)return;
    var r=await db.from('user_bans').upsert({user_id:userId,banned_by:OWN,reason:reason,permanent:h===0,expires_at:h>0?new Date(Date.now()+h*3600000).toISOString():null},{onConflict:'user_id'});
    if(r.error){alert('Did not save: '+r.error.message);return;}
    var r2=await db.from('profiles').update({banned:true,ban_reason:reason}).eq('user_id',userId);
    if(r2.error){alert('Did not save: '+r2.error.message);return;}
    try{await db.from('admin_actions').insert({performed_by:OWN,performed_by_role:'owner',action_type:'ban_user',target_type:'user',target_id:userId,target_user_id:userId,reason:reason});}catch(e){}
    alert((name||'User')+' banned'+(h>0?' for '+h+'h.':' permanently.'));
  },
  kickFromChat:async function(userId,room,name){
    if(!confirm('Kick "'+(name||'user')+'" from chat?'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('chat_kicks').insert({user_id:userId,kicked_by:OWN,reason:'Kicked by owner'+(room?' from '+room:'')});
    if(r.error){alert('Did not save: '+r.error.message);return;}
    try{await db.from('admin_actions').insert({performed_by:OWN,performed_by_role:'owner',action_type:'kick_chat',target_type:'user',target_id:userId,reason:'Kicked from '+room});}catch(e){}
    alert((name||'User')+' kicked from chat.');location.reload();
  },
  hideChat:async function(msgId){
    if(!confirm('Hide this message?'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('chat_messages').update({hidden:true}).eq('id',msgId);
    if(r.error){alert('Did not save: '+r.error.message);return;}
    alert('Message hidden.');
  },
  deleteChat:async function(msgId){
    if(!confirm('Delete this message?'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('chat_messages').delete().eq('id',msgId);
    if(r.error){alert('Did not save: '+r.error.message);return;}
    alert('Message deleted.');location.reload();
  },
  deletePage:async function(pageId){
    if(!confirm('DELETE this page? This cannot be undone.'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('pages').delete().eq('id',pageId);
    if(r.error){alert('Did not save: '+r.error.message);return;}
    try{await db.from('admin_actions').insert({performed_by:OWN,performed_by_role:'owner',action_type:'delete_page',target_type:'page',target_id:pageId,reason:'Owner action'});}catch(e){}
    alert('Page deleted.');location.href='feed.html';
  },
  deleteGroup:async function(groupId){
    if(!confirm('DELETE this group? This cannot be undone.'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('groups').delete().eq('id',groupId);
    if(r.error){alert('Did not save: '+r.error.message);return;}
    try{await db.from('admin_actions').insert({performed_by:OWN,performed_by_role:'owner',action_type:'delete_group',target_type:'group',target_id:groupId,reason:'Owner action'});}catch(e){}
    alert('Group deleted.');location.href='feed.html';
  },
  deleteDedication:async function(dedId){
    if(!confirm('Delete this dedication?'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('dedications').delete().eq('id',dedId);
    if(r.error){alert('Did not save: '+r.error.message);return;}
    alert('Dedication deleted.');location.reload();
  },
  removeFromPlaylist:async function(songId,playlistId){
    if(!confirm('Remove this song from playlist?'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('playlist_tracks').delete().eq('song_id',songId).eq('playlist_id',playlistId);
    if(r.error){alert('Did not save: '+r.error.message);return;}
    alert('Removed from playlist.');location.reload();
  },
  deletePlaylist:async function(playlistId){
    if(!confirm('DELETE this playlist?'))return;
    var db=getDb();if(!db)return;
    var r=await db.from('playlists').delete().eq('id',playlistId);
    if(r.error){alert('Did not save: '+r.error.message);return;}
    alert('Playlist deleted.');location.href='playlists.html';
  },
  // Show mod menu on any element
  showMenu:function(e,options){
    e.stopPropagation();
    var existing=document.getElementById('ownerModMenu');
    if(existing)existing.remove();
    var menu=document.createElement('div');
    menu.id='ownerModMenu';
    menu.style.cssText='position:fixed;z-index:99999;background:rgba(12,6,24,.98);border:1px solid rgba(124,58,237,.5);border-radius:10px;padding:.3rem 0;min-width:160px;box-shadow:0 4px 20px rgba(0,0,0,.6);';
    menu.style.top=Math.min(e.clientY,window.innerHeight-200)+'px';
    menu.style.left=Math.min(e.clientX,window.innerWidth-170)+'px';
    options.forEach(function(opt){
      var btn=document.createElement('button');
      btn.textContent=opt.label;
      btn.style.cssText='display:block;width:100%;text-align:left;background:none;border:none;color:'+(opt.danger?'#f87171':'#eae6ff')+';padding:.5rem .85rem;font-size:.78rem;cursor:pointer;';
      btn.onmouseover=function(){btn.style.background='rgba(124,58,237,.15)';};
      btn.onmouseout=function(){btn.style.background='none';};
      btn.onclick=function(){menu.remove();opt.fn();};
      menu.appendChild(btn);
    });
    document.body.appendChild(menu);
    setTimeout(function(){document.addEventListener('click',function cl(){var m=document.getElementById('ownerModMenu');if(m)m.remove();document.removeEventListener('click',cl);});},50);
  }
};
})();

// ═══ AUTO-INJECT OWNER MOD BUTTON ON CONTENT PAGES ═══
(function(){
var OWN='cb556180-f032-4b21-9470-1d786f2664ab';
function ready(fn){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fn);else fn();}
ready(function(){
  // Wait for auth
  if(!window._8bfr||!window._8bfr.ready)return;
  window._8bfr.ready.then(function(){
    if(!window._8bfr.isOwner)return;
    var path=(location.pathname||'').toLowerCase();
    var params=new URLSearchParams(location.search);

    // Profile page - mod the user
    if(path.indexOf('profile')!==-1){
      var uid=params.get('id');
      if(uid&&uid!==OWN){
        addModBtn(function(e){
          ownerMod.showMenu(e,[
            {label:'Mute User',fn:function(){ownerMod.muteUser(uid);}},
            {label:'Ban User',danger:true,fn:function(){ownerMod.banUser(uid);}}
          ]);
        });
      }
    }

    // Song page
    if(path.indexOf('song')!==-1&&path.indexOf('song')!==-1){
      var sid=params.get('id');
      if(sid){
        addModBtn(function(e){
          ownerMod.showMenu(e,[
            {label:'Hide Song',fn:function(){ownerMod.hideSong(sid);}},
            {label:'Delete Song',danger:true,fn:function(){ownerMod.deleteSong(sid);}}
          ]);
        });
      }
    }

    // Page
    if(path.indexOf('page.html')!==-1){
      var pid=params.get('id');
      if(pid){
        addModBtn(function(e){
          ownerMod.showMenu(e,[
            {label:'Delete Page',danger:true,fn:function(){ownerMod.deletePage(pid);}}
          ]);
        });
      }
    }

    // Group
    if(path.indexOf('group.html')!==-1){
      var gid=params.get('id');
      if(gid){
        addModBtn(function(e){
          ownerMod.showMenu(e,[
            {label:'Delete Group',danger:true,fn:function(){ownerMod.deleteGroup(gid);}}
          ]);
        });
      }
    }

    // Playlists
    if(path.indexOf('playlist-details')!==-1||path.indexOf('playlists')!==-1){
      var plid=params.get('id');
      if(plid){
        addModBtn(function(e){
          ownerMod.showMenu(e,[
            {label:'Delete Playlist',danger:true,fn:function(){ownerMod.deletePlaylist(plid);}}
          ]);
        });
      }
    }

    // Dedications
    if(path.indexOf('dedication')!==-1){
      addModBtn(function(e){
        ownerMod.showMenu(e,[
          {label:'Manage Dedications',fn:function(){alert('Use the ... button on individual dedications to delete.');}}
        ]);
      });
    }
  });
});

function addModBtn(onclick){
  var btn=document.createElement('button');
  btn.id='ownerQuickMod';
  btn.style.cssText='position:fixed;bottom:70px;right:4px;z-index:9400;width:36px;height:36px;border-radius:50%;background:rgba(124,58,237,.85);border:2px solid rgba(168,85,247,.6);color:#fff;font-size:.9rem;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px rgba(124,58,237,.3);';
  btn.textContent='...';
  btn.title='Owner Mod Actions';
  btn.onclick=onclick;
  document.body.appendChild(btn);
}
})();

// ═══ UNIVERSAL FILE UPLOAD TO SUPABASE STORAGE ═══
(function(){
var SUPA_URL='https://hbyoilmzlmqnapwodfxh.supabase.co';
var SUPA_KEY='sb_publishable_G3pWRcqE2Tgd6xFyWvG4eg_pcrf2r6y';
var BUCKET='media';

// Upload a file to the 8bfr-songs / 8bfr-media GitHub repos and
// return the public github.io URL. The file is staged in the
// Supabase temp-uploads bucket first (the API cannot take large
// request bodies), then the media-commit API route moves it to
// GitHub and deletes the staged copy. This keeps public media off
// Supabase Storage so it stops burning storage egress.
// repo: 'songs' or 'media'. destPath must start with the caller's
// user id, e.g. '<uid>/songs/<file>' or '<uid>/covers/<file>'.
// Throws on failure; returns the URL string on success.
window.uploadToGitHub=async function(file,repo,destPath,contentType){
  if(!file)throw new Error('No file selected');
  if(file.size>50*1024*1024)throw new Error('File too large (max 50MB)');
  var db=window._8bfrDb||window._db||window._8bfrSupabaseClient;
  if(!db){
    try{db=window.supabase.createClient(SUPA_URL,SUPA_KEY);}catch(e){throw new Error('DB not ready');}
  }
  var sess;
  try{var s=await db.auth.getSession();sess=s.data.session;}catch(e){}
  if(!sess)throw new Error('Not logged in');
  var base=String(destPath||'').split('/').pop()||('file-'+Date.now());
  var stage='staging/'+sess.user.id+'/'+Date.now()+'-'+base;
  var up=await db.storage.from('temp-uploads').upload(stage,file,{
    contentType:contentType||file.type||'application/octet-stream',
    upsert:false
  });
  if(up.error)throw new Error(up.error.message);
  try{
    var res=await fetch('https://8bfr-api.vercel.app/api/media-commit',{
      method:'POST',
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+sess.access_token},
      body:JSON.stringify({tempPath:stage,repo:repo,destPath:destPath,contentType:contentType||file.type||''})
    });
    var data={};
    try{data=await res.json();}catch(e){}
    if(!res.ok||!data.url)throw new Error(data.error||('Upload failed ('+res.status+')'));
    return data.url;
  }catch(e){
    try{await db.storage.from('temp-uploads').remove([stage]);}catch(e2){}
    throw e;
  }
};

// Upload a file and return public URL
// folder: e.g. 'pages', 'groups', 'profiles', 'posts', 'songs'
// file: File object from input
// Returns: {url, error}
window.uploadMedia=async function(folder,file,onProgress){
  if(!file)return {error:'No file selected'};
  // Max 50MB
  if(file.size>50*1024*1024)return {error:'File too large (max 50MB)'};

  var db=window._8bfrDb||window._db||window._8bfrSupabaseClient;
  if(!db){
    try{db=window.supabase.createClient(SUPA_URL,SUPA_KEY);}catch(e){return {error:'DB not ready'};}
  }

  var sess;
  try{var s=await db.auth.getSession();sess=s.data.session;}catch(e){}
  if(!sess)return {error:'Not logged in'};

  var uid=sess.user.id;
  var ext=file.name?file.name.split('.').pop().toLowerCase():'bin';
  var filename=uid+'/'+folder+'/'+Date.now()+'-'+Math.random().toString(36).substring(2,8)+'.'+ext;

  try{
    var url=await window.uploadToGitHub(file,'media',filename);
    return {url:url};
  }catch(e){
    return {error:e.message||'Upload failed'};
  }
};

// Create a file input button that uploads and calls callback with URL
// container: DOM element to append to
// folder: storage subfolder
// accept: e.g. 'image/*' or 'image/*,video/*'
// label: button text
// callback: function(url) called with public URL on success
window.createUploadBtn=function(container,folder,accept,label,callback){
  var wrap=document.createElement('div');
  wrap.style.cssText='display:inline-flex;align-items:center;gap:.3rem;margin:.3rem 0;';
  
  var input=document.createElement('input');
  input.type='file';
  input.accept=accept||'image/*';
  input.style.display='none';
  
  var btn=document.createElement('button');
  btn.textContent=label||'Upload File';
  btn.style.cssText='padding:.35rem .7rem;border-radius:6px;background:rgba(124,58,237,.15);border:1px solid rgba(124,58,237,.4);color:#a855f7;font-size:.75rem;font-weight:600;cursor:pointer;';
  btn.onclick=function(){input.click();};
  
  var status=document.createElement('span');
  status.style.cssText='font-size:.68rem;color:rgba(255,255,255,.4);';
  
  input.onchange=async function(){
    if(!input.files||!input.files[0])return;
    var file=input.files[0];
    btn.disabled=true;btn.textContent='Uploading...';
    status.textContent=file.name;
    var result=await window.uploadMedia(folder,file);
    if(result.error){
      status.textContent='Error: '+result.error;
      status.style.color='#f87171';
      btn.disabled=false;btn.textContent=label||'Upload File';
    }else{
      status.textContent='Uploaded!';
      status.style.color='#4ade80';
      btn.disabled=false;btn.textContent=label||'Upload File';
      if(callback)callback(result.url);
    }
  };
  
  wrap.appendChild(input);
  wrap.appendChild(btn);
  wrap.appendChild(status);
  container.appendChild(wrap);
  return {input:input,btn:btn,status:status};
};
})();

// ===================================================================
// AI GENERATION SAVER - save/load/cleanup AI tool results
// Stores in Supabase ai_generations table, auto-expires after 2 days.
// ===================================================================
(function(){
var SUPA_URL='https://hbyoilmzlmqnapwodfxh.supabase.co';
var SUPA_KEY='sb_publishable_G3pWRcqE2Tgd6xFyWvG4eg_pcrf2r6y';
var TABLE='ai_generations';

function getDb(){
  if(window._8bfrDb) return window._8bfrDb;
  if(window._8bfrSupabaseClient) return window._8bfrSupabaseClient;
  if(window.supabase&&window.supabase.createClient){
    var c=window.supabase.createClient(SUPA_URL,SUPA_KEY);
    window._8bfrSupabaseClient=c;
    return c;
  }
  return null;
}

async function getUserId(){
  var db=getDb();
  if(!db) return null;
  try{
    var s=await db.auth.getSession();
    return s.data&&s.data.session?s.data.session.user.id:null;
  }catch(e){return null;}
}

async function save(type,files,metadata){
  var db=getDb();
  if(!db){console.warn('aiGen: DB not ready');return {error:'DB not ready'};}
  var userId=await getUserId();
  if(!userId){console.warn('aiGen: not logged in');return {error:'Not logged in'};}
  var expiresAt=new Date(Date.now()+2*24*60*60*1000).toISOString();
  // Pass objects directly - Supabase client handles jsonb serialization
  var row={user_id:userId,type:type,files:files,metadata:metadata||null,expires_at:expiresAt};
  var res=await db.from(TABLE).insert(row).select().single();
  if(res.error){console.error('aiGen save error:',res.error);return {error:res.error.message};}
  console.log('aiGen: saved',type,'id:',res.data.id);
  return {ok:true,id:res.data.id};
}

async function load(type){
  var db=getDb();
  if(!db) return [];
  var userId=await getUserId();
  if(!userId) return [];
  var now=new Date().toISOString();
  var q=db.from(TABLE).select('*').eq('user_id',userId).gte('expires_at',now).order('created_at',{ascending:false});
  if(type) q=q.eq('type',type);
  var res=await q;
  if(res.error||!res.data) return [];
  // files/metadata come back as objects already (jsonb), no JSON.parse needed
  return res.data.map(function(row){
    return {
      id:row.id,
      type:row.type,
      files:Array.isArray(row.files)?row.files:(row.files||[]),
      metadata:row.metadata||null,
      created_at:row.created_at,
      expires_at:row.expires_at
    };
  });
}

async function remove(id){
  var db=getDb();
  if(!db) return;
  await db.from(TABLE).delete().eq('id',id);
}

async function cleanExpired(){
  var db=getDb();
  if(!db) return;
  var userId=await getUserId();
  if(!userId) return;
  var now=new Date().toISOString();
  await db.from(TABLE).delete().eq('user_id',userId).lt('expires_at',now);
}

function downloadAll(files){
  if(!files||!files.length) return;
  var delay=0;
  files.forEach(function(f,i){
    setTimeout(function(){
      fetch(f.url)
        .then(function(r){return r.blob();})
        .then(function(blob){
          var a=document.createElement('a');
          a.href=URL.createObjectURL(blob);
          a.download=f.name||('file-'+(i+1));
          document.body.appendChild(a);
          a.click();
          setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},2000);
        })
        .catch(function(){ window.open(f.url,'_blank'); });
    },delay);
    delay+=900;
  });
}

function timeLeft(expiresAt){
  var ms=new Date(expiresAt)-Date.now();
  if(ms<=0) return 'Expired';
  var h=Math.floor(ms/3600000);
  if(h>=24) return Math.floor(h/24)+'d '+Math.floor(h%24)+'h left';
  return h+'h '+Math.floor((ms%3600000)/60000)+'m left';
}

window.aiGen={save:save,load:load,remove:remove,cleanExpired:cleanExpired,downloadAll:downloadAll,timeLeft:timeLeft};
})();

/* Owner site settings: apply the banner + maintenance mode saved in owner-settings.html (site_settings). Defensive: does nothing if the table/row is absent. */
(function(){
  function apply(){
    try{
      if(!window.supabase||!window.supabase.createClient)return;
      var db=window.supabase.createClient('https://hbyoilmzlmqnapwodfxh.supabase.co','sb_publishable_G3pWRcqE2Tgd6xFyWvG4eg_pcrf2r6y');
      db.from('site_settings').select('*').limit(1).then(function(res){
        try{
          var st=res&&res.data&&res.data[0]; if(!st)return;
          if(st.show_banner&&st.banner_text&&!document.getElementById('siteOwnerBanner')){
            var b=document.createElement('div');
            b.id='siteOwnerBanner';
            b.style.cssText='background:linear-gradient(90deg,#7c3aed,#a855f7);color:#fff;text-align:center;padding:.55rem 1rem;font-size:.9rem;font-weight:600;position:relative;z-index:999;';
            b.textContent=st.banner_text;
            document.body.insertBefore(b,document.body.firstChild);
          }
          if(st.maintenance_mode){
            db.auth.getSession().then(function(sr){
              var u=sr&&sr.data&&sr.data.session&&sr.data.session.user;
              if(u&&u.id==='cb556180-f032-4b21-9470-1d786f2664ab')return; // owner bypasses
              if(document.getElementById('siteMaintOverlay'))return;
              var o=document.createElement('div');
              o.id='siteMaintOverlay';
              o.style.cssText='position:fixed;inset:0;background:rgba(5,0,12,.96);z-index:99999;display:flex;align-items:center;justify-content:center;padding:1.5rem;';
              o.innerHTML='<div style="max-width:480px;text-align:center;color:#eae6ff;"><div style="font-size:2rem;font-weight:800;margin-bottom:.75rem;">8BFR is down for maintenance</div><div style="color:#c4b5fd;line-height:1.6;">'+(st.maintenance_message?String(st.maintenance_message).replace(/</g,'&lt;'):'We are making improvements. Please check back soon.')+'</div><div style="margin-top:1.25rem;"><a href="login.html" style="color:#a855f7;font-weight:700;">Owner / staff login</a></div></div>';
              document.body.appendChild(o);
            });
          }
        }catch(e){}
      });
    }catch(e){}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);else apply();
})();

/* 8BFR app (PWA) - register the service worker so the site can be installed */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
}
