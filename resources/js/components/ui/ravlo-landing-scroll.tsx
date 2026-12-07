'use client';

import { useLayoutEffect, useRef } from 'react';

/**
 * Ravlo landing: the backdrop opens on load, the headline lands line by line,
 * then a scroll story folds the hero into a header and plays the rundown demo.
 * Scrolls inside its own box; the 1440x1036 design scales to fit.
 */
export interface RavloLandingScrollProps {
    className?: string;
    registerHref?: string;
    primaryHref?: string;
    primaryLabel?: string;
    ctaLabel?: string;
}

const W = 1440;
const H = 1036;
const STORY = 2600; // scroll distance of the story in design px

const CSS = `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Newsreader:opsz,wght@6..72,400..500&display=swap');
.rvl{--rvl-ink:var(--dash-ink);--rvl-muted:var(--dash-muted);--rvl-accent:var(--dash-accent);--rvl-line:rgba(28,29,25,.12);--rvl-panel:#ffffff;--rvl-panel-2:#f3f3f0;--rvl-bg:#fbfbfa;--rvl-warn:#b7a38e;--rvl-danger:#a8756a;--rvl-dim:#3c3a36;--rvl-on-accent:#f8f5ee;--rvl-glass:rgba(255,255,255,.86);--rvl-shadow:rgba(27,28,25,.1);--rvl-hint:rgba(28,29,25,.35);--rvl-hint-dot:#6f7169}
.dark .rvl{--rvl-line:var(--dash-line);--rvl-panel:var(--dash-panel);--rvl-panel-2:var(--dash-panel-2);--rvl-bg:var(--dash-bg);--rvl-on-accent:#0e0f10;--rvl-glass:rgba(23,24,26,.84);--rvl-shadow:rgba(0,0,0,.5);--rvl-hint:rgba(236,233,225,.6);--rvl-hint-dot:#ece9e1}
.rvl *{box-sizing:border-box;margin:0;padding:0}
.rvl::-webkit-scrollbar{display:none}
.rvl-body{width:1440px;font-family:Inter,system-ui,sans-serif;color:var(--rvl-ink);-webkit-font-smoothing:antialiased;letter-spacing:-.01em;background:var(--rvl-bg)}
.rvl .stage{position:sticky;top:0;width:1440px;height:1036px;overflow:hidden}
.rvl svg.i{width:1em;height:1em;fill:currentColor;display:block}
.rvl .serif{font-family:Newsreader,'Times New Roman',serif;font-variation-settings:'opsz' 72;font-weight:450;letter-spacing:-.05em}
.rvl .backdrop{position:absolute;left:-2px;top:0;width:1412px;height:1001px;background:url(/landing/venue-backdrop.svg) no-repeat 0 0/1412px 1001px;pointer-events:none}
.rvl .nav{position:absolute;inset:0 0 auto 0;height:110px;z-index:5}
.rvl .logo{position:absolute;left:44px;top:39px;display:flex;align-items:center;gap:10px;color:var(--rvl-ink);text-decoration:none}
.rvl .logo .lockup{height:30px;width:auto;display:block}
.dark .rvl .logo .lockup{filter:invert(1)}
.rvl .pill{position:absolute;left:50%;transform:translateX(-50%);top:26px;height:56px;padding:4px;display:flex;gap:5px;background:var(--rvl-panel);border:1px solid var(--rvl-line);border-radius:13px;box-shadow:0 1px 2px var(--rvl-shadow)}
.rvl .pb{width:auto;min-width:46px;height:48px;border:0;border-radius:10px;display:grid;place-items:center;font-family:inherit;font-size:13px;color:var(--rvl-muted);background:transparent;cursor:pointer;transition:background .2s,color .2s;white-space:nowrap;padding:0 15px;text-decoration:none}
.rvl .pb:hover{background:var(--rvl-panel-2);color:var(--rvl-ink)}
.rvl .pb.on{background:var(--rvl-accent);color:var(--rvl-on-accent);font-size:13px}
.rvl .wl{position:absolute;left:1243px;top:30px;width:125px;height:48px;border-radius:7px;background:var(--rvl-panel);border:1px solid var(--rvl-line);display:grid;place-items:center;font-size:12.5px;color:var(--rvl-ink);box-shadow:0 1px 2px var(--rvl-shadow);cursor:pointer;text-decoration:none}
.rvl .msg{position:absolute;background:var(--rvl-panel-2);border:1px solid var(--rvl-line);border-radius:9px;padding:9px 11px}
.rvl .msg .t{display:flex;align-items:center;gap:6px;font-size:10px;font-weight:600}
.rvl .msg .t span{font-weight:400;color:var(--rvl-muted);font-size:8px}
.rvl .msg .t svg{margin-left:auto;width:11px;height:11px;color:var(--rvl-muted)}
.rvl .msg p{font-size:10px;margin-top:5px;color:var(--rvl-ink)}
.rvl .msg p b{font-weight:500;color:var(--rvl-accent)}
.rvl .lookup{position:absolute;display:flex;align-items:center;gap:4px;height:19px;padding:0 7px;border-radius:9px;background:var(--rvl-panel-2);border:1px solid var(--rvl-line);color:var(--rvl-accent);font-size:8.5px;white-space:nowrap}
.rvl .lookup svg{width:9px;height:9px;color:var(--rvl-muted)}
.rvl .found{position:absolute;font-size:10px;color:var(--rvl-ink);background:var(--rvl-panel);border:1px solid var(--rvl-line);border-radius:9px;padding:9px 11px;line-height:1.35}
.rvl .found p{overflow:hidden}
.rvl .found p+p{margin-top:12px}
.rvl-body{height:3636px}
.rvl .hero{position:absolute;left:16px;top:16px;width:1408px;height:1000px;border-radius:38px;overflow:hidden;background:var(--rvl-bg);z-index:2}
.rvl .scene{position:absolute;left:0;top:0;width:1408px;height:1000px;transform-origin:50% 100%}
.rvl .foreground{position:absolute;left:-2px;top:600px;width:1412px;height:401px;background:url(/landing/venue-foreground.svg) no-repeat 0 0/1412px 401px;z-index:3;pointer-events:none}
.rvl .badge{position:absolute;left:0;right:0;margin:0 auto;width:max-content;top:177px;height:29px;padding:0 9px;display:flex;align-items:center;gap:6px;background:var(--rvl-panel);border:1px solid var(--rvl-line);border-radius:4px;font-size:10.5px;color:var(--rvl-ink);white-space:nowrap;z-index:4}
.rvl .badge .mk{width:14px;height:14px;background:var(--rvl-accent);color:var(--rvl-on-accent);display:grid;place-items:center;border-radius:2px;font-size:9px;font-weight:600}
.rvl .mono{font-family:'JetBrains Mono',monospace;font-size:10px;color:var(--rvl-muted);letter-spacing:0}
.rvl .h1{position:absolute;left:0;right:0;top:239px;text-align:center;font-size:74px;line-height:78px;color:var(--rvl-ink);z-index:4}
.rvl .h1 span,.rvl .h2 span{display:block}
.rvl .cta{position:absolute;left:0;right:0;margin:0 auto;top:496px;width:158px;height:58px;border-radius:9px;background:var(--rvl-accent);color:var(--rvl-on-accent);display:grid;place-items:center;font-size:14px;z-index:4;cursor:pointer;text-decoration:none}
.rvl .h2{position:absolute;left:0;right:0;top:198px;text-align:center;font-size:50px;line-height:51px;color:var(--rvl-ink);z-index:4;opacity:0}
.rvl .crm{position:absolute;left:358px;top:629px;width:686px;height:380px;border-radius:27px;background:var(--rvl-panel);border:1px solid var(--rvl-line);z-index:2;box-shadow:0 20px 50px -30px var(--rvl-shadow)}
.rvl .who{position:absolute;left:27px;top:26px;height:40px;border-radius:22px;background:var(--rvl-panel-2);border:1px solid var(--rvl-line);display:flex;align-items:center;gap:8px;padding:0 16px 0 7px}
.rvl .who .who-mark{width:25px;height:25px;border-radius:7px;background:var(--rvl-dim);border:1px solid var(--rvl-line);display:grid;place-items:center;flex:0 0 auto}
.rvl .who .who-mark img{width:15px;height:15px;display:block}
.rvl .who b{display:block;font-size:9.5px;font-weight:600;letter-spacing:-.01em;line-height:1.15;color:var(--rvl-ink)}
.rvl .who small{display:block;font-size:8.5px;color:var(--rvl-muted);line-height:1.15}
.rvl .board{position:absolute;right:42px;top:40px;display:flex;align-items:center;gap:7px;font-size:25px;letter-spacing:-.03em;color:var(--rvl-ink)}
.rvl .board em{font-style:normal;color:var(--rvl-muted)}
.rvl .board svg{width:11px;height:11px}
.rvl .sc{position:absolute;background:var(--rvl-panel-2);border:1px solid var(--rvl-line);border-radius:12px}
.rvl .s1{left:27px;top:98px;width:235px;height:97px}
.rvl .s2{left:27px;top:199px;width:235px;height:140px}
.rvl .sc .lb{position:absolute;left:11px;top:11px;font-size:12px;color:var(--rvl-muted)}
.rvl .sc .ct{position:absolute;right:11px;top:11px;font-size:12px;color:var(--rvl-muted)}
.rvl .num{position:absolute;top:46px;font-size:31px;line-height:1;letter-spacing:-.04em}
.rvl .num small{display:block;font-size:8.5px;letter-spacing:0;margin-top:3px}
.rvl .n1{left:11px;color:var(--rvl-accent)}
.rvl .n2{left:88px;color:var(--rvl-ink)}
.rvl .n3{left:166px;color:var(--rvl-danger)}
.rvl .big{position:absolute;left:11px;top:48px;font-size:31px;color:var(--rvl-accent);letter-spacing:-.04em}
.rvl .avs{position:absolute;left:276px;top:98px;width:57px;height:240px;background:var(--rvl-panel-2);border:1px solid var(--rvl-line);border-radius:12px}
.rvl .avs i{position:absolute;left:16px;width:25px;height:25px;border-radius:50%;background:#262626 center/cover;display:grid;place-items:center;font-size:12px;color:var(--rvl-on-accent);font-style:normal}
.rvl .chat{position:absolute;left:344px;top:98px;width:299px;height:240px;background:var(--rvl-panel-2);border:1px solid var(--rvl-line);border-radius:12px}
.rvl .cur{position:absolute;left:0;top:0;z-index:6;pointer-events:none;opacity:0}
.rvl .cur svg{width:16px;height:16px;display:block;filter:drop-shadow(0 1px 1px rgba(0,0,0,.18))}
.rvl .cur path{fill:var(--rvl-accent);stroke:var(--rvl-on-accent)}
.rvl .cur span{position:absolute;left:13px;top:13px;height:19px;padding:0 7px;border-radius:6px;background:var(--rvl-accent);color:var(--rvl-on-accent);font-size:9.5px;font-weight:500;display:flex;align-items:center;white-space:nowrap}
.rvl .hint{position:absolute;left:0;right:0;margin:0 auto;top:930px;width:22px;height:34px;border:2px solid var(--rvl-hint);border-radius:12px;z-index:5;opacity:0}
.rvl .hint i{position:absolute;left:50%;top:7px;width:3px;height:7px;margin-left:-1.5px;border-radius:2px;background:var(--rvl-hint-dot);animation:wheel 1.6s cubic-bezier(.5,0,.3,1) infinite}
@keyframes wheel{0%{transform:translateY(0);opacity:0}25%{opacity:1}70%{transform:translateY(9px);opacity:0}100%{opacity:0}}
.rvl.still .hint i{animation:none;opacity:1}
.rvl .panel{position:absolute;left:16px;top:415px;width:697px;height:601px;border-radius:34px;background:var(--rvl-panel);border:1px solid var(--rvl-line);z-index:1;opacity:0}
.rvl .tabs{position:absolute;left:0;right:0;top:0;height:92px;border-bottom:1px solid var(--rvl-line)}
.rvl .tab{position:absolute;top:36px;cursor:pointer}
.rvl .tab b{display:block;font-size:12px;font-weight:400;color:var(--rvl-ink);transition:color .25s}
.rvl .tab small{display:block;margin-top:6px;font-size:10.5px;color:var(--rvl-muted)}
.rvl .tab.off b{color:var(--rvl-muted)}
.rvl .bar{position:absolute;bottom:-1px;height:1.5px;overflow:hidden}
.rvl .bar i{position:absolute;inset:0 auto 0 0;width:0;background:var(--rvl-accent)}
.rvl .copy{position:absolute;left:33px;top:350px}
.rvl .copy h3{position:relative;top:9px;font-size:50px;line-height:1;color:var(--rvl-ink)}
.rvl .copy p{margin-top:32px;font-size:14px;line-height:18px;color:var(--rvl-muted);letter-spacing:-.005em}
.rvl .copy a{position:absolute;left:0;top:158px;height:58px;padding:0 30px;border-radius:9px;background:var(--rvl-accent);color:var(--rvl-on-accent);display:grid;place-items:center;font-size:14px;white-space:nowrap;cursor:pointer;text-decoration:none}
.rvl .pic{position:absolute;left:727px;top:415px;width:697px;height:601px;border-radius:38px;overflow:hidden;z-index:1;background:var(--rvl-panel-2);border:1px solid var(--rvl-line);opacity:0}
.rvl .visual,.rvl .visual-fg{position:absolute;left:0;width:698px;background-repeat:no-repeat;transform-origin:50% 100%}
.rvl .visual{top:0;height:601px;background-image:url(/landing/venue-visual.svg);background-size:698px 601px}
.rvl .visual-fg{top:300px;height:301px;background-image:url(/landing/venue-visual-fg.svg);background-size:698px 301px;z-index:3;pointer-events:none}
.dark .rvl .backdrop{background-image:url(/landing/venue-backdrop-dark.svg)}
.dark .rvl .foreground{background-image:url(/landing/venue-foreground-dark.svg)}
.dark .rvl .visual{background-image:url(/landing/venue-visual-dark.svg)}
.dark .rvl .visual-fg{background-image:url(/landing/venue-visual-fg-dark.svg)}
.rvl .glass{position:absolute;left:187px;top:85px;width:351px;height:345px;border-radius:24px;background:var(--rvl-glass);border:1px solid var(--rvl-line);backdrop-filter:blur(14px);z-index:2;box-shadow:0 20px 50px -30px var(--rvl-shadow)}
.rvl .ch{position:absolute;left:20px;top:23px;height:41px;padding:0 7px;display:flex;align-items:center;gap:8px;background:var(--rvl-panel-2);border:1px solid var(--rvl-line);border-radius:9px}
.rvl .ch span{width:26px;height:26px;border-radius:6px;display:grid;place-items:center;font-size:9px;font-weight:600;color:var(--rvl-muted)}
.rvl .ch span.on{background:var(--rvl-accent);color:var(--rvl-on-accent)}
.rvl .gav{position:absolute;left:22px;top:89px;width:31px;height:31px;border-radius:50%;background:#ddd center/cover;box-shadow:0 0 0 2px var(--rvl-panel-2)}
.rvl .gav::after{content:"";position:absolute;right:-1px;top:1px;width:7px;height:7px;border-radius:50%;background:var(--rvl-accent);box-shadow:0 0 0 1.5px var(--rvl-panel-2)}
.rvl .ints{position:absolute;left:140px;top:92px;width:416px;display:grid;grid-template-columns:1fr 1fr;gap:6px;z-index:2}
.rvl .int{height:68px;border-radius:5px;background:var(--rvl-panel);border:1px solid var(--rvl-line);display:flex;align-items:center;gap:12px;padding:0 13px}
.rvl .int .ic{width:40px;height:40px;border-radius:8px;background:var(--rvl-panel-2);color:var(--rvl-accent);display:grid;place-items:center;font-size:19px}
.rvl .int b{display:block;font-size:13.5px;font-weight:500;letter-spacing:-.02em;color:var(--rvl-ink)}
.rvl .int small{display:block;font-size:12.5px;color:var(--rvl-muted);margin-top:2px}
.rvl .wire{position:absolute;left:347px;top:316px;width:1px;height:35px;background:linear-gradient(var(--rvl-line),var(--rvl-accent));z-index:2;transform-origin:50% 0}
.rvl .ai{position:absolute;left:261px;top:351px;width:171px;height:53px;border-radius:11px;padding:2px;background:linear-gradient(90deg,var(--rvl-accent),var(--rvl-warn));z-index:2}
.rvl .ai div{height:100%;border-radius:9px;background:var(--rvl-panel);display:flex;align-items:center;justify-content:center;gap:10px}
.rvl .ai .ok{width:22px;height:22px;border-radius:50%;background:var(--rvl-panel-2);color:var(--rvl-accent);font-size:13px;display:grid;place-items:center;flex:0 0 auto}
.rvl .ai b{font-size:12.5px;font-weight:500;letter-spacing:-.02em;color:var(--rvl-ink)}
.rvl{position:relative;width:100%;height:100vh;overflow-x:hidden;overflow-y:auto;scrollbar-width:none;overscroll-behavior:auto;background:var(--rvl-bg)}
.rvl-body{margin:0 auto;position:relative}
.rvl .stage{top:var(--st,0px)}`;

const MARKUP = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="grid" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="2" fill="currentColor"/><rect x="14" y="3" width="7" height="7" rx="2" fill="currentColor"/><rect x="3" y="14" width="7" height="7" rx="2" fill="currentColor"/><rect x="14" y="14" width="7" height="7" rx="2" fill="currentColor"/></symbol>
<symbol id="chat" viewBox="0 0 24 24"><path fill="currentColor" d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-7l-5 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/></symbol>
<symbol id="dl" viewBox="0 0 24 24"><path fill="currentColor" d="M11 3h2v9.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4L11 12.2V3ZM4 19h16v2H4v-2Z"/></symbol>
<symbol id="loader" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 1 0 10 10h-2a8 8 0 1 1-8-8V2Z"/></symbol>
<symbol id="globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" fill="none" stroke="currentColor" stroke-width="2"/></symbol>
<symbol id="mail" viewBox="0 0 24 24"><path fill="currentColor" d="M3.5 4.5h17A1.5 1.5 0 0 1 22 6v12a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18V6a1.5 1.5 0 0 1 1.5-1.5Zm.9 2L12 12.1l7.6-5.6H4.4Z"/></symbol>
<symbol id="camera" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M8.2 4.6 9.5 3h5l1.3 1.6H19A2.5 2.5 0 0 1 21.5 7v11A2.5 2.5 0 0 1 19 20.5H5A2.5 2.5 0 0 1 2.5 18V7A2.5 2.5 0 0 1 5 4.6h3.2ZM12 8a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2.2a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6Z" clip-rule="evenodd"/></symbol>
</defs></svg>
<div class="stage">
  <section class="hero" id="hero">
    <div class="scene" id="scene">
      <div class="backdrop"></div>
      <div class="crm" id="crm">
        <div class="who"><span class="who-mark"><img src="/brand/ravlo-mark-white.png" alt=""></span><div><b>Pernikahan Andi &amp; Sari</b><small>wedding project</small></div></div>
        <div class="board"><em>Page:</em>Rundown<svg class="i"><use href="#dl"/></svg></div>
        <div class="sc s1"><span class="lb">Sesi</span><span class="ct">23 sesi</span>
          <div class="num n1">12<small>siap</small></div>
          <div class="num n2">10<small>berjalan</small></div>
          <div class="num n3">1<small>mundur</small></div>
        </div>
        <div class="sc s2"><span class="lb">Update tersinkron</span><span class="ct">hari ini</span><div class="big">1 284</div></div>
        <div class="avs">
          <i style="top:15px;background-image:url(/landing/avatar-1.svg)"></i>
          <i style="top:53px;background:var(--rvl-accent);color:var(--rvl-on-accent);font-size:10px;font-weight:600">RV</i>
          <i style="top:91px;background:var(--rvl-warn);color:var(--rvl-dim);font-size:9px;font-weight:600">MC</i>
          <i style="top:129px;background-image:url(/landing/avatar-2.svg)"></i>
        </div>
        <div class="chat">
          <div class="msg" style="left:14px;top:15px;width:268px"><div class="t">Dewi <span>#vendor</span><svg class="i"><use href="#chat"/></svg></div><p><b>@show_director</b> akad molor 15 menit?</p></div>
          <div class="lookup" style="right:17px;top:72px"><svg class="i" id="spin"><use href="#loader"/></svg>Menyinkronkan vendor</div>
          <div class="found" id="found" style="left:56px;top:100px;width:226px"><p>Selesai ✅</p><p>Semua sesi setelah akad digeser +15 menit.</p><p>32 vendor langsung menerima update.</p></div>
        </div>
        <div class="cur" id="cur"><svg viewBox="0 0 16 16"><path d="M2 1.5l11.5 6.2-5.2 1.3-2.4 4.9z" fill="var(--rvl-accent)" stroke="var(--rvl-on-accent)" stroke-width="1.2" stroke-linejoin="round"/></svg><span>Show Director</span></div>
      </div>
      <div class="foreground"></div>
    </div>

    <nav class="nav" id="nav"><a class="logo" id="logo" href="/"><img class="lockup" src="/brand/ravlo-lockup-black.png" alt="Ravlo"></a><div class="pill"><button type="button" class="pb on" id="pb0">Rundown</button><button type="button" class="pb" id="pb1">Brief</button><button type="button" class="pb" id="pb2">Portal</button><a class="pb" href="#fitur">Fitur</a><a class="pb" href="#harga">Harga</a><a class="pb" href="#faq">FAQ</a></div><a class="wl" id="wl" href="/register">Masuk</a></nav>

    <div class="badge" id="badge">Dibuat untuk EO/WO Indonesia <span class="mk">R</span><span class="mono">rundown · brief · termin</span></div>
    <h1 class="h1 serif" id="h1"><span>Rundown acara</span><span>yang tidak pernah kacau.</span><span>Satu klik, semua sinkron.</span></h1>
    <a class="cta" id="cta" href="/register">Mulai gratis</a>
    <div class="hint" id="hint"><i></i></div>
    <h2 class="h2 serif" id="h2"><span>Satu klik geser jadwal.</span><span>Semua vendor langsung tahu.</span></h2>
  </section>

  <section class="panel" id="panel">
    <div class="tabs" id="tabs">
      <div class="tab" id="tab0" style="left:33px"><b>Live Rundown</b><small>Auto-shift &amp; undo</small></div>
      <div class="tab off" id="tab1" style="left:253px"><b>Brief &amp; Termin</b><small>Kunci H-3 &amp; change request</small></div>
      <div class="tab off" id="tab2" style="left:473px"><b>Portal Klien</b><small>Tanpa login, cukup PIN</small></div>
      <div class="bar" id="bar0" style="left:0;width:232px"><i></i></div>
      <div class="bar" id="bar1" style="left:232px;width:232px"><i></i></div>
      <div class="bar" id="bar2" style="left:464px;width:232px"><i></i></div>
    </div>
    <div class="copy" id="copyA">
      <h3 class="serif">Live Rundown</h3>
      <p>Geser sesi +5, +15, atau +30 menit.<br>Berhenti di fixed anchor, dan vendor<br>melihat update tanpa refresh.</p>
      <a id="ctaA" href="/register">Coba live rundown</a>
    </div>
    <div class="copy" id="copyB">
      <h3 class="serif">Brief &amp; Termin</h3>
      <p>Kunci brief H-3, catat change request<br>berbayar, dan pantau termin klien.<br>Portal klien tanpa login, cukup PIN.</p>
      <a id="ctaB" href="/register">Mulai gratis</a>
    </div>
    <div class="copy" id="copyC" style="opacity:0">
      <h3 class="serif">Portal Klien</h3>
      <p>Satu link untuk brief, rundown, dan<br>termin. Klien membuka tanpa akun,<br>cukup PIN 4 digit.</p>
      <a id="ctaC" href="/register">Coba portal klien</a>
    </div>
  </section>

  <section class="pic" id="pic">
    <div class="visual" id="visual"></div>
    <div class="glass" id="glass">
      <div class="ch"><span class="on">MC</span><span>KT</span><span>SD</span><span>FV</span><span>DK</span></div>
      <span class="gav" style="background-image:url(/landing/avatar-3.svg)"></span>
      <div class="msg" id="gmsg" style="left:58px;top:89px;width:269px;background:var(--rvl-panel-2)"><div class="t">Andi &amp; Sari <span>#portal</span><svg class="i"><use href="#chat"/></svg></div><p><b>@ravlo</b> kirim link termin DP</p></div>
      <div class="lookup" id="glook" style="right:24px;top:145px"><svg class="i" id="spin2"><use href="#loader"/></svg>Menyiapkan link portal</div>
      <div class="found" id="gfound" style="left:103px;top:174px;width:224px"><p>Terkirim ✅</p><p>Link portal, brief, dan termin DP sudah masuk WhatsApp klien.</p><p>Klien buka tanpa login, cukup PIN 4 digit.</p></div>
    </div>
    <div id="intg">
      <div class="ints">
        <div class="int"><span class="ic"><svg class="i"><use href="#chat"/></svg></span><div><b>WhatsApp</b><small>Pesan &amp; reminder</small></div></div>
        <div class="int"><span class="ic"><svg class="i"><use href="#globe"/></svg></span><div><b>Midtrans</b><small>QRIS &amp; VA</small></div></div>
        <div class="int"><span class="ic"><svg class="i"><use href="#dl"/></svg></span><div><b>Excel</b><small>Import rundown</small></div></div>
        <div class="int"><span class="ic"><svg class="i"><use href="#grid"/></svg></span><div><b>Drive</b><small>Kontrak &amp; moodboard</small></div></div>
        <div class="int"><span class="ic"><svg class="i"><use href="#camera"/></svg></span><div><b>Instagram</b><small>Brief visual</small></div></div>
        <div class="int"><span class="ic"><svg class="i"><use href="#mail"/></svg></span><div><b>Email</b><small>Undangan &amp; kuitansi</small></div></div>
      </div>
      <div class="wire" id="wire"></div>
      <div class="ai" id="ai"><div><span class="ok">✓</span><b>32 vendor tersinkron</b></div></div>
    </div>
    <div class="visual-fg" id="visualFg"></div>
  </section>
</div>`;

type RunOptions = {
    registerHref: string;
    primaryHref: string;
    primaryLabel: string;
    ctaLabel: string;
};

function run(root: HTMLElement, scroller: HTMLElement, opts: RunOptions): () => void {
    const $ = (id: string): HTMLElement => root.querySelector<HTMLElement>('#' + id)!,
        D = scroller,
        all = (q: string): HTMLElement[] => Array.from(root.querySelectorAll<HTMLElement>(q));
    const hero = $('hero'),
        scene = $('scene'),
        nav = $('nav'),
        logo = $('logo'),
        badge = $('badge'),
        h1s = Array.from($('h1').children) as HTMLElement[],
        cta = $('cta') as HTMLAnchorElement,
        hint = $('hint'),
        crm = $('crm'),
        cur = $('cur'),
        spin = $('spin'),
        fps = Array.from($('found').children) as HTMLElement[],
        h2s = Array.from($('h2').children) as HTMLElement[],
        h2 = $('h2'),
        panel = $('panel'),
        tabs = $('tabs'),
        tab0 = $('tab0'),
        tab1 = $('tab1'),
        tab2 = $('tab2'),
        bar0 = $('bar0').firstElementChild as HTMLElement,
        bar1 = $('bar1').firstElementChild as HTMLElement,
        bar2 = $('bar2').firstElementChild as HTMLElement,
        copyA = $('copyA'),
        copyB = $('copyB'),
        copyC = $('copyC'),
        pic = $('pic'),
        visual = $('visual'),
        visualFg = $('visualFg'),
        glass = $('glass'),
        gmsg = $('gmsg'),
        glook = $('glook'),
        spin2 = $('spin2'),
        gfound = $('gfound'),
        gfs = Array.from(gfound.children) as HTMLElement[],
        ints = all('.int'),
        wire = $('wire'),
        ai = $('ai'),
        wl = $('wl') as HTMLAnchorElement,
        navLinks = Array.from(nav.querySelectorAll<HTMLAnchorElement>('.pill a.pb')),
        pb0 = $('pb0'),
        pb1 = $('pb1'),
        pb2 = $('pb2'),
        ctaA = $('ctaA') as HTMLAnchorElement,
        ctaB = $('ctaB') as HTMLAnchorElement,
        ctaC = $('ctaC') as HTMLAnchorElement;
    wl.href = opts.primaryHref;
    wl.textContent = opts.primaryLabel;
    cta.href = opts.registerHref;
    cta.textContent = opts.ctaLabel;
    ctaA.href = opts.registerHref;
    ctaB.href = opts.registerHref;
    ctaC.href = opts.registerHref;
    function cl(x: number): number {
        return x < 0 ? 0 : x > 1 ? 1 : x;
    }
    function p(t: number, a: number, b: number): number {
        return cl((t - a) / (b - a));
    }
    function eo(x: number): number {
        return 1 - Math.pow(1 - x, 3);
    }
    function eio(x: number): number {
        return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    }
    function blur(el: HTMLElement, k: number, amt?: number, dy?: number, o?: number) {
        el.style.opacity = (o == null ? k : k * o).toFixed(3);
        el.style.filter = 'blur(' + ((1 - k) * (amt || 14)).toFixed(2) + 'px)';
        el.style.transform = 'translateY(' + ((1 - k) * 10 + (dy || 0)).toFixed(2) + 'px)';
    }
    function reveal(el: HTMLElement, k: number) {
        el.style.opacity = k.toFixed(3);
        el.style.maxHeight = (k * 40).toFixed(1) + 'px';
        el.style.marginTop = el.previousElementSibling ? (k * 12).toFixed(1) + 'px' : '0';
        el.style.filter = 'blur(' + ((1 - k) * 4).toFixed(2) + 'px)';
    }
    const INTRO = 2.6,
        SPLIT = 0.74;
    // t: seconds since load (plays once); s: scroll progress 0..1 through the whole story
    function render(t: number, s: number) {
        /* ---- load: the backdrop opens, nav, badge, headline line by line, CTA, the card rises behind the stage ---- */
        const grow = eo(p(t, 0.1, 0.9)),
            collapse = eio(p(s, 0.2, 0.32));
        hero.style.height = (1000 * grow - 636 * collapse).toFixed(1) + 'px';
        nav.style.opacity = eo(p(t, 0.72, 1)).toFixed(3);
        logo.style.transform = 'scale(' + (0.86 + 0.14 * eo(p(t, 0.72, 1.15))).toFixed(3) + ')';
        /* ---- scroll 1: the copy lifts away, the card climbs out of the stage while the portal message appears ---- */
        const out = 1 - eio(p(s, 0.015, 0.1)),
            lift = -110 * eio(p(s, 0, 0.12));
        blur(badge, eo(p(t, 0.95, 1.3)), 14, lift * 1.2, out);
        blur(h1s[0], eo(p(t, 1.1, 1.65)), 14, lift, out);
        blur(h1s[1], eo(p(t, 1.32, 1.87)), 14, lift * 0.9, out);
        blur(h1s[2], eo(p(t, 1.55, 2.1)), 14, lift * 0.8, out);
        blur(cta, eo(p(t, 1.85, 2.25)), 14, lift * 0.7, out);
        const up = eo(p(t, 1.3, 2.05)),
            climb = eio(p(s, 0.02, 0.13)),
            sink = eio(p(s, 0.17, 0.24));
        crm.style.transform = 'translateY(' + (150 * (1 - up) - 250 * climb + 330 * sink).toFixed(1) + 'px) scale(' + (1 + climb * 0.04).toFixed(4) + ')';
        crm.style.opacity = (up * (1 - p(s, 0.2, 0.25))).toFixed(3);
        scene.style.transform = 'scale(' + (1 + 0.045 * climb * (1 - collapse)).toFixed(4) + ')';
        reveal(fps[1], eo(p(s, 0.07, 0.1)));
        reveal(fps[2], eo(p(s, 0.1, 0.13)));
        spin.style.transform = 'rotate(' + (s * 2400).toFixed(0) + 'deg)';
        const ck = eio(p(s, 0.05, 0.16));
        cur.style.opacity = (eo(p(s, 0.04, 0.07)) * (1 - p(s, 0.17, 0.2))).toFixed(3);
        cur.style.transform = 'translate(' + (612 - 92 * ck).toFixed(1) + 'px,' + (40 + 266 * ck).toFixed(1) + 'px)';
        hint.style.opacity = (p(t, 2.2, 2.6) * (1 - p(s, 0, 0.015))).toFixed(3);
        /* ---- scroll 2: the hero folds into the header band, the second headline arrives ---- */
        h2.style.opacity = s > 0.27 ? '1' : '0';
        blur(h2s[0], eo(p(s, 0.28, 0.33)));
        blur(h2s[1], eo(p(s, 0.3, 0.35)));
        const pk = eo(p(s, 0.32, 0.4));
        pic.style.opacity = pk.toFixed(3);
        pic.style.filter = 'blur(' + ((1 - pk) * 10).toFixed(2) + 'px) brightness(' + (1 + (1 - pk) * 0.25).toFixed(3) + ')';
        panel.style.opacity = eo(p(s, 0.34, 0.4)).toFixed(3);
        tabs.style.opacity = eo(p(s, 0.36, 0.42)).toFixed(3);
        /* ---- scroll 3: the portal message, the sync, the reply ---- */
        const sw = eio(p(s, SPLIT - 0.035, SPLIT + 0.035));
        const ak = eo(p(s, 0.38, 0.44));
        const portalK = eo(p(s, 0.88, 0.94));
        copyA.style.opacity = (ak * (1 - sw)).toFixed(3);
        copyA.style.transform = 'translateY(' + ((1 - ak) * 10 - sw * 14).toFixed(1) + 'px)';
        copyA.style.filter = 'blur(' + ((1 - ak) * 6 + sw * 8).toFixed(2) + 'px)';
        copyB.style.opacity = (sw * (1 - portalK)).toFixed(3);
        copyB.style.transform = 'translateY(' + ((1 - sw) * 14).toFixed(1) + 'px)';
        copyB.style.filter = 'blur(' + ((1 - sw) * 8 + portalK * 8).toFixed(2) + 'px)';
        copyC.style.opacity = portalK.toFixed(3);
        copyC.style.transform = 'translateY(' + ((1 - portalK) * 14).toFixed(1) + 'px)';
        copyC.style.filter = 'blur(' + ((1 - portalK) * 8).toFixed(2) + 'px)';
        tab0.classList.toggle('off', sw > 0.5);
        tab1.classList.toggle('off', sw <= 0.5 || portalK > 0.5);
        tab2.classList.toggle('off', portalK <= 0.5);
        const gk = eo(p(s, 0.4, 0.47)),
            go = 1 - sw;
        glass.style.opacity = (gk * go).toFixed(3);
        glass.style.transform = 'translateY(' + ((1 - gk) * 16).toFixed(1) + 'px) scale(' + (0.97 + gk * 0.03 - sw * 0.03).toFixed(4) + ')';
        glass.style.filter = 'blur(' + ((1 - gk) * 8 + sw * 8).toFixed(2) + 'px)';
        blur(gmsg, eo(p(s, 0.45, 0.49)), 6, -2);
        blur(glook, eo(p(s, 0.5, 0.53)), 6, -4);
        const fk = eo(p(s, 0.54, 0.58));
        gfound.style.opacity = fk.toFixed(3);
        gfound.style.transform = 'translateY(' + ((1 - fk) * 8).toFixed(1) + 'px)';
        reveal(gfs[1], eo(p(s, 0.59, 0.63)));
        reveal(gfs[2], eo(p(s, 0.64, 0.68)));
        spin2.style.transform = 'rotate(' + (s * 2400).toFixed(0) + 'deg)';
        /* ---- scroll 4: the integration grid staggers in, then the sync badge ---- */
        ints.forEach(function (el, i) {
            const k = eo(p(s, SPLIT + 0.02 + i * 0.022, SPLIT + 0.09 + i * 0.022));
            el.style.opacity = k.toFixed(3);
            el.style.transform = 'translateY(' + ((1 - k) * 14).toFixed(1) + 'px) scale(' + (0.96 + k * 0.04).toFixed(4) + ')';
            el.style.filter = 'blur(' + ((1 - k) * 6).toFixed(2) + 'px)';
        });
        const wk = eo(p(s, 0.9, 0.94));
        wire.style.opacity = wk.toFixed(3);
        wire.style.transform = 'scaleY(' + wk.toFixed(3) + ')';
        const mk = eo(p(s, 0.92, 0.98));
        ai.style.opacity = mk.toFixed(3);
        ai.style.transform = 'translateY(' + ((1 - mk) * 10).toFixed(1) + 'px)';
        ai.style.filter = 'blur(' + ((1 - mk) * 6).toFixed(2) + 'px)';
        bar0.style.width = (sw <= 0.5 ? p(s, 0.4, SPLIT) * 100 : 0).toFixed(2) + '%';
        bar1.style.width = (sw > 0.5 && portalK <= 0.5 ? p(s, SPLIT, 1) * 100 : 0).toFixed(2) + '%';
        bar2.style.width = (portalK > 0.5 ? p(s, 0.9, 1) * 100 : 0).toFixed(2) + '%';
        const rz = 'scale(' + (1 + 0.04 * p(s, 0.4, 1)).toFixed(4) + ')';
        visual.style.transform = rz;
        visualFg.style.transform = rz;
        pb0.classList.toggle('on', s < 0.74);
        pb1.classList.toggle('on', s >= 0.74 && s < 0.9);
        pb2.classList.toggle('on', s >= 0.9);
    }
    const t0 = performance.now();
    let sT = 0,
        sC = 0,
        raf = 0;
    function max(): number {
        return Math.max(1, D.scrollHeight - D.clientHeight);
    }
    function tick(now: number) {
        const t = (now - t0) / 1000;
        sT = cl(D.scrollTop / max());
        sC += (sT - sC) * 0.12;
        if (Math.abs(sT - sC) < 0.0003) sC = sT;
        render(t, sC);
        raf = t < INTRO || sC !== sT ? requestAnimationFrame(tick) : 0;
    }
    function wake(): void {
        if (!raf) raf = requestAnimationFrame(tick);
    }
    D.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    // the tabs jump the scroll to their part of the story
    function go(s: number) {
        D.scrollTo({ top: s * max(), behavior: 'smooth' });
    }
    tab0.onclick = function () {
        go(0.66);
    };
    tab1.onclick = function () {
        go(0.82);
    };
    tab2.onclick = function () {
        go(1);
    };
    pb0.onclick = function () {
        go(0.33);
    };
    pb1.onclick = function () {
        go(0.82);
    };
    pb2.onclick = function () {
        go(1);
    };
    function jumpToSection(event: Event): void {
        const link = event.currentTarget as HTMLAnchorElement;
        const id = (link.getAttribute('href') || '').replace('#', '');
        const target = document.getElementById(id);

        if (!target) {
            return;
        }

        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.replaceState(null, '', '#' + id);
    }
    navLinks.forEach((link) => link.addEventListener('click', jumpToSection));
    raf = requestAnimationFrame(tick);
    return function () {
        cancelAnimationFrame(raf);
        D.removeEventListener('scroll', wake);
        window.removeEventListener('resize', wake);
        tab0.onclick = tab1.onclick = tab2.onclick = null;
        pb0.onclick = pb1.onclick = pb2.onclick = null;
        navLinks.forEach((link) => link.removeEventListener('click', jumpToSection));
    };
}

export function RavloLandingScroll({
    className = '',
    registerHref = '/register',
    primaryHref = '/login',
    primaryLabel = 'Masuk',
    ctaLabel = 'Mulai gratis',
}: RavloLandingScrollProps) {
    const box = useRef<HTMLDivElement>(null);
    const page = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const el = box.current!,
            pg = page.current!;
        pg.innerHTML = MARKUP;
        const fit = () => {
            const z = Math.min(el.clientWidth / W, el.clientHeight / H) || 1;
            const vh = el.clientHeight / z;
            pg.style.setProperty('zoom', String(z));
            pg.style.height = STORY + Math.max(vh, H) + 'px';
            pg.style.setProperty('--st', Math.max(0, (vh - H) / 2) + 'px');
        };
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        fit();
        const stop = run(el, el, { registerHref, primaryHref, primaryLabel, ctaLabel });
        return () => {
            stop();
            ro.disconnect();
        };
    }, [registerHref, primaryHref, primaryLabel, ctaLabel]);

    return (
        <div ref={box} className={`rvl dashboard-theme ${className}`}>
            <style>{CSS}</style>
            <div ref={page} className="rvl-body" />
        </div>
    );
}

export default RavloLandingScroll;
