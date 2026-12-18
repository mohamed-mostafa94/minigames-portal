@@HEAD@@
<head><script data-fx="themeboot">try{var m=localStorage.getItem('bg_theme');if(m!=='light'&&m!=='dark'){m=(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';}document.documentElement.setAttribute('data-theme',m);}catch(e){}</script>
<script>try{var bgT=localStorage.getItem('bg_theme');if(bgT!=='light'&&bgT!=='dark'){bgT=(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';}document.documentElement.setAttribute('data-theme',bgT);}catch(e){}</script>

@@PLATFORM@@
<meta charset="utf-8">
@@BUILD@@
@@DEPLOY@@
@@VIEWPORT@@
@@TITLE@@
@@DESC@@
@@CANONICAL@@
@@HREFLANG@@
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Box Games">
<meta property="og:locale" content="fr_FR">
@@OG_TITLE@@
@@OG_DESC@@
@@OG_URL@@
@@OG_IMAGE@@
<meta name="twitter:card" content="summary_large_image">
@@TW_TITLE@@
@@TW_DESC@@
<link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48.png">
<link rel="icon" type="image/png" sizes="96x96" href="/assets/favicon-96.png">
<link rel="icon" type="image/png" sizes="192x192" href="/assets/favicon-192.png">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon-180.png">
@@THEME_COLOR@@
<link rel="manifest" href="/site.webmanifest">
@@PRELOAD_IMAGE@@
<style>*{box-sizing:border-box}html{min-height:100%;background:var(--bg)}body{min-height:100vh;margin:0;font-family:'Noto Kufi Arabic','Segoe UI',Tahoma,Arial,sans-serif;background:var(--bg);color:var(--txt);line-height:1.8}body.playing{overflow:hidden}.wrap{max-width:1060px;margin:0 auto;padding:18px 16px 0}nav.crumbs{font-size:13.5px;color:var(--txt);opacity:.92;margin:10px 0 12px}nav.crumbs a{color:var(--txt);text-decoration:none;border-bottom:1px solid var(--line)}nav.crumbs a:hover{color:var(--acc);border-color:var(--acc)}nav.crumbs a{color:var(--dim);text-decoration:none}h1{font-size:24px;line-height:1.5;margin:6px 0 2px}.lede{color:var(--dim);margin:0 0 6px;font-size:15px}.altnames{font-size:12.5px;color:var(--dim);opacity:.8;margin:0 0 16px}h2.sec{font-size:20px;margin:38px 0 10px;padding-right:12px;border-right:4px solid var(--acc)}[dir="ltr"] h2.sec{padding-right:0;padding-left:12px;border-right:0;border-left:4px solid var(--acc)}h3{font-size:16px;margin:18px 0 6px;color:var(--acc)}p,li{font-size:15.5px}a{color:var(--acc)}.layout{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,3fr);gap:16px;align-items:start}.stage{position:sticky;top:14px;background:var(--bg);border:1px solid var(--line);border-radius:18px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.45)}.stage-bar{display:flex;align-items:center;gap:10px;padding:9px 12px;background:var(--glass);border-bottom:1px solid var(--line)}.chip{background:rgba(45,212,191,.14);color:var(--teal);border:1px solid rgba(45,212,191,.4);font-size:12px;padding:2px 10px;border-radius:999px;white-space:nowrap}.stage-title{font-size:15px;font-weight:700;margin:0;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bar-btn{border:1px solid var(--line);background:var(--glass);color:var(--txt);font-family:inherit;font-size:13px;padding:5px 12px;border-radius:10px;cursor:pointer;white-space:nowrap}.bar-btn:hover{border-color:var(--acc)}.stage-frame{position:relative;@@ASPECT2@@;background:var(--bg);margin-inline:auto}.stage-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}.poster{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;cursor:pointer;border:0;width:100%;background-color:#0B1220;color:#fff;font-family:inherit;overflow:hidden}.poster-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.stage-port .poster-bg{top:0;bottom:auto;height:100%;object-fit:cover;object-position:50% 100%}.poster-veil{position:absolute;inset:0;background:linear-gradient(rgba(13,7,36,.45),rgba(13,7,36,.82))}.poster .play-circle,.poster .play-label,.poster .play-sub{position:relative;z-index:1}.poster .play-circle{width:clamp(34px,22%,76px);height:auto;aspect-ratio:1/1;border-radius:50%;background:var(--acc);display:flex;align-items:center;justify-content:center;box-shadow:0 10px 30px rgba(255,122,69,.5);transition:transform .15s}.poster:hover .play-circle{transform:scale(1.08)}.poster .play-circle svg{width:40%;height:auto;aspect-ratio:1/1;fill:#fff;margin-right:-4px}[dir="ltr"] .poster .play-circle svg{margin-right:0;margin-left:-4px}.poster .play-label{font-size:17px;font-weight:700;text-shadow:0 2px 8px rgba(0,0,0,.7);padding:0 12px;text-align:center}.poster .play-sub{font-size:12.5px;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.7);padding:0 14px;text-align:center}.icard .sz{display:block;font-size:10.5px;line-height:1.2;color:var(--dim);margin-top:1px}body.playing .stage,.stage:fullscreen{position:fixed;inset:0;z-index:60;border-radius:0;border:0;top:0;display:flex;flex-direction:column}body.playing .stage-bar,.stage:fullscreen .stage-bar{flex:0 0 auto}body.playing .stage-frame,.stage:fullscreen .stage-frame{aspect-ratio:auto;flex:1 1 auto;min-height:0;height:auto}.side{display:flex;flex-direction:column;gap:14px}.info-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px}.info-card h2{font-size:15px;margin:0 0 10px;border:0;padding:0}.info-row{display:flex;justify-content:space-between;gap:10px;font-size:13.5px;padding:7px 0;border-bottom:1px dashed var(--glass)}.info-row:last-child{border-bottom:0}.info-row b{color:var(--dim);font-weight:400}.ctrl{display:flex;align-items:center;gap:8px;font-size:13.5px;padding:6px 0;color:var(--dim)}kbd{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;background:var(--glass);border:1px solid var(--line);border-bottom-width:2px;border-radius:7px;padding:0 6px;font-family:inherit;font-size:14px;font-weight:700;color:#fff}.rail{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:6px 2px 14px;-webkit-overflow-scrolling:touch}.rail::-webkit-scrollbar{height:6px}.rail::-webkit-scrollbar-thumb{background:var(--line);border-radius:3px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:14px}.gcard{scroll-snap-align:start;flex:0 0 150px;background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;text-decoration:none;color:var(--txt);transition:transform .15s,border-color .15s;position:relative;display:block}.gcard.big{flex:none}.gcard:hover{transform:translateY(-3px);border-color:var(--acc)}.gcard img{width:100%;aspect-ratio:16/10;height:auto;object-fit:contain;background:var(--card);display:block}.gcard .nm{display:block;font-size:14px;font-weight:700;padding:8px 10px 2px}.gcard .ds{display:block;font-size:11.5px;color:var(--dim);padding:0 10px 10px}.gcard .ctalink{display:block;font-size:12px;color:var(--acc);font-weight:700;padding:0 10px 12px}.gcard .soon{position:absolute;top:8px;left:8px;background:var(--card);border:1px solid var(--line);font-size:11px;padding:2px 8px;border-radius:999px;color:var(--dim)}figure{margin:18px 0}figure img{width:100%;max-width:100%;height:auto;border-radius:12px;border:1px solid var(--line);display:block}figcaption{font-size:13px;color:var(--dim);margin-top:6px}.faq details{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 16px;margin:10px 0}.faq summary{font-weight:700;cursor:pointer;font-size:15.5px}.faq details p{color:var(--dim);margin:8px 0 2px}footer{margin-top:48px;font-size:13px;color:var(--dim);text-align:center}footer a{color:var(--dim)}@media (max-width:820px){.layout{grid-template-columns:1fr}.stage{position:relative;top:0}}.poster[hidden]{display:none}.bar-btn[hidden]{display:none}:root{--acc2:var(--acc)}.hero{text-decoration:none;position:relative;display:flex;align-items:flex-end;border-radius:20px;overflow:hidden;margin:18px 0 26px;border:1px solid var(--line);background:var(--card);min-height:300px}.hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.hero .veil{position:absolute;inset:0;background:linear-gradient(180deg,transparent 0%,rgba(13,11,30,.3) 28%,rgba(13,11,30,.88) 62%,rgba(13,11,30,.97) 100%)}.hero .meta{position:relative;left:0;right:0;bottom:0;padding:16px;width:100%}.hero h2,.hero p{text-shadow:0 2px 10px rgba(0,0,0,.75)}.hero p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.hero .tag{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--acc);background:rgba(139,92,246,.28);border:1px solid rgba(139,92,246,.55);padding:3px 9px;border-radius:999px}.hero h2{font-size:24px;margin:8px 0 4px}.hero p{margin:0 0 12px;color:var(--txt);font-size:13.5px}.hero .play{display:inline-flex;align-items:center;gap:8px;background:linear-gradient(135deg,#FF7043,#FFCA28);color:#22122b;font-weight:800;font-size:15px;padding:12px 22px;border-radius:999px}.shelf{margin:0 0 30px}.shelf-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:4px}.shelf-h h2{min-width:0}.shelf-h a{flex:none}.shelf-h h2{margin:0;font-size:18px}.shelf-h a{font-size:13px;color:var(--acc);font-weight:700;white-space:nowrap}.shelf .sub{margin:0 0 12px;color:var(--dim);font-size:12.5px}.row{display:grid;grid-auto-flow:column;grid-auto-columns:44%;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px;scrollbar-width:none}.row::-webkit-scrollbar{display:none}.tile{position:relative;display:block;scroll-snap-align:start;border-radius:16px;overflow:hidden;border:1px solid var(--line);background:var(--card)}.tile img{width:100%;aspect-ratio:16/10;height:auto;object-fit:cover;display:block}.tile .nm{position:absolute;left:0;right:0;bottom:0;padding:7px 10px;font-size:13px;font-weight:700;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.9);background:rgba(11,9,24,.87);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.grid3 .tile{min-width:0}.grid3 .tile .nm{font-size:12px;padding:6px 7px}.catsec{margin:0 0 30px}.catsec-h{display:flex;align-items:center;gap:8px;margin-bottom:12px}.catsec-h .dot{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font-size:14px;background:rgba(139,92,246,.22);border:1px solid rgba(139,92,246,.45)}.catsec-h h2{margin:0;font-size:17px}.catsec-h a{margin-inline-start:auto;font-size:13px;color:var(--acc);font-weight:700}.ends{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:8px 0 26px}.pill{text-decoration:none;display:inline-flex;align-items:center;gap:8px;padding:12px 20px;border-radius:999px;background:linear-gradient(135deg,#FF7043,#FFCA28);color:#22122b;font-weight:800;font-size:14px}.pill.ghost{background:transparent;color:var(--txt);border:1px solid var(--line)}.bnav{position:fixed;left:0;right:0;bottom:0;z-index:40;display:grid;background:var(--card);border-top:1px solid var(--line);backdrop-filter:blur(10px)}.bnav a,.bnav button{display:flex;flex-direction:column;align-items:center;text-align:center;justify-content:center;color:var(--dim);background:none;border:0;font-family:inherit}.bnav .on{color:var(--acc)}.bnav .ic{line-height:1}body{padding-bottom:74px}@media (min-width:700px){.row{grid-auto-columns:calc((100% - 36px)/4)}.row>*:nth-child(n+5){display:none}.hero{min-height:360px}.hero h2{font-size:34px}.hero .meta{padding:24px}.bnav{display:none}body{padding-bottom:0}}.toast{position:fixed;left:50%;bottom:86px;transform:translateX(-50%) translateY(10px);opacity:0;background:var(--card);border:1px solid var(--line);color:var(--txt);font-size:13px;padding:10px 16px;border-radius:999px;transition:.25s;pointer-events:none;z-index:60}.toast.on{opacity:1;transform:translateX(-50%) translateY(0)}.searchin{width:100%;box-sizing:border-box;margin:6px 0 18px;padding:13px 16px;border-radius:14px;background:var(--card);border:1px solid var(--line);color:var(--txt);font-family:inherit;font-size:15px}.searchin:focus{outline:none;border-color:var(--acc2)}.row{-webkit-overflow-scrolling:touch}.row::after{content:'';flex:0 0 1px}.shelf{position:relative}.shelf::after{content:'';position:absolute;top:44px;bottom:6px;inset-inline-end:0;width:26px;background:linear-gradient(to var(--fade,left),transparent 0%,var(--bg) 100%);pointer-events:none;border-radius:0 12px 12px 0}.hdr{display:flex;align-items:center;gap:14px;padding:10px 0 14px;margin-bottom:4px;position:sticky;top:0;z-index:40;background:linear-gradient(to bottom,var(--bg) 70%,transparent);backdrop-filter:blur(8px)}.hdr .brand{font-weight:800;font-size:18px;letter-spacing:-.2px;color:var(--txt);text-decoration:none;white-space:nowrap}.hnav{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;flex:1}.hnav::-webkit-scrollbar{display:none}.hnav a{color:var(--mut);text-decoration:none;font-size:14px;padding:7px 11px;border-radius:999px;white-space:nowrap}.hnav a:hover{color:var(--txt);background:var(--glass)}.hsearch{flex:0 0 auto;width:38px;height:38px;display:grid;place-items:center;border-radius:50%;color:var(--txt);background:var(--card);border:1px solid var(--line);text-decoration:none}.hsearch:hover{border-color:var(--acc2)}.article p{max-width:70ch}.article h3{margin-top:22px}.article figure{margin:18px 0}.shots-row{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;padding-bottom:6px}.shots-row figure{flex:0 0 86%;scroll-snap-align:start;margin:0}.shots-row img{border-radius:14px}@media (min-width:900px){.shots-row figure{flex-basis:48%}}@media (max-width:560px){.hdr{gap:8px}.hdr .brand{font-size:16px}.hnav a{font-size:13px;padding:6px 8px}.hsearch{width:34px;height:34px}}.chev{display:inline-block;width:7px;height:7px;font-size:0;line-height:0;overflow:hidden;border-right:2px solid currentColor;border-top:2px solid currentColor;transform:rotate(45deg);margin-inline-start:8px;margin-bottom:1px;vertical-align:middle}[dir="rtl"] .chev{transform:rotate(-135deg)}.shelf-h a,.catsec-h a{text-decoration:none;display:inline-flex;align-items:center}.shelf-h a:hover,.catsec-h a:hover{text-decoration:underline}.pageh1{font-size:20px;line-height:1.4;margin:2px 0 14px;font-weight:800;letter-spacing:-.2px;text-wrap:balance}h1,h2{text-wrap:balance}@media (max-width:560px){.pageh1{font-size:17px;margin:0 0 12px}}.searchin::placeholder{color:var(--dim);opacity:.7}.searchin + .igrid{margin-top:16px}:where(a,button,summary,input,[tabindex]):focus-visible{outline:2px solid var(--acc2);outline-offset:2px;border-radius:8px}.searchin:focus-visible{outline:2px solid var(--acc2);outline-offset:1px}.crosslinks{display:flex;flex-wrap:wrap;gap:8px;margin:22px 0 0}.crosslinks a{display:inline-flex;align-items:center;font-size:13.5px;font-weight:700;text-decoration:none;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:9px 16px;color:var(--txt)}.crosslinks a:hover{border-color:var(--acc)}body.playing .bnav{display:none}.rail{align-items:flex-start}.rail .tile{flex:0 0 152px;width:152px}.rail .tile .nm{position:static;background:none;padding:8px 10px 0;font-size:13px}.rail .tile .ds{display:block;font-size:11.5px;color:var(--dim);padding:3px 10px 10px;line-height:1.45}.tile.more{display:grid;place-items:center;aspect-ratio:16/10;background:rgba(139,92,246,.14);border-style:dashed}.tile.more .nm{position:static;background:none;padding:0;font-size:13px;text-align:center}@media (max-width:560px){.hnav{display:none}.hdr{justify-content:space-between}}.rail .tile{display:flex;flex-direction:column}.rail .tile .ds{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}@media (max-width:560px){.hero p{display:none}.hero{min-height:260px}}.langs{display:flex;gap:2px;flex:0 0 auto;align-items:center}.langs a{font-size:12.5px;font-weight:700;color:var(--dim);text-decoration:none;padding:6px 7px;border-radius:8px}.langs a:hover{color:var(--txt);background:var(--glass)}.langs a.on{color:var(--acc);background:rgba(255,122,69,.14)}.foot{margin-top:44px;border-top:1px solid var(--line);padding-top:22px;text-align:start}.foot-cols{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:22px}.foot-brand{font-weight:800;font-size:16px;margin:0 0 6px}.foot-note{color:var(--dim);font-size:13px;margin:0;max-width:34ch}.foot-h{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--dim);margin:0 0 8px}.foot a{display:block;font-size:13.5px;color:var(--txt);text-decoration:none;padding:3px 0}.foot a:hover{color:var(--acc)}.foot a.on{color:var(--acc);font-weight:700}.foot-legal{margin:20px 0 0;font-size:12.5px;color:var(--dim)}@media (max-width:560px){.foot-cols{grid-template-columns:1fr 1fr}.foot-cols>div:first-child{grid-column:1/-1}}.bnav a,.bnav button{text-decoration:none}.herosub{display:none}@media (max-width:560px){.hero p.herosub{display:block;margin:6px 0 12px;font-size:13px;color:var(--txt)}}.shelf-h a,.catsec-h a{padding-inline-end:6px}@@ASPECT@@.stage-frame{container-type:inline-size}@container (max-width:200px){.poster .play-label{display:none !important}}@media (max-width:820px){body.playing .stage{position:fixed;inset:0;z-index:60;border-radius:0;border:0;width:100% !important;max-width:none !important;padding:0}body.playing .stage-frame{aspect-ratio:auto;flex:1 1 auto;min-height:0;height:auto;width:100%}body.playing .stage-frame iframe{width:100%;height:100%}body.playing .stage:not(.stage-self){width:100% !important;max-width:100% !important}body.playing{overflow:hidden}}.stage-foot{display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 10px;border-top:1px solid var(--line);background:var(--card);border-radius:0 0 14px 14px}.stage-foot .bar-btn{background:var(--glass);border:1px solid var(--line);color:var(--txt);font:700 13px/1 inherit;padding:9px 16px;border-radius:999px;cursor:pointer}@media (max-width:820px){body.playing .lede,body.playing .altnames{display:none}body.playing h1{font-size:20px;line-height:1.25;margin:6px 0 10px}body.playing .layout{margin-top:0}body.playing .stage-bar{padding:8px 10px}}@media (min-width:821px){.stage{@@ASPECT_WIDE@@;justify-self:center}.stage-frame{width:100%}}@media (max-width:820px){body.playing .stage:not(.stage-self) .stage-frame{@@ASPECT3@@}}@media (max-width:820px){body.playing .stage:not(.stage-self){width:min(100%,calc((100vh - 220px) * var(--garp,0.75)));justify-self:center}body.playing .stage:not(.stage-self) .stage-frame{width:100%}}@media (max-width:820px){body.playing .stage-bar .chip{display:none}body.playing .stage-title{font-size:16px}}body.playing .stage{width:100% !important;max-width:none !important;background:var(--bg,#0d0b1e)}body.playing .stage-frame{flex:0 0 auto;margin:auto;@@ASPECT4@@)}@media (max-width:820px){body.playing .stage:not(.stage-self){max-width:100%}}.article{max-width:70ch}.article p{max-width:100%}.article figure{max-width:100%}.article .shots-row figure:only-child{flex:1 1 100%}@media (orientation:landscape) and (max-height:520px){body.playing .stage .stage-foot{display:none}body.playing .stage .stage-bar{display:block;height:0;min-height:0;padding:0;margin:0;border:0;background:none;overflow:visible}body.playing .stage .stage-bar .stage-title,body.playing .stage .stage-bar .chip{display:none}body.playing .stage .stage-bar .bar-btn{position:fixed;top:8px;inset-inline-end:8px;z-index:2147483000;padding:8px 14px;font-size:13px;opacity:.88;background:rgba(13,11,30,.82);color:#fff;border:1px solid rgba(255,255,255,.35)}body.playing .stage{padding:0}}@font-face{font-family:'Cairo';font-style:normal;font-weight:400 700;font-display:swap;src:url('/assets/fonts/cairo-arabic.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC}@font-face{font-family:'Cairo';font-style:normal;font-weight:400 700;font-display:swap;src:url('/assets/fonts/cairo-latin.woff2') format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}html[lang="ar"] body,html[lang="ar"] button,html[lang="ar"] input,html[lang="ar"] select,html[lang="ar"] textarea{font-family:'Cairo','Noto Kufi Arabic','Segoe UI',Tahoma,Arial,sans-serif}.rail .tile,.rail .tile:hover{text-decoration:none;color:var(--txt)}.rail .tile .nm,.rail .tile .ds{text-decoration:none}.rail .tile>*{flex-shrink:0}.rail .tile .nm{white-space:normal;line-height:1.3}.rail .tile .ds{padding:3px 10px 0;margin-bottom:10px;line-height:1.45;max-height:calc(2 * 1.45em + 3px)}.turn-cue{display:none}@media (max-width:820px) and (orientation:portrait){.turn-cue{display:flex;align-items:center;justify-content:center;gap:8px;margin:0;padding:10px 12px;background:rgba(255,202,40,.12);border-bottom:1px solid rgba(255,202,40,.4);color:var(--acc);font-size:14px;font-weight:700;text-align:center;line-height:1.35}}.lm-wrap{text-align:center;margin:18px 0 8px}.lm-btn{background:#7c3aed;color:#fff;border:0;border-radius:999px;padding:12px 26px;font:inherit;font-weight:700;cursor:pointer}.lm-btn:hover{background:var(--acc)}.lm-btn[hidden]{display:none}.chips{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 18px}.chip-l{padding:7px 14px;border-radius:999px;border:1px solid var(--line);background:var(--glass);color:var(--txt);font-size:13px;text-decoration:none}.chip-l:hover{border-color:var(--acc)}.igrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:20px 12px;margin:8px 0 28px}.icard{display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center;color:var(--txt);text-decoration:none;content-visibility:auto;contain-intrinsic-size:auto 128px}.icard img{width:100%;aspect-ratio:1/1;height:auto;object-fit:cover;border-radius:22%;background:var(--card);box-shadow:0 4px 14px rgba(0,0,0,.35);transition:transform .15s}.icard:hover img{transform:translateY(-3px)}.icard .nm{font-size:12px;line-height:1.25;max-width:100%;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}@media (min-width:700px){.igrid{grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:26px 18px}.icard .nm{font-size:13px}}body.playing .turn-cue{display:none !important}body.playing.rot-play .turn-cue{display:none !important;position:relative;z-index:5;font-weight:600;background:rgba(255,122,69,.16);color:var(--txt);border-bottom:1px solid var(--line)}@media (orientation:landscape){.turn-cue{display:none !important}}.up-cue{display:none}@media (orientation:landscape) and (max-height:560px){.up-cue{display:flex;align-items:center;justify-content:center;gap:8px;margin:0;padding:10px 12px;background:rgba(255,202,40,.12);border-bottom:1px solid rgba(255,202,40,.4);color:var(--acc);font-size:14px;font-weight:700;text-align:center;line-height:1.35}}.mute-btn{padding:6px 11px;margin-inline-start:auto;margin-inline-end:8px;line-height:1}.mute-btn[aria-pressed="true"]{opacity:.7}@media (orientation:landscape) and (max-height:520px){body.playing .stage .stage-bar .mute-btn{position:fixed;top:8px;inset-inline-end:92px;z-index:2147483000;padding:8px 12px;background:rgba(13,11,30,.82);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:999px;opacity:.88}}.rail-grid{margin:8px 0 6px}.more-link{margin:0 0 18px}.more-link a{color:var(--acc,#ffb74d);font-weight:700;text-decoration:none}.turn-cue{line-height:1.6;padding-inline:12px}[dir="rtl"] .turn-cue{line-height:1.9;padding-inline:16px;font-size:15px}.cue-btn{margin-inline-start:6px;padding:5px 10px;border-radius:999px;font:inherit;font-size:13px;font-weight:700;color:var(--acc);background:rgba(255,202,40,.14);border:1px solid rgba(255,202,40,.45);cursor:pointer}@media (max-width:820px){body.playing .stage-frame{flex:1 1 auto;margin:0;width:100%}body.playing .stage-frame iframe{width:100%;height:100%}body.playing .stage-bar{flex:0 0 auto}}.foot .foot-legal a{display:inline;padding:0;font-size:inherit;color:var(--dim);text-decoration:underline}.foot .foot-legal a:hover{color:var(--acc)}body.expanded{overflow:hidden}body.expanded .stage{position:fixed;inset:0;z-index:70;width:100% !important;max-width:none !important;height:100%;border:0;border-radius:0;box-shadow:none;display:flex;flex-direction:column;background:var(--bg)}body.expanded .stage-bar{position:relative;flex:0 0 auto;background:rgba(13,7,36,.97);border-bottom:1px solid var(--line)}body.expanded .stage-frame{aspect-ratio:auto !important;flex:1 1 auto;min-height:0;margin:auto;background:transparent}body.expanded .stage-foot{display:none}body.expanded .bnav{display:none}body.expanded .stage-bar{justify-content:flex-end}body.expanded .stage-bar .chip,body.expanded .stage-bar .stage-title{display:none}body.expanded .expand-btn{background:var(--glass)}.expand-btn{display:inline-flex;align-items:center;gap:5px}.expand-btn svg{width:15px;height:15px;flex:0 0 auto}.expand-btn .ic-collapse{display:none}.expand-btn[aria-pressed="true"] .ic-expand{display:none}.expand-btn[aria-pressed="true"] .ic-collapse{display:block}@media (max-width:820px){.expand-btn{display:none}}@media (orientation:landscape) and (max-height:520px){.expand-btn{display:none}}@media (orientation:landscape) and (max-height:520px){body.playing .stage .stage-bar .expand-btn{position:fixed;top:8px;inset-inline-end:104px;z-index:2147483000;padding:8px 12px;font-size:13px;opacity:.88;background:rgba(13,11,30,.82);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:999px}body.playing .stage .stage-bar .mute-btn{inset-inline-end:92px}body.expanded .stage-bar .expand-btn,body.expanded .stage-bar .bar-btn{opacity:.92}}.stage-bar.bar-tight .chip{display:none}.stage-bar.bar-tighter .expand-btn .expand-label{display:none}.stage-bar.bar-tighter .expand-btn{padding-inline:9px;gap:0}.stage-bar.bar-tightest .stage-title{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.25}.stage-bar .stage-title{flex:1 0 auto;min-width:0}.stage-bar .chip{flex:0 1 auto;min-width:0;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.stage-bar .bar-btn,.stage-bar .mute-btn{flex:0 0 auto}.stage-bar.bar-tightest .stage-title{flex:1 1 0}.stage-bar{gap:7px;padding-inline:10px}.stage-bar .chip{max-width:150px;padding-inline:9px}.stage-bar .bar-btn,.stage-bar .mute-btn{padding-inline:11px}@media (orientation:landscape) and (max-height:520px){body:has(.layout) .wrap{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:14px;row-gap:8px;align-items:start}body:has(.layout) .hdr{grid-column:1/-1}body:has(.layout) .crumbs,body:has(.layout) .altnames{display:none}body:has(.layout) .layout{display:contents}body:has(.layout) .stage{grid-column:1;grid-row:2;position:relative;top:0;justify-self:start;width:auto;max-width:100%}body:has(.layout) .side{grid-column:2;grid-row:2}body:has(.layout) h1{grid-column:1/-1;grid-row:3;font-size:18px;line-height:1.25;margin:0}body:has(.layout) .lede{grid-column:1/-1;grid-row:4;margin:0;font-size:13.5px}body:has(.layout) .article,body:has(.layout) .faq,body:has(.layout) .igrid,body:has(.layout) h2.sec,body:has(.layout) .more-link,body:has(.layout) .foot,body:has(.layout) .bnav{grid-column:1/-1}body:has(.layout) .stage-bar{padding:5px 9px}body:has(.layout) .stage-bar .chip{display:none}body:has(.layout) .stage-title{font-size:13px}body:has(.layout) .stage-frame{height:calc(100vh - 173px);height:calc(100dvh - 173px);width:auto;max-width:100%}body:has(.layout) .stage:has(.up-cue) .stage-frame{height:calc(100vh - 235px);height:calc(100dvh - 235px)}body:has(.layout) .poster .play-label{font-size:14px}body:has(.layout) .poster{gap:8px;padding:6px}body:has(.layout) .poster .play-label{font-size:13.5px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}body:has(.layout) .poster .play-sub{display:none}}@media (orientation:landscape) and (max-height:520px){body:has(.layout).playing .stage{position:fixed;inset:0;width:100% !important;max-width:100% !important;grid-column:auto;grid-row:auto;justify-self:stretch}body:has(.layout).playing .stage-frame{height:100vh;width:auto;aspect-ratio:var(--gar,4/3);max-width:100%;margin:auto}body:has(.layout).playing .stage-frame iframe{width:100%;height:100%}}@media (orientation:landscape) and (max-height:560px){body.playing .stage .up-cue,body.playing .stage .turn-cue{flex:0 0 auto}body.playing .stage-frame{flex:1 1 auto;min-height:0;height:auto;margin:0}}@media (orientation:landscape) and (max-height:560px){body.playing .up-cue{overflow:hidden;animation:cue-out .3s ease .9s forwards}@keyframes cue-out{from{max-height:80px;opacity:1}to{max-height:0;opacity:0;padding-block:0;border-bottom-width:0}}}@media (orientation:landscape) and (max-height:560px) and (prefers-reduced-motion:reduce){body.playing .up-cue{animation-duration:.01s}}.article figure img{display:block;margin-left:auto;margin-right:auto}.poster .poster-logo{position:relative;z-index:2;flex:0 0 auto;margin:0 auto;width:clamp(96px,32%,160px);height:auto;aspect-ratio:1/1;object-fit:contain;border-radius:14px;box-shadow:0 8px 22px rgba(0,0,0,.42)}@container (max-width:420px){.poster .poster-logo{width:clamp(96px,34%,160px);border-radius:11px}}</style>
<script>
(function(){try{
  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest?e.target.closest('a[href]'):null; if(!a) return;
    var h=a.getAttribute('href')||'';
    var m=h.match(/^\/(ar|fr)(\/|$)/);
    if(m){ localStorage.setItem('bg_lang',m[1]); }
    else if(h.charAt(0)==='/'&&h.indexOf('/ar/')!==0&&h.indexOf('/fr/')!==0){ localStorage.setItem('bg_lang','en'); }
  },true);
  if(localStorage.getItem('bg_lang')) return;
  var nav=(navigator.language||'').slice(0,2).toLowerCase();
  if(nav!=='ar') return;
  var here=location.pathname;
  if(here.indexOf('/ar/')===0||here==='/ar') return;
  location.replace('/ar'+here+location.search);
}catch(e){}})();

document.addEventListener('DOMContentLoaded',function(){try{if(localStorage.getItem('bg_engine_ok')==='1'){Array.prototype.forEach.call(document.querySelectorAll('.sz[data-cached]'),function(e){e.textContent=e.dataset.cached;});}}catch(e){}});
</script>


<style>
*{box-sizing:border-box}
/* Two themes, one set of names. Every colour on the site comes from these variables, so a
   theme is a second block of values and nothing else. Light is the base; dark follows the
   system unless the visitor has chosen, and the choice is an attribute on <html> written
   before the first paint, so there is no flash and no second stylesheet. */
:root{--bg1:#F4F5F7;--bg2:#FFFFFF;--bg:#F4F5F7;--card:#FFFFFF;--sf:#FFFFFF;--line:#DDE1E8;
 --txt:#15181D;--dim:#5A6270;--mut:#5A6270;--acc:#4C7A00;--onacc:#FFFFFF;--teal:#0F766E;
 --glass:rgba(17,24,39,.05);color-scheme:light}
@media (prefers-color-scheme:dark){
 :root:not([data-theme="light"]){--bg1:#0B1220;--bg2:#0E1730;--bg:#0B1220;--card:#141C31;--sf:#141C31;
  --line:#25304A;--txt:#E8ECF5;--dim:#93A0B8;--mut:#93A0B8;--acc:#C6F94D;--onacc:#0A0A0B;--teal:#2DD4BF;
 --glass:var(--glass);color-scheme:dark}
}
:root[data-theme="dark"]{--bg1:#0B1220;--bg2:#0E1730;--bg:#0B1220;--card:#141C31;--sf:#141C31;
 --line:#25304A;--txt:#E8ECF5;--dim:#93A0B8;--mut:#93A0B8;--acc:#C6F94D;--onacc:#0A0A0B;--teal:#2DD4BF;
 --glass:var(--glass);color-scheme:dark}
:root[data-theme="light"]{--bg1:#F4F5F7;--bg2:#FFFFFF;--bg:#F4F5F7;--card:#FFFFFF;--sf:#FFFFFF;
 --line:#DDE1E8;--txt:#15181D;--dim:#5A6270;--mut:#5A6270;--acc:#4C7A00;--onacc:#FFFFFF;--teal:#0F766E;color-scheme:light}
html,body{background:var(--bg)}
body{color:var(--txt);font-family:'Noto Sans','Noto Sans Arabic',system-ui,sans-serif;-webkit-font-smoothing:antialiased;line-height:1.4}
[dir=rtl] body{font-family:'Noto Sans Arabic','Noto Sans',sans-serif;line-height:1.55}
a{color:inherit;text-decoration:none}
.theme-btn{background:var(--glass);border:1px solid var(--line);color:var(--txt);font:inherit;font-size:12.5px;padding:4px 10px;border-radius:999px;cursor:pointer}
.theme-btn:hover{border-color:var(--acc)}
.b2-gbar .theme-btn{margin-left:6px;font-size:11px;padding:3px 8px}
[dir=rtl] .b2-gbar .theme-btn{margin-left:0;margin-right:6px}
.b2-hd{height:50px;display:flex;align-items:center;gap:10px;padding:0 12px;border-bottom:1px solid var(--line);
 position:sticky;top:0;background:var(--bg);z-index:9}
.b2-bm{font-weight:800;font-size:14px;letter-spacing:.14em;text-transform:uppercase;flex:0 0 auto;white-space:nowrap}
@media (max-width:430px){.b2-bm{font-size:12px;letter-spacing:.06em}.b2-srch{min-width:0;flex:0 1 auto;overflow:hidden}}
[dir=rtl] .b2-bm{letter-spacing:0;text-transform:none;font-size:15px}
.b2-srch{flex:1;display:flex;align-items:center;gap:7px;height:32px;background:var(--sf);border:1px solid var(--line);border-radius:4px;padding:0 9px;color:var(--mut);font-size:12px;min-width:0}
.b2-srch input.b2-sq{flex:1;min-width:0;height:20px;line-height:20px;font-size:13px;background:none;border:0;outline:none;color:inherit;padding:0;appearance:none;-webkit-appearance:none}
.b2-srch input.b2-sq::placeholder{color:inherit;opacity:.7}
.b2-srch input.b2-sq::-webkit-search-cancel-button{display:none}
.b2-lgs{margin-inline-start:auto;display:flex;gap:4px}
.b2-lg{height:32px;min-width:32px;padding:0 7px;display:grid;place-items:center;border:1px solid var(--line);border-radius:4px;
 font-size:11px;font-weight:700;color:var(--mut);letter-spacing:.04em}
.b2-lg.on{color:var(--txt);border-color:#3a3d44}
.b2-ph1.b2-ph1v{position:static;width:auto;height:auto;margin:0;clip:auto;overflow:visible;padding:12px 12px 0;font-size:15px;font-weight:750;white-space:normal}
[dir=rtl] .b2-ph1.b2-ph1v{letter-spacing:0;font-size:16px}
.b2-ph1{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
[dir=rtl] .b2-ph1{letter-spacing:0;font-size:16px}
.b2-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:8px 12px;box-sizing:border-box;max-width:100%;
 border-bottom:1px solid var(--line);position:sticky;top:50px;background:var(--bg);z-index:8;
}
.b2-chipwrap{position:relative}
.b2-chipwrap::after{content:'';position:absolute;top:0;bottom:0;inset-inline-end:0;width:44px;pointer-events:none;opacity:0;z-index:9;transition:opacity .15s;background:linear-gradient(to right,transparent,var(--bg))}
.b2-chipwrap[data-more="1"]::after{opacity:1}
[dir=rtl] .b2-chipwrap::after{background:linear-gradient(to left,transparent,var(--bg))}
.b2-chips[data-more="1"]{}
[dir=rtl] .b2-chips[data-more="1"]{mask-image:linear-gradient(to left,#000 0,#000 calc(100% - 46px),rgba(0,0,0,0) 100%)}
.b2-chips::-webkit-scrollbar{display:none}
.b2-ch{flex:0 0 auto;height:28px;display:flex;align-items:center;gap:6px;padding:0 7px;border:1px solid var(--line);
 border-radius:4px;font-size:11.5px;font-weight:600;color:var(--mut);background:var(--sf);white-space:nowrap}
.b2-ch b{font-variant-numeric:tabular-nums;font-weight:700;color:inherit;opacity:.9}
.b2-ch.on{background:var(--acc);border-color:var(--acc);color:var(--bg)}
.b2-ch.on b{color:inherit}
.b2-lead{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:11px 12px 7px}
.b2-lead p{font-size:12.5px;color:var(--mut)}
.b2-lead p b{color:var(--txt);font-variant-numeric:tabular-nums;font-weight:750}
.b2-lead a{font-size:11.5px;font-weight:700;color:var(--acc);white-space:nowrap}
.b2-sub{margin:0;padding:0 12px 10px;font-size:12.5px;line-height:1.5;color:var(--mut)}
.b2-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:0 12px 14px}
.b2-c{min-width:0;display:block;position:relative}
.b2-c .b2-art{position:relative;display:block;aspect-ratio:1;border-radius:12px;overflow:hidden;background:var(--card);
 background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'%3E%3Cg transform='translate(65 65) scale(4.5833)'%3E%3Cpath d='M12 1.5 22 6.8v10.4L12 22.5 2 17.2V6.8z' fill='%237A4FE0'/%3E%3Cpath d='M12 1.5 22 6.8 12 12.2 2 6.8z' fill='%231ED3C0'/%3E%3Cpath d='M12 12.2 22 6.8v10.4L12 22.5z' fill='%235B35B8'/%3E%3C/g%3E%3C/svg%3E");background-repeat:no-repeat;background-position:center;background-size:60% auto;
 /* one card frame, everywhere a game card appears: a 4px white mat with a 1px edge, and the
 art cropped inside it so a border a publisher painted into the artwork falls outside the box.
 The mat thickness is one number, so our full-bleed covers and a publisher's bordered art read
 the same width. */
 border:4px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.14)}
.b2-c .b2-art img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;color:transparent;transform:scale(1.06)}@media(min-width:760px){.poster .poster-bg{object-fit:cover!important};transform-origin:center}@media(min-width:1280px){.b2-g{grid-template-columns:repeat(6,minmax(0,1fr))}}
/* The name sits under the tile, never on it: the cover art carries the logo, and the
 label box was sitting on top of it. Two lines, muted, ellipsised when even two lines
 will not hold it: at 390 a quarter of the names were losing their ending on one line. */
.b2-c .b2-nm{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;line-height:normal;
 margin:6px 2px 0;padding:0;font-size:12px;font-weight:600;color:var(--mut);
 overflow-wrap:break-word;unicode-bidi:plaintext;text-align:start}
.b2-tab{position:sticky;bottom:0;height:48px;display:flex;border-top:1px solid var(--line);background:var(--bg);z-index:7}
.b2-tab a{flex:1;display:grid;place-items:center;font-size:10px;color:var(--mut);font-weight:600}
.b2-tab a.on{color:var(--acc)}
/* game page */
.b2-gbar{height:44px;display:flex;align-items:center;gap:9px;padding:0 12px;border-bottom:1px solid var(--line)}
.b2-gbar .b2-bk{width:28px;height:28px;display:grid;place-items:center;border:1px solid var(--line);border-radius:4px;
 color:var(--mut);font-size:15px;line-height:1}
.b2-gbar .b2-mk{font-weight:800;font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--txt)}
[dir=rtl] .b2-gbar .b2-mk{letter-spacing:0;text-transform:none;font-size:12.5px}
.b2-gbar .b2-r{margin-inline-start:auto;display:flex;gap:4px}
.b2-gcard{margin:12px 12px 0;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#0E1013}
.b2-gcard .stage{position:relative;top:auto;border:0;border-radius:0;box-shadow:none;background:var(--bg);margin:0}
.b2-gcard .stage .up-cue,.b2-gcard .stage .turn-cue{white-space:normal;padding-inline:56px;text-align:center;line-height:1.35}
.b2-gcard .stage-bar{position:absolute;inset:0 0 auto 0;z-index:5;background:linear-gradient(180deg,rgba(4,5,7,.62),rgba(4,5,7,0));
 border:0;padding:calc(8px + env(safe-area-inset-top)) calc(9px + env(safe-area-inset-right)) 8px calc(9px + env(safe-area-inset-left));justify-content:flex-end;gap:7px}
.b2-gcard .stage-bar .chip,.b2-gcard .stage-bar .stage-title{display:none}
.b2-gcard .stage-bar .bar-btn[hidden]{display:none}
.b2-gcard .stage-bar .bar-btn{background:rgba(9,14,26,.55);border:1px solid rgba(255,255,255,.16);border-radius:12px;
 width:44px;height:44px;display:grid;place-items:center;color:#EAF0F7;backdrop-filter:blur(6px);font-size:12px;padding:0}
.b2-gcard .stage-bar .bar-btn .expand-label{display:none}
.b2-gcard .stage-bar #closeBtn{font-size:0;background:rgba(9,14,26,.88);border-color:rgba(255,255,255,.45);box-shadow:0 4px 16px rgba(0,0,0,.5)}
.b2-gcard .stage-bar #closeBtn::before{content:"\2715";font-size:19px;line-height:1;font-weight:600}
.b2-gh{padding:12px 12px 0}
.b2-gh h1{font-size:17px;font-weight:800;letter-spacing:-.02em;line-height:1.15;color:var(--txt)}
[dir=rtl] .b2-gh h1{letter-spacing:0;font-size:18px}
.b2-gh .b2-k{font-size:11px;color:var(--mut);margin-top:4px}
.b2-glede{font-size:12.5px;color:var(--mut);padding:8px 12px 0;max-width:70ch}
.b2-fx{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;margin:11px 12px 0;
 border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--line)}
.b2-fx div{padding:9px 10px;min-width:0;background:var(--sf)}
.b2-fx .b2-fxpad{background:transparent}/* a filler cell must not read as an empty bordered box */
.b2-fx b{display:block;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--mut);font-weight:700}
[dir=rtl] .b2-fx b{letter-spacing:0;font-size:10.5px;text-transform:none}
.b2-fx span{font-size:12px;font-weight:650;display:block;margin-top:2px}
.b2-ctl{margin:10px 12px 0;border:1px solid var(--line);border-radius:10px;background:var(--sf);padding:10px}
.b2-ctl h2{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--mut);font-weight:700;margin-bottom:7px}
[dir=rtl] .b2-ctl h2{letter-spacing:0;font-size:11px;text-transform:none}
.b2-ctl .ctrl{display:flex;align-items:center;gap:9px;font-size:12px;color:var(--dim);padding:3px 0}
.b2-ctl kbd{background:var(--sf);border:1px solid var(--line);border-radius:4px;padding:1px 5px;font-size:11px;font-family:inherit;color:var(--txt)}
.b2-nxhead{display:flex;justify-content:space-between;align-items:baseline;padding:14px 12px 6px;font-size:11px;
 letter-spacing:.1em;text-transform:uppercase;color:var(--mut);font-weight:700}
[dir=rtl] .b2-nxhead{letter-spacing:0;text-transform:none;font-size:12px}
.b2-nxhead a{color:var(--acc);letter-spacing:0;text-transform:none;font-size:11.5px}
.b2-nx{display:grid;grid-template-columns:1fr;gap:1px;background:var(--line);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.b2-nx a{display:flex;align-items:center;gap:10px;background:var(--bg);padding:8px 12px}
.b2-nx img{width:38px;height:38px;border-radius:6px;flex:0 0 auto;display:block}
.b2-nx b{font-size:12.5px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b2-nx i{display:block;font-size:10.5px;color:var(--mut);font-style:normal}
.article{max-width:70ch;margin:18px auto 0;padding:0 12px;color:var(--txt)}
.article h2.sec{font-size:15px;color:var(--txt);margin:18px 0 6px;border:0;padding:0}
.article p{font-size:13px;line-height:1.65;margin:7px 0}
.article ul{margin:7px 0 7px 18px;font-size:13px;line-height:1.6}
.article strong{color:var(--txt)}
.article figure{margin:10px 0}
.article img{border-radius:8px}
.article figcaption{font-size:11px;color:var(--mut);margin-top:4px}
.article .shots-row{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.faq details{border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:6px 0;background:var(--sf)}
.faq summary{font-size:12.5px;font-weight:650;cursor:pointer}
.faq p{font-size:12.5px;color:var(--dim)}
.foot{max-width:70ch;margin:26px auto 0;padding:18px 12px 76px;border-top:1px solid var(--line);color:var(--mut)}
.foot-cols{display:grid;grid-template-columns:1fr;gap:14px}
.foot-brand{font-weight:800;color:var(--txt)}
.foot-h{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--mut);margin-bottom:5px}
.foot a{display:block;font-size:12px;padding:2px 0;color:var(--mut)}
.foot-note,.foot-legal{font-size:11px;color:var(--mut)}
.foot-legal{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;font-size:10.5px;justify-content:flex-start}
.bnav{background:var(--bg);border-top:1px solid var(--line)}.bnav a{line-height:1.1;letter-spacing:.02em;color:var(--mut);display:flex;flex-direction:column;align-items:center;text-align:center;justify-content:center;text-decoration:none}.bnav a svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;transition:stroke-width .12s}[dir=rtl] .bnav a{letter-spacing:0}
.bnav a.on{color:var(--acc)}.bnav a.on svg{stroke-width:2.5}
/* A short landscape window used to swap the game for a compact cover that hid .stage-frame with
   display:none!important and offered nothing to press. That fired on every landscape phone and left
   no way to start the game, so the treatment is gone rather than scoped: the frame shrinks and the
   page scrolls. Measured 10 Dec 2026, /game/blocks/ at 844x390 with a coarse pointer: stage 169x0,
   frame 0x0, no play control in the accessibility tree. */
@media(min-width:760px){
 .b2-hd{height:56px;padding:0 24px}.b2-bm{font-size:15px}
 .b2-chips{top:56px;padding:10px 24px}
 .b2-chips[data-more="1"]{mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 48px),rgba(0,0,0,0) 100%)}
 [dir=rtl] .b2-chips[data-more="1"]{mask-image:linear-gradient(to left,#000 0,#000 calc(100% - 48px),rgba(0,0,0,0) 100%)}
 .b2-g{grid-template-columns:repeat(4,minmax(0,1fr));gap:14px 12px;padding:0 24px 24px}
 .b2-c .b2-nm{font-size:12.5px;margin-top:7px}
 .b2-lead{padding:14px 24px 9px}
 .b2-lead p{font-size:13.5px}
 .b2-gcard{width:min(calc(100% - 48px), calc(72vh * var(--gcardr,1.4)));margin:16px auto 0}
 .b2-gcard.b2-gcard-narrow{width:fit-content;max-width:calc(100% - 48px);margin-inline:auto}
 .b2-gcard.b2-gcard-narrow .stage{width:100%}
 .b2-gcard.b2-gcard-narrow .stage-frame{max-width:none;margin-inline:auto}
 .b2-gcard.b2-gcard-narrow .stage{width:calc((100dvh - 150px) * var(--garp, var(--gcardr,1)) + 2px);max-width:calc(100vw - 48px);margin-inline:auto}
 body:has(>.homefoot){display:flex;flex-direction:column;min-height:100dvh}
 body:has(>.homefoot)>.homefoot{margin-top:auto}
 .b2-gh{padding:14px 24px 0;max-width:70ch;margin:0 auto}
 .b2-glede{padding:8px 24px 0;margin:0 auto}
 .b2-fx{grid-template-columns:repeat(5,minmax(0,1fr));margin:12px auto 0;max-width:70ch}
 .b2-ctl{margin:10px auto 0;max-width:70ch}
 .b2-nxhead{padding:14px 24px 8px}
 .b2-nx{grid-template-columns:repeat(4,1fr)}
 .b2-tab{display:none}
 .foot-cols{grid-template-columns:1.4fr 1fr 1fr}
}

.b2-c{content-visibility:visible}
.b2-intro{margin:0 12px 14px;max-width:76ch;color:var(--dim);font-size:14.5px;line-height:1.6}
.b2-g>.b2-intro,.b2-g>.b2-sub{grid-column:1/-1;order:-3;margin:2px 0 8px;max-width:76ch;padding:0 2px}
@media (min-width:760px){.b2-g>.b2-intro,.b2-g>.b2-sub{order:-1;margin:6px 0 10px;padding:0}}
body.land-full .stage-bar{position:absolute;top:0;left:0;right:0;z-index:5;border-bottom:0;background:linear-gradient(180deg,rgba(10,10,11,.82),rgba(10,10,11,0));justify-content:flex-end;pointer-events:none;padding:max(6px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) 6px max(10px,env(safe-area-inset-left))}
body.land-full .stage-bar>*{pointer-events:auto}
body.land-full .stage-bar .stage-title,body.land-full .stage-bar .chip{display:none}
body.land-full .stage-frame{flex:0 0 auto;margin:0}
body.land-full .stage-foot,body.land-full .turn-cue{display:none}
body.land-full .hdr,body.land-full .foot,body.land-full .bnav,body.land-full .crumbs,body.land-full .igrid,body.land-full .more-link,body.land-full .side,body.land-full .article,body.land-full .faq,body.land-full .b2-intro{display:none!important}
body.rot-full .stage-frame{display:none!important}
body.rot-full .stage{background-color:#0d0b1e;background-repeat:no-repeat}
body.rot-full .turn-cue{position:fixed;left:0;right:0;top:50%;transform:translateY(-50%);z-index:7;display:flex!important;justify-content:center;text-align:center;background:transparent;border:0;font-size:17px;padding:0 24px;line-height:1.45}
body.rot-play .turn-cue{margin-top:0}
@media (max-width:430px){.b2-intro{font-size:12.5px;line-height:1.4;margin:0 10px 6px;max-width:100%}.b2-lead{padding:6px 10px 4px}.b2-chips{padding:6px 10px}.b2-g{gap:8px;padding:0 10px 12px}}
@media (max-height:520px) and (orientation:landscape){.b2-ph1.b2-ph1v{padding:6px 12px 0;font-size:14px}.b2-chips{padding:4px 12px}.b2-lead{padding:2px 12px 6px}.b2-lead p{font-size:12px}.b2-g>.b2-intro{order:5;margin:12px 0 4px;font-size:12.5px;line-height:1.45}}
body.playing .stage-frame{flex:0 0 auto;width:min(100vw,calc((100dvh - 56px) * 0.69565));height:auto;max-height:calc(100dvh - 56px);aspect-ratio:var(--gar,0.69565);margin:auto}body.playing .stage-frame iframe{width:100%;height:100%}.b2-g .b2-br{display:none}@media (max-width:759px){.b2-g{display:flex;flex-wrap:wrap;gap:8px}.b2-g>.b2-br{display:block;flex:1 1 100%;height:0;margin:0;padding:0}.b2-g>.b2-c{flex:1 1 calc(50% - 4px);max-width:calc(50% - 4px);min-width:0}.b2-g>.b2-grph,.b2-g>.b2-intro,.b2-g>.b2-sub{flex:1 1 100%;max-width:none}}.b2-g .b2-grph{grid-column:1/-1;margin:14px 0 0;font-size:15px;font-weight:700;letter-spacing:.01em;color:var(--txt)}.b2-g .b2-grph a{color:inherit;text-decoration:none}.b2-g .b2-catstart{grid-column-start:1}@media (max-width:759px){.b2-chips[data-more="1"]{mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 34px),rgba(0,0,0,0) 100%)}[dir=rtl] .b2-chips[data-more="1"]{mask-image:linear-gradient(to left,#000 0,#000 calc(100% - 34px),rgba(0,0,0,0) 100%)}}.icard{position:relative}.icard.kb:before{content:'PC only';position:absolute;top:4px;left:4px;z-index:3;font:700 9px/1 system-ui,sans-serif;letter-spacing:.06em;color:var(--bg);background:#C6F94D;border-radius:3px;padding:3px 4px;pointer-events:none}html[lang='ar'] .icard.kb:before{content:'كمبيوتر فقط';letter-spacing:0;padding:3px 5px}html[lang='fr'] .icard.kb:before{content:'PC uniquement';white-space:nowrap;letter-spacing:0;padding:3px 5px}.b2-shown{margin:16px 12px 0;font-size:12.5px;color:var(--mut);text-align:center}.b2-shown b{color:var(--txt);font-variant-numeric:tabular-nums;font-weight:750}.b2-more{display:block;margin:20px auto 8px;padding:11px 20px;border-radius:10px;border:1px solid var(--line);background:var(--sf);color:var(--txt);font:inherit;font-weight:700;font-size:14px;cursor:pointer}.b2-more:hover{background:#1E1E24}.b2-nos ul{list-style:none;margin:0;padding:0 12px 12px;display:flex;flex-wrap:wrap;gap:6px 16px}.b2-nos li a{color:var(--txt);font-size:13.5px;text-decoration:none}.b2-catprose{margin:0 12px 12px;font-size:13.5px;line-height:1.65;color:var(--dim);max-width:78ch}body.bg1{background:radial-gradient(130% 90% at 50% -12%,rgba(198,249,77,.09),rgba(10,10,11,0) 62%),var(--bg)}body.bg2{background:radial-gradient(130% 90% at 50% -12%,rgba(45,212,191,.10),rgba(10,10,11,0) 62%),var(--bg)}body.bg3{background:radial-gradient(130% 90% at 50% -12%,rgba(129,140,248,.11),rgba(10,10,11,0) 62%),var(--bg)}body.bg4{background:radial-gradient(130% 90% at 50% -12%,rgba(251,146,60,.09),rgba(10,10,11,0) 62%),var(--bg)}.b2-c.kb .b2-art:before{content:'PC only';position:absolute;top:6px;left:6px;z-index:3;font:700 9.5px/1 system-ui,sans-serif;letter-spacing:.06em;color:var(--bg);background:#C6F94D;border-radius:3px;padding:3px 4px;pointer-events:none}html[lang='ar'] .b2-c.kb .b2-art:before{content:'كمبيوتر فقط';letter-spacing:0;padding:3px 5px}html[lang='fr'] .b2-c.kb .b2-art:before{content:'PC uniquement';white-space:nowrap;letter-spacing:0;padding:3px 5px}@media (max-width:820px){body:has(#rnd) .b2-g .b2-c.kb{display:none !important}}@media (max-width:900px){.b2-chips{padding:8px 12px;gap:4px}.b2-chips>*{padding-left:10px;padding-right:10px}}.b2-art{background:var(--bg) url(/assets/fallback-tile.svg) center/78% no-repeat}.b2-art.bx{background-image:url(/assets/fallback-tile-boxing.svg)}.b2-tr{margin:0 0 18px}.b2-tr h2{margin:0 0 10px;padding:0 12px;font-size:1.05rem;line-height:1.3}.b2-tr h2 a{color:inherit;text-decoration:none;border-bottom:1px solid rgba(255,122,69,.55)}.b2-trg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 12px 14px}@media(min-width:760px){.b2-trg{grid-template-columns:repeat(6,minmax(0,1fr));gap:14px 12px;padding:0 24px 24px}}.b2-taglink{margin:10px 0 0;font-size:13.5px}.b2-taglink a{color:var(--acc);font-weight:600}.b2-nf{display:flex;gap:8px;margin:14px 12px 0;max-width:520px}.b2-nf-q{flex:1;min-width:0;height:42px;padding:0 12px;border-radius:10px;border:1px solid var(--line);background:var(--sf);color:var(--txt);font-size:15px;font-family:inherit}.b2-nf-b{flex:0 0 auto;height:42px;padding:0 16px;border-radius:10px;border:1px solid var(--line);background:var(--acc);color:var(--bg);font-weight:700;font-size:14px;font-family:inherit;cursor:pointer}.b2-nf-links{margin:12px 12px 0;font-size:14px;color:var(--dim)}.b2-nf-links a{color:var(--acc);text-decoration:none}.igrid{padding:0 12px}.kbtoast{position:fixed;left:50%;bottom:76px;transform:translate(-50%,20px);z-index:99;max-width:min(92vw,460px);padding:11px 16px;border-radius:12px;background:#15171B;border:1px solid #C6F94D55;color:var(--txt);font:600 13.5px/1.45 system-ui,sans-serif;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.55);opacity:0;pointer-events:none;transition:opacity .18s,transform .18s}.kbtoast.on{opacity:1;transform:translate(-50%,0)}</style><script>(function(){function run(){var L=document.querySelectorAll('img[data-src]');if(!L.length)return;function set(i){var s=i.getAttribute('data-src'),ss=i.getAttribute('data-srcset');if(ss)i.setAttribute('srcset',ss);if(s)i.setAttribute('src',s);i.removeAttribute('data-src');}if(!('IntersectionObserver' in window)){Array.prototype.forEach.call(L,set);return;}var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){set(e.target);io.unobserve(e.target);}});},{rootMargin:'300px 0px'});Array.prototype.forEach.call(L,function(i){io.observe(i);});}if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',run)}else{run()}})();(function(){var T={'en':'This game needs a keyboard. Open it on a computer.','ar':'هذه اللعبة تحتاج لوحة مفاتيح. افتحها على الكمبيوتر.','fr':'Ce jeu nécessite un clavier. Ouvrez-le sur un ordinateur.'};function L(){var l=(document.documentElement.lang||'en').slice(0,2).toLowerCase();return T[l]?l:'en';}function say(m){var d=document.getElementById('kbtoast');if(!d){d=document.createElement('div');d.id='kbtoast';d.className='kbtoast';d.setAttribute('role','status');document.body.appendChild(d);}d.textContent=m;d.className='kbtoast on';clearTimeout(window.__kbt);window.__kbt=setTimeout(function(){d.className='kbtoast';},3600);}document.addEventListener('click',function(e){if(!window.matchMedia||!matchMedia('(pointer:coarse)').matches)return;var t=e.target&&e.target.closest?e.target.closest('a.kb'):null;if(!t)return;e.preventDefault();say(T[L()]);},true);})();</script>
<style data-fx="posterfit">/* the poster art keeps its own shape, so the game board is never cut on the first screen */.poster-bg{object-fit:cover!important;object-position:50% 50%!important}</style><style data-fx="pctl">/* The player JS manages the Close button with [hidden] on both desktop and touch. */
.stage-ctl{display:flex;position:absolute;top:calc(8px + env(safe-area-inset-top));inset-inline-end:calc(8px + env(safe-area-inset-right));z-index:9;gap:18px;align-items:center;pointer-events:none}
.stage-ctl .bar-btn{pointer-events:auto;position:static!important;flex:0 0 44px;width:44px;height:44px;min-width:44px;min-height:44px;display:grid;place-items:center;padding:0;margin:0;border-radius:50%;background:#11192b!important;border:1px solid #a5afc2;color:#fff;font-size:0;line-height:1;box-shadow:0 2px 4px rgba(0,0,0,.32)}
.stage-ctl .bar-btn svg{width:18px;height:18px;display:block}
.stage-ctl .expand-label{display:none!important}

.stage-ctl #closeBtn::before{content:"\2715";font-size:19px;line-height:1;font-weight:600}
html body .stage-ctl .bar-btn{font-size:0!important}
html body .stage-ctl #closeBtn::before{font-size:19px!important}
</style><style data-fx="oscroll">html,body{overscroll-behavior-y:contain;overscroll-behavior-x:contain}.stage-frame,.pp-frame{touch-action:pan-y;-ms-touch-action:pan-y}.stage-frame>iframe,.pp-frame>iframe{touch-action:none;-ms-touch-action:none}body.playing .stage-frame,body.playing .pp-frame{touch-action:none;-ms-touch-action:none}body.playing{overflow:hidden;overscroll-behavior:none}</style><meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
@@OG_IMAGE_ALT@@
@@TW_IMAGE@@
@@TW_IMAGE_ALT@@
<style id="dwCss">
.b2-hd{position:relative}
.mnu-btn{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;flex:0 0 auto;padding:0;background:none;border:0;color:var(--txt);cursor:pointer;border-radius:10px}
.mnu-btn:hover{background:rgba(127,127,127,.12)}
.mnu-btn svg{width:22px;height:22px;stroke:currentColor;stroke-width:2;stroke-linecap:round;fill:none}
.b2-gbar .mnu-btn{width:36px;height:36px;color:inherit}
.dw-scrim{position:fixed;inset:0;z-index:78;background:rgba(4,6,12,.55);backdrop-filter:blur(2px);opacity:0;transition:opacity .2s}
.dw-scrim.on{opacity:1}
.dw{position:fixed;inset-block:0;inset-inline-start:0;z-index:79;width:min(84vw,340px);max-width:100%;background:var(--card);border-inline-end:1px solid var(--line);box-shadow:0 10px 40px rgba(0,0,0,.35);transform:translateX(-101%);transition:transform .22s ease;display:flex;flex-direction:column;overflow:auto}
[dir="rtl"] .dw{transform:translateX(101%)}
.dw.open{transform:translateX(0)}
.dw-h{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line);font-weight:800}
.dw-x{width:40px;height:40px;border:0;background:none;color:var(--txt);font-size:24px;line-height:1;cursor:pointer;border-radius:10px}
.dw-x:hover{background:rgba(127,127,127,.12)}
.dw-list{display:flex;flex-direction:column;padding:8px}
.dw-list a{display:flex;align-items:center;gap:10px;min-height:48px;padding:10px 12px;border-radius:12px;color:var(--txt);text-decoration:none;font-weight:600}
.dw-list a:hover,.dw-list a:focus-visible{background:rgba(127,127,127,.12)}
.dw-list a span{margin-inline-start:auto;font-weight:600;font-size:12.5px;color:var(--dim);background:none;border-radius:0;padding:0}
.dw-list a.dw-back{color:var(--dim);font-weight:600}
.dw-list a.dw-own{border-top:1px solid var(--line);margin-top:6px;padding-top:14px;border-radius:0}
@media (prefers-reduced-motion:reduce){.dw{transition:none}.dw-scrim{transition:none}}
</style><style id="foot-theme">
.foot-theme{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin:16px 0 6px}
.foot-theme .ft-l{font-size:12.5px;font-weight:700;color:var(--dim)}
.foot-theme .ft-b{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;background:var(--card)}
.foot-theme button{background:none;border:0;color:var(--txt);font:inherit;font-size:12.5px;padding:8px 15px;min-height:36px;cursor:pointer}
.foot-theme button+button{border-inline-start:1px solid var(--line)}
.foot-theme button[aria-pressed="true"]{background:var(--acc);color:var(--onacc,#0A0A0B);font-weight:700}
.foot-theme button:hover:not([aria-pressed="true"]){color:var(--acc)}
</style><style id="hdr-mark">
.b2-bm,.b2-mk{display:inline-flex;align-items:center;gap:8px}
.b2-bmk{width:22px;height:22px;flex:0 0 22px;display:block}
@media (min-width:561px){.b2-bmk{width:24px;height:24px;flex:0 0 24px}}
@media (max-width:560px){
 .b2-hd{gap:8px;padding:0 12px}
 .b2-hd .b2-srch{flex:1 1 auto;min-width:96px;padding:0 8px;gap:6px;border-radius:8px}
 .b2-hd .b2-srch svg{flex:0 0 14px}
 .b2-hd .b2-sq::placeholder{opacity:1}
 .b2-hd .b2-lgs{gap:4px}
 .b2-hd .b2-lg{min-width:28px;padding:0 5px}
 .b2-gbar{gap:8px;padding:0 10px}
 .b2-gbar .b2-lg{min-width:28px;padding:0 5px}
}
</style><style id="stageBarFix">@media (max-width:820px){html body .b2-gcard .stage-bar{position:absolute!important;top:auto!important;bottom:6px!important;inset-inline-end:6px!important;inset-inline-start:auto!important;width:auto!important;height:auto!important;min-height:0!important;padding:6px!important;margin:0!important;display:flex!important;align-items:center!important;gap:6px!important;background:none!important;border:0!important;box-shadow:none!important;z-index:9!important}html body .b2-gcard .stage-bar .stage-title,html body .b2-gcard .stage-bar .chip,html body .b2-gcard .stage-bar .mute-btn{display:none!important}html body .b2-gcard .stage-bar .bar-btn{position:static!important;width:34px!important;height:34px!important;min-width:34px!important;padding:0!important;border-radius:10px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;background:rgba(9,14,26,.55)!important;border:1px solid rgba(255,255,255,.18)!important}html body .b2-gcard .stage-bar .bar-btn svg{width:17px!important;height:17px!important}}</style><style id="bnavFix">html,body{overflow-x:clip!important;max-width:100%!important}.dw:not(.open){visibility:hidden}.dw-scrim:not(.on){visibility:hidden}.bnav{flex-wrap:nowrap!important}.bnav a,.bnav button{min-width:0!important;line-height:1.1!important;white-space:normal!important;text-align:center!important;letter-spacing:-.1px!important}</style><link rel="preload" as="font" type="font/woff2" href="/assets/fonts/cairo-arabic.woff2" crossorigin><style data-fx="headwt"></style><style id="lang-menu">
.b2-lgw{position:relative;display:block}
.b2-gbar .b2-lgs,.b2-hd .b2-lgs{display:none}
.b2-lgb{display:grid;place-items:center;width:34px;height:34px;padding:0;border:1px solid var(--line);border-radius:8px;background:transparent;color:var(--txt);font:700 11px/1 inherit;letter-spacing:.02em;cursor:pointer}
.b2-lgb:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.b2-lgm[hidden]{display:none!important}
.b2-lgm{position:fixed;z-index:60;min-width:92px;margin:0;padding:4px;list-style:none;background:var(--card,#14181f);border:1px solid var(--line);border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.28)}
.b2-lgm a{display:block;padding:9px 12px;border-radius:7px;font-size:13px;font-weight:700;color:var(--txt);text-decoration:none;text-align:center}
.b2-lgm a.on{background:rgba(127,127,127,.18)}
@media (max-width:430px){.b2-lgw{flex:0 0 auto}}
</style><style id="srch-open">
@media (max-width:430px){
 .b2-gbar,.b2-hd{position:relative}
 .b2-gbar .b2-srch.b2-sqopen,.b2-hd .b2-srch.b2-sqopen{position:absolute;inset-inline:8px;top:5px;bottom:5px;width:auto;flex:1 1 auto;padding:0 10px;justify-content:flex-start;gap:8px;background:var(--bg,#0b111a);border:1px solid var(--line);border-radius:10px;z-index:70}
 .b2-gbar .b2-srch.b2-sqopen input.b2-sq,.b2-hd .b2-srch.b2-sqopen input.b2-sq{display:block;flex:1 1 auto;width:auto;min-width:0}
 .b2-gbar .b2-srch.b2-sqopen svg,.b2-hd .b2-srch.b2-sqopen svg{flex:0 0 16px}
}
</style><style data-fx="postertall">/* phone, before play: the poster is cropped from its middle, not pinned to one edge */@media (max-width:759px){body:not(.playing) .stage-port .poster-bg{object-position:50% 50%!important}}</style><style data-fx="expandvis">
.stage-ctl #closeBtn[hidden]{display:none!important}

/* the control is a 44px round button: one icon at a time, never the expand, collapse and back glyphs stacked */
.stage-ctl .expand-btn .ic-expand,.stage-ctl .expand-btn .ic-collapse,.stage-ctl .expand-btn .ic-back{display:none!important}
.stage-ctl .expand-btn[aria-pressed="false"] .ic-expand{display:block!important}
.stage-ctl .expand-btn[aria-pressed="true"] .ic-back{display:block!important}
</style>
<style data-fx="theme">.thm{position:relative;display:flex;align-items:center;justify-content:center;min-width:36px;min-height:36px;margin-inline-start:6px}
.thm .thm-b{display:none;width:36px;height:36px;place-items:center;padding:0;border:0;background:transparent;color:var(--mut,#5A6270);border-radius:8px;cursor:pointer;line-height:1}
.thm .thm-b svg{width:18px;height:18px}
.thm .thm-b:hover{color:var(--txt,#15181D)}
.thm .thm-b[aria-pressed="true"]{display:grid;color:var(--txt,#15181D)}
.thm[data-open="1"]{z-index:80}
.thm[data-open="1"]::before{content:"";position:absolute;top:100%;inset-inline-end:0;width:46px;height:142px;background:var(--bg2,var(--bg,#fff));border:1px solid var(--line,#DDE1E8);border-radius:10px;box-shadow:0 12px 28px rgba(0,0,0,.34);z-index:80}
.thm[data-open="1"] .thm-b{display:grid;position:absolute;inset-inline-end:1px;width:44px;height:44px;background:transparent;border:0;border-radius:0;z-index:81;color:var(--mut,#5A6270)}
.thm[data-open="1"] .thm-b[aria-pressed="true"]{color:var(--txt,#15181D)}
.thm[data-open="1"] .thm-b[data-t="system"]{top:calc(100% + 2px)}
.thm[data-open="1"] .thm-b[data-t="light"]{top:calc(100% + 48px)}
.thm[data-open="1"] .thm-b[data-t="dark"]{top:calc(100% + 94px)}
.thm[data-open="1"] .thm-b + .thm-b{box-shadow:0 -1px 0 var(--line,#DDE1E8)}
@media(max-width:759px){.thm{min-width:44px;min-height:44px}.thm .thm-b[aria-pressed="true"]{width:44px;height:44px}.thm .thm-b[aria-pressed="true"] svg{width:20px;height:20px}}</style><style data-fx="cardframe">.b2-c .b2-art{border:0!important}.b2-c .b2-art::after{box-shadow:none!important}.b2-c .b2-art img{transform:none!important}</style><style data-fx="postermobile">@media(max-width:820px){body:not(:has(.poster[hidden])) .stage{}.poster-bg{object-fit:cover!important;object-position:50% 45%!important}}</style><style id="stage-min-h">@media(max-width:759px){.stage-frame:has(> .poster:not([hidden])){min-height:236px!important}}</style><style data-fx="playerctl2">.stage-bar{position:relative!important;inset:auto!important;top:auto!important;right:auto!important;bottom:auto!important;left:auto!important;z-index:auto!important;display:flex!important;align-items:center;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;flex:0 0 auto!important;padding:8px 10px!important;gap:7px;background:rgba(13,7,36,.97)!important;border-bottom:1px solid var(--line)!important}.stage-bar .bar-btn,.stage-bar .mute-btn,.stage-bar .expand-btn{position:static!important;inset:auto!important;top:auto!important;right:auto!important;bottom:auto!important;left:auto!important;z-index:auto!important;width:auto!important;height:auto!important;min-width:44px;min-height:44px}.stage-bar .bar-btn[hidden],.stage-bar .expand-btn[hidden],.stage-bar .mute-btn[hidden]{display:none!important}.stage-bar #closeBtn{order:-1;margin-inline-start:0!important;margin-inline-end:auto!important}.stage-bar .mute-btn{margin-inline-start:auto!important;margin-inline-end:0!important}.stage-bar .bar-btn,.stage-bar .expand-btn,.stage-bar .mute-btn{display:inline-flex!important;align-items:center!important;justify-content:center!important;line-height:1!important;padding:0 10px!important}.stage-bar .bar-btn svg,.stage-bar .mute-btn span{display:block!important;margin:auto!important}</style><style data-fx="dstage">@media (min-width:1024px){body:has(.b2-gcard) .b2-gcard.b2-gcard-narrow{float:none!important;width:fit-content!important;max-width:calc(100% - 48px)!important;margin:16px auto 0!important}body:has(.b2-gcard) .b2-gcard.b2-gcard-narrow .stage{width:calc(min(80vh,880px) * var(--gar,4/3) + 2px)!important;max-width:100%!important;margin-inline:auto!important}.poster-bg:not(.poster-bg-blur){object-fit:cover!important;object-position:center!important;filter:none!important;-webkit-filter:none!important;transform:none!important}.poster-bg-blur{object-fit:cover!important;filter:blur(24px) saturate(1.15) brightness(.55)!important;transform:scale(1.2)!important;pointer-events:none}.poster-veil{background:linear-gradient(rgba(13,7,36,.18),rgba(13,7,36,.42))!important}body:has(.b2-gcard) .crumbs,body:has(.b2-gcard) .shr,body:has(.b2-gcard) .rt-sig,body:has(.b2-gcard) .b2-glede,body:has(.b2-gcard) .b2-fx,body:has(.b2-gcard) .b2-ctl,body:has(.b2-gcard) .b2-gh{width:min(calc(100% - 48px),760px)!important;max-width:760px!important;margin-inline:auto!important}body:has(.b2-gcard) .b2-nxhead,body:has(.b2-gcard) .b2-nx{width:min(calc(100% - 48px),1100px)!important;max-width:1100px!important;margin-inline:auto!important}body:has(.b2-gcard) .b2-nx{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:1px!important}body:has(.b2-gcard) .b2-nx > a:nth-child(n+13){display:none!important}}</style><style data-fx="poster2">.poster-bg:not(.poster-bg-blur){object-fit:cover!important;object-position:center!important;filter:none!important;-webkit-filter:none!important;transform:none!important}.poster-bg.poster-bg-blur{object-fit:cover!important;object-position:50% 50%!important;filter:blur(24px) saturate(1.15) brightness(.62)!important;transform:scale(1.15)!important;pointer-events:none}.b2-nxhead{display:flex!important;flex-wrap:wrap!important;gap:6px 10px!important;align-items:baseline!important;justify-content:space-between!important}.poster-veil{background:linear-gradient(rgba(13,7,36,.22),rgba(13,7,36,.52))!important}.up-cue{position:relative!important;z-index:3!important;flex:0 0 auto!important;inset:auto!important}.stage-frame{margin-top:0!important}.turn-cue{position:relative!important;inset:auto!important;flex:0 0 auto!important}.stage-port .turn-cue{display:none!important}.stage-land .up-cue{display:none!important}</style><style data-fx="sigfix">.b2-star{color:var(--mut,#8A90A0)!important}.b2-star.on{color:#F5A623!important}.b2-sig .b2-avg{display:none!important}.stage-bar .stage-title,.stage-bar .chip{color:#F2EFFA!important}</style><style data-fx="themevars">:root{--bg1:#F4F5F7;--bg2:#FFFFFF;--bg:#F4F5F7;--card:#FFFFFF;--sf:#FFFFFF;--line:#DDE1E8;
 --txt:#15181D;--dim:#5A6270;--mut:#5A6270;--acc:#4C7A00;--onacc:#FFFFFF;--teal:#0F766E;
 --glass:rgba(17,24,39,.05);color-scheme:light}
@media (prefers-color-scheme:dark){
 :root:not([data-theme="light"]){--bg1:#0B1220;--bg2:#0E1730;--bg:#0B1220;--card:#141C31;--sf:#141C31;
  --line:#25304A;--txt:#E8ECF5;--dim:#93A0B8;--mut:#93A0B8;--acc:#C6F94D;--onacc:#0A0A0B;--teal:#2DD4BF;
 --glass:var(--glass);color-scheme:dark}
}
:root[data-theme="dark"]{--bg1:#0B1220;--bg2:#0E1730;--bg:#0B1220;--card:#141C31;--sf:#141C31;
 --line:#25304A;--txt:#E8ECF5;--dim:#93A0B8;--mut:#93A0B8;--acc:#C6F94D;--onacc:#0A0A0B;--teal:#2DD4BF;
 --glass:var(--glass);color-scheme:dark}
:root[data-theme="light"]{--bg1:#F4F5F7;--bg2:#FFFFFF;--bg:#F4F5F7;--card:#FFFFFF;--sf:#FFFFFF;
 --line:#DDE1E8;--txt:#15181D;--dim:#5A6270;--mut:#5A6270;--acc:#4C7A00;--onacc:#FFFFFF;--teal:#0F766E;color-scheme:light}</style><style data-fx="bnav-clean">.bnav{position:fixed;left:0;right:0;bottom:0;z-index:40;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));background:var(--card);border-top:1px solid var(--line);backdrop-filter:blur(10px);padding:6px 4px calc(6px + env(safe-area-inset-bottom))}.bnav a,.bnav button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;min-height:48px;padding:4px 0;font-size:10.5px;line-height:1.15;color:var(--dim);background:none;border:0;font-family:inherit;text-decoration:none;text-align:center}.bnav a svg,.bnav .ic svg{width:20px;height:20px;flex:0 0 20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.bnav .on{color:var(--acc)}@media (min-width:700px){.bnav{display:none}}body.playing .bnav{display:none}/* the bar is 61px at 390 and 67px where the longest label wraps; 84px leaves at least 17px of clear page under it at every width */body{padding-bottom:calc(84px + env(safe-area-inset-bottom))}@media (min-width:700px){body{padding-bottom:0}}</style><style data-fx="unifyA">header.b2-hd{height:50px}.foot-cols{grid-template-columns:1fr}</style><link rel="stylesheet" href="/assets/overrides.css?v=d6fbad2f4852"><script src="/assets/pg-ads.v2.js?v=393a21105f" defer></script>
<style data-fx="posterpos">/* 14 Dec 2026: the poster is pinned to its top on every breakpoint, phone included. */.stage-port .poster-bg{object-position:50% 0!important}body:not(.playing) .stage-port .poster-bg{object-position:50% 0!important}@media (max-width:759px){body:not(.playing) .stage-port .poster-bg{object-position:50% 0!important}}@media (max-width:820px){.poster-bg{object-position:50% 0!important}}</style><style>.b2-play{display:grid;grid-template-columns:80px auto 80px;gap:14px;justify-content:center;align-items:start;max-width:1360px;margin:10px auto 0;padding:0 12px}.b2-play .b2-gcard{margin:0;width:min(100%,calc((100dvh - 190px) * var(--gcardr,1.4)));margin-inline:auto}.b2-rail{display:flex;flex-direction:column;gap:8px;max-height:min(calc(100dvh - 130px),800px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;-ms-overflow-style:none;padding:0}.b2-rail::-webkit-scrollbar{display:none}.b2-ic{display:block;width:80px;height:80px;flex:0 0 auto;border-radius:15px;overflow:hidden;background:var(--card);border:1px solid var(--line);box-shadow:0 2px 10px rgba(0,0,0,.18)}.b2-ic img{display:block;width:100%;height:100%;object-fit:cover;border:0}.b2-strip{display:flex;gap:10px;justify-content:space-between;width:fit-content;max-width:100%;margin:12px auto 0;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x proximity;scrollbar-width:none;padding:0}.b2-strip::-webkit-scrollbar{display:none}.b2-strip .b2-ic{flex:0 0 auto;scroll-snap-align:start}@media (max-width:1099px){.b2-play{grid-template-columns:minmax(0,1fr);padding:0 10px}.b2-rail{display:none}.b2-play .b2-gcard{width:100%}.b2-strip{gap:9px}.b2-strip .b2-ic{width:84px;height:84px}}</style><link rel="stylesheet" href="/assets/box-privacy.v1.css?v=4143f49096">
<script src="/assets/box-privacy.v1.js?v=b1be4fc73c" defer></script>
<style data-fx="dayframe">/* day theme: the page is a tinted off-white so a white card reads as a card, and every tile and   stage carries a line heavy enough to survive a phone screen at arm's length */html[data-theme="light"]{--bg:#E6E9EF}[data-theme="light"] .stage{background:#fff;border-color:#AEB7C6;box-shadow:0 10px 28px rgba(16,24,40,.12)}[data-theme="light"] .stage-frame{background:#fff}[data-theme="light"] .b2-c .b2-art{background:#fff;border:2px solid #AEB7C6}/* text that was hardcoded for a dark card and went invisible on a white one: measured at a   contrast ratio of 1.59 on a game page and 1.69 on the active category chip */[data-theme="light"] .b2-ctl .ctrl{color:#2A2F3A}[data-theme="light"] .b2-ch.on b{color:inherit}/* the stage bar sits on a dark gradient in both themes, so its text is light in both */.stage-bar .stage-title,.stage-bar .chip{color:#F2EFFA}</style><script src="/assets/site.rate.989dd96c70.js?v=989dd96c70" defer></script>
<link rel="stylesheet" href="/assets/ctl.12px.v1.css?v=792c060d27">
</head>
<body data-lang="fr" data-ar="https://boxgames.online/ar/game/2048/" data-fr="https://boxgames.online/fr/game/2048/"><div class="b2-gbar"><button class="mnu-btn" id="menuBtn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="navDrawer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><a class="b2-mk" href="/fr/"><img class="b2-bmk" src="/assets/mark.svg" alt="" aria-hidden="true" width="22" height="22" decoding="async">Box Games</a><div class="b2-lgw"><button class="b2-lgb" id="langBtn" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="langMenu" aria-label="Language"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/></svg></button><ul class="b2-lgm" id="langMenu" hidden><li><a href="https://boxgames.online/game/2048/" hreflang="en">EN</a></li><li><a href="https://boxgames.online/fr/game/2048/" hreflang="fr" class="on">FR</a></li><li><a href="https://boxgames.online/ar/game/2048/" hreflang="ar">AR</a></li></ul>         </div><form class="b2-srch" role="search" action="/fr/search/" method="get"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg><input class="b2-sq" type="search" name="q" placeholder="Rechercher un jeu" aria-label="Rechercher un jeu" autocomplete="off"></form><span class="b2-lgs b2-lgs-dw"><a class="b2-lg" href="/game/2048/" hreflang="en">EN</a><a class="b2-lg" href="/ar/game/2048/" hreflang="ar">ع</a><a class="b2-lg on" href="/fr/game/2048/" hreflang="fr">FR</a></span> <div class="thm" id="thmSeg" role="group" aria-label="Colour theme" data-l="fr"><button type="button" class="thm-b" data-t="system" aria-pressed="true" title="Système" aria-label="Système"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/></svg></button><button type="button" class="thm-b" data-t="light" aria-pressed="false" title="Clair" aria-label="Clair"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.4v2.6M12 19v2.6M2.4 12H5M19 12h2.6M5.2 5.2l1.8 1.8M17 17l1.8 1.8M18.8 5.2L17 7M7 17l-1.8 1.8"/></svg></button><button type="button" class="thm-b" data-t="dark" aria-pressed="false" title="Sombre" aria-label="Sombre"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.2 14.6A8.3 8.3 0 1 1 9.4 3.8a6.6 6.6 0 0 0 10.8 10.8z"/></svg></button></div></div><div class="pg-ad pg-ad-hd" data-ad="banner_4" aria-hidden="true"><div id="pgadhd"></div></div><main><nav class="crumbs" aria-label="breadcrumb"><a href="https://boxgames.online/fr/">Box Games</a> › <a href="https://boxgames.online/fr/category/puzzle/">Réflexion</a> › <span>2048</span></nav><div class="b2-play" data-por="1" style="--pr:0.56250;--pb:url('/assets/posters/2048-l.webp')"><aside class="b2-rail b2-rail-l" aria-label="Plus de jeux"><a class="b2-ic" href="/fr/game/100-doors-escape-puzzle/" title="100 Doors Escape Puzzle"><img src="/assets/icons/v2/100-doors-escape-puzzle-120.webp" alt="100 Doors Escape Puzzle" width="120" height="120" loading="eager" decoding="async"></a><a class="b2-ic" href="/fr/game/10x10-block-puzzle-classic/" title="10x10! Block Puzzle Classic"><img src="/assets/icons/v2/10x10-block-puzzle-classic-120.webp" alt="10x10! Block Puzzle Classic" width="120" height="120" loading="eager" decoding="async"></a><a class="b2-ic" href="/fr/game/2048-cube/" title="2048 Cube Merge Block"><img src="/assets/icons/v2/2048-cube-120.webp" alt="2048 Cube Merge Block" width="120" height="120" loading="eager" decoding="async"></a><a class="b2-ic" href="/fr/game/2048-x2-merge-blocks/" title="2048 X2 Merge Blocks"><img src="/assets/icons/v2/2048-x2-merge-blocks-120.webp" alt="2048 X2 Merge Blocks" width="120" height="120" loading="eager" decoding="async"></a><a class="b2-ic" href="/fr/game/alex-meets-ally-autumn/" title="Alex Meets Ally Autumn"><img src="/assets/icons/v2/alex-meets-ally-autumn-120.webp" alt="Alex Meets Ally Autumn" width="120" height="120" loading="eager" decoding="async"></a><a class="b2-ic" href="/fr/game/arrow-escape-maze-puzzle/" title="Arrow Escape - Maze Puzzle"><img src="/assets/icons/v2/arrow-escape-maze-puzzle-120.webp" alt="Arrow Escape - Maze Puzzle" width="120" height="120" loading="eager" decoding="async"></a><a class="b2-ic" href="/fr/game/arrow-jam-3d/" title="Arrow Jam 3D"><img src="/assets/icons/v2/arrow-jam-3d-120.webp" alt="Arrow Jam 3D" width="120" height="120" loading="eager" decoding="async"></a><a class="b2-ic" href="/fr/game/arrowmiz/" title="Labyrinthe des flèches 2026"><img src="/assets/icons/v2/arrowmiz-120.webp" alt="Labyrinthe des flèches 2026" width="120" height="120" loading="eager" decoding="async"></a></aside><div class="b2-gcard b2-gcard-narrow b2-gcard-cover" data-name="2048" style="--gcardr:0.69565"><div class="stage stage-self stage-port" id="stage" style="--posr:1600/1200;--gar:1080/1920;--garr:0.56250;--garp:0.56250;--gpos:800/1000;--gposr:0.8">
    @@STAGE@@@@PROSE@@<footer class="foot">
  <div class="foot-cols">
    <div>
      <p class="foot-brand">Box Games</p>
      <p class="foot-note">Des jeux de navigateur gratuits, légers et rapides, sans installation.</p>
    </div>
    <div>
      <p class="foot-h">Sections</p>
      <a href="../../">Accueil</a>
      <a href="../../games/">Tous les jeux</a>
      <a href="../../category/arcade/">Arcade</a>
      <a href="../../category/puzzle/">Réflexion</a><a href="../../tag/cards-and-numbers/">Cartes</a>      <a href="../../search/">Recherche</a>
    </div>
    <div>
      <p class="foot-h">Langues</p>
      <a href="https://boxgames.online/game/2048/">English</a>
      <a href="https://boxgames.online/ar/game/2048/">العربية</a>
      <a href="https://boxgames.online/fr/game/2048/" class="on">Français</a>
    </div>
  </div>
  <div class="foot-theme"><span class="ft-l">Couleur</span><span class="ft-b" id="themeSeg" role="group" aria-label="Thème de couleur"><button type="button" data-t="system" aria-pressed="true">Système</button><button type="button" data-t="light" aria-pressed="false">Clair</button><button type="button" data-t="dark" aria-pressed="false">Sombre</button></span></div><p class="foot-legal">© 2026 Box Games <span>· <a href="../../faq/">FAQ</a></span> <span>· <a href="../../about/">À propos</a></span> <span>· <a href="../../privacy/">Confidentialité</a></span> <span>· <a href="../../cookie-policy/">Cookies</a></span> <span>· <a href="../../terms/">Conditions</a></span> <span>· <a href="../../contact/">Contact</a></span></p>
</footer>
<nav class="bnav" style="grid-template-columns:repeat(4,1fr)" aria-label="main">
  <a href="/fr/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.6 12 3.2l9 7.4"/><path d="M5.6 9.7v11h12.8v-11"/></svg>Accueil</a>
  <a href="/fr/games/"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="3.2" width="7.2" height="7.2" rx="1.6"/><rect x="13.6" y="3.2" width="7.2" height="7.2" rx="1.6"/><rect x="3.2" y="13.6" width="7.2" height="7.2" rx="1.6"/><rect x="13.6" y="13.6" width="7.2" height="7.2" rx="1.6"/></svg>Tous les jeux</a>
  
  <a class="nav-own" href="/fr/from-box-games/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 20 7.5v9L12 20.8 4 16.5v-9z"/><path d="M4 7.5l8 4.3 8-4.3M12 11.8v9"/></svg>Par Box Games</a>
  <a href="/fr/search/"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.6"/><path d="M20 20l-4.4-4.4"/></svg>Recherche</a>
</nav>
</div>
<script src="../../../assets/site.c22f0cbcc425.js?v=84b89ce0b7"></script>
<script>(function(){var r=document.querySelectorAll(".b2-chips");function f(){for(var i=0;i<r.length;i++){var e=r[i],m=e.scrollLeft<0?-e.scrollLeft:e.scrollLeft,more=e.scrollWidth-e.clientWidth-m>1;if(more!==(e.getAttribute("data-more")==="1"))e.setAttribute("data-more",more?"1":"0");var w=e.parentNode;if(w&&w.className==="b2-chipwrap")w.setAttribute("data-more",more?"1":"0")}}f();addEventListener("resize",f);addEventListener("load",f);for(var j=0;j<r.length;j++)r[j].addEventListener("scroll",f,{passive:true})})();(function(){var h=0,p=location.pathname;for(var i=0;i<p.length;i++)h=(h*31+p.charCodeAt(i))|0;document.body.className+=" bg"+(((h%4)+4)%4+1)})();addEventListener("error",function(e){var t=e.target;if(t&&t.tagName=="IMG")g(t)},true);function g(i){if(i.getAttribute("data-rt")){i.style.visibility="hidden";return}i.setAttribute("data-rt","1");setTimeout(function(){var s=i.getAttribute("src");if(!s||s.indexOf("data:")==0)return;i.removeAttribute("srcset");i.removeAttribute("sizes");i.removeAttribute("src");i.setAttribute("src",s+(s.indexOf("?")<0?"?r=1":"&r=1"))},900)}function h(){var a=document.querySelectorAll(".b2-art img");for(var k=0;k<a.length;k++){if(a[k].complete&&a[k].naturalWidth===0&&!a[k].getAttribute("data-rt"))g(a[k])}}addEventListener("load",h);setTimeout(h,2500);</script>
<style data-fx="stageori">/* the frame follows the game, not the flex chain: height comes from the aspect */@media (max-width:820px){html body .b2-gcard .stage-frame,html body .b2-gcard.b2-gcard-cover .stage-frame,html body .b2-gcard.b2-gcard-narrow .stage-frame,html body.playing .b2-gcard .stage-frame{height:auto!important;max-height:none!important;width:100%!important;aspect-ratio:var(--gar,0.69565)!important}}/* kh-playfull: playing mode owns the whole screen */@media (max-width:820px){body.playing .b2-gbar,body.playing .bnav{display:none!important}}</style><script data-fx="prefetch">(function(){if(!document.querySelector(".stage-self"))return;var c=navigator.connection||{};if(c.saveData)return;if(c.effectiveType&&/(^|-)2g$/.test(c.effectiveType))return;var done=false;function warm(){if(done)return;done=true;["/play/index.pck.br","/shared/index.wasm.br"].forEach(function(u){try{fetch(u,{credentials:"same-origin",priority:"low"}).catch(function(){});}catch(e){}});}function arm(){var p=document.getElementById("poster")||document.querySelector(".poster");if(p){p.addEventListener("pointerdown",warm,{once:true});p.addEventListener("touchstart",warm,{once:true,passive:true});}if(window.requestIdleCallback){requestIdleCallback(warm,{timeout:2500});}else{setTimeout(warm,1500);}}if(document.readyState==="complete")arm();else window.addEventListener("load",arm);})();</script>
<div class="dw-scrim" id="dwScrim" hidden></div><aside class="dw" id="navDrawer" role="dialog" aria-modal="true" aria-label="Catégories" hidden><div class="dw-h"><span>Catégories</span><button class="dw-x" type="button" aria-label="Fermer">&times;</button></div><nav class="dw-list"><a href="/fr/category/action/">Action<span>73</span></a><a href="/fr/category/arcade/">Arcade<span>206</span></a><a href="/fr/category/puzzle/">Puzzle<span>225</span></a><a href="/fr/category/sports/">Sport<span>38</span></a><a href="/fr/category/racing/">Course<span>66</span></a><a href="/fr/category/shooting/">Tir<span>40</span></a><a href="/fr/category/strategy/">Stratégie<span>27</span></a><a href="/fr/category/two-player/">Deux joueurs<span>15</span></a><a class="dw-own" href="/fr/from-box-games/">Nos créations</a></nav></aside><script id="dwJs">(function(){
var b=document.getElementById('menuBtn'),d=document.getElementById('navDrawer'),s=document.getElementById('dwScrim');
if(!b||!d||!s) return;
var last=null;
function open(){last=document.activeElement;s.hidden=false;d.hidden=false;requestAnimationFrame(function(){s.classList.add('on');d.classList.add('open');});b.setAttribute('aria-expanded','true');document.body.style.overflow='hidden';var f=d.querySelector('a,button');if(f)f.focus();}
function close(){s.classList.remove('on');d.classList.remove('open');b.setAttribute('aria-expanded','false');document.body.style.overflow='';setTimeout(function(){s.hidden=true;d.hidden=true;},220);if(last&&last.focus)last.focus();}
b.addEventListener('click',function(){d.classList.contains('open')?close():open();});
s.addEventListener('click',close);
d.querySelector('.dw-x').addEventListener('click',close);
d.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){close();});});
document.addEventListener('keydown',function(e){
 if(e.key==='Escape'&&d.classList.contains('open')){e.preventDefault();close();}
 if(e.key==='Tab'&&d.classList.contains('open')){
  var f=d.querySelectorAll('a,button'),first=f[0],lastEl=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();lastEl.focus();}
  else if(!e.shiftKey&&document.activeElement===lastEl){e.preventDefault();first.focus();}
 }
});
})();</script>
<style id="hdr-fit">
.dw-lgs{display:flex;gap:8px;padding:12px 16px 4px;border-top:1px solid var(--line);margin-top:8px}
.dw-lgs a{flex:1;height:38px;display:grid;place-items:center;border:1px solid var(--line);border-radius:8px;font-size:13px;font-weight:700;color:var(--mut);text-decoration:none}
.dw-lgs a.on{color:var(--txt);border-color:#3a3d44}
@media (max-width:430px){
 .b2-hd .b2-lgs-dw{display:none}
 .b2-hd{overflow:hidden;gap:8px;padding:0 10px}
 .b2-hd .b2-bm{flex:0 0 auto;min-width:0}
 .b2-hd .b2-srch{flex:0 0 34px;width:34px;height:34px;padding:0;justify-content:center;margin-inline-start:auto}
 .b2-hd .b2-srch input.b2-sq{display:none}
 .b2-hd .b2-srch svg{width:16px;height:16px;flex:0 0 16px}
.b2-gbar{overflow:hidden}
 .b2-gbar .b2-lgs-dw{display:none}
 .b2-gbar .b2-srch{flex:0 0 34px;width:34px;height:34px;padding:0;justify-content:center}
 .b2-gbar .b2-srch input.b2-sq{display:none}
 .b2-gbar .b2-srch svg{width:16px;height:16px;flex:0 0 16px}
 .b2-lgs{gap:2px}
 .b2-lg{min-width:24px;padding:0 4px;font-size:10px;height:28px}
}
</style><script data-fx="langmenu">(function(){var b=document.getElementById("langBtn"),m=document.getElementById("langMenu");if(!b||!m)return;
function place(){var r=b.getBoundingClientRect(),w=m.offsetWidth||96;var left=(getComputedStyle(document.documentElement).direction==="rtl")?r.left:r.right-w;left=Math.max(8,Math.min(left,window.innerWidth-w-8));m.style.left=left+"px";m.style.top=(r.bottom+6)+"px";}
function open(){m.hidden=false;place();b.setAttribute("aria-expanded","true");}
function close(){m.hidden=true;b.setAttribute("aria-expanded","false");}
b.addEventListener("click",function(e){e.preventDefault();e.stopPropagation();if(m.hidden)open();else close();});
document.addEventListener("click",function(e){if(!m.hidden&&!m.contains(e.target)&&e.target!==b)close();});
document.addEventListener("keydown",function(e){if(e.key==="Escape")close();});
window.addEventListener("resize",function(){if(!m.hidden)place();});
})();</script><script data-fx="srchopen">(function(){var f=document.querySelector(".b2-hd .b2-srch, .b2-gbar .b2-srch");if(!f)return;var i=f.querySelector("input.b2-sq");
function open(){f.classList.add("b2-sqopen");if(i){i.hidden=false;setTimeout(function(){try{i.focus();}catch(e){}},0);}}
function close(){f.classList.remove("b2-sqopen");if(i)i.blur();}
f.addEventListener("click",function(e){if(window.innerWidth>430)return;if(f.classList.contains("b2-sqopen")){if(e.target===i||e.target.tagName==="INPUT")return;e.preventDefault();if(!i.value.trim())return;}else{e.preventDefault();open();}});
f.addEventListener("submit",function(e){if(window.innerWidth<=430&&!(i&&i.value.trim()))e.preventDefault();});
if(i){i.addEventListener("keydown",function(e){if(e.key==="Escape")close();});i.addEventListener("blur",function(){if(!i.value.trim())close();});}
})();</script><style data-fx="tileframe">/* the frame belongs to the card, not to the artwork */.b2-c .b2-art{position:relative;container-type:inline-size}.b2-c .b2-art::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 calc(4.6cqw) #FAF4E1;pointer-events:none;z-index:3}/* the art is cropped inside the card so a border a publisher painted into the image falls   outside the visible box: without this a GamePix cover shows its own white edge plus the   cream band and reads twice as thick as our full-bleed art */.b2-c .b2-art img{transform:scale(1.1);transform-origin:center}</style><style data-fx="posterlogo">.poster-bg{position:absolute;inset:0;top:0;left:0;width:100%;height:100%;filter:blur(3px);transform:scale(1.06);max-width:none;max-height:none;object-fit:cover!important;object-position:50% 50%!important;padding:0!important;box-sizing:border-box;display:block}.stage-port .poster-bg{object-position:50% 0!important}.poster-veil{position:absolute;inset:0;background:radial-gradient(62% 58% at 50% 50%,rgba(11,6,30,.42) 0%,rgba(11,6,30,.20) 55%,rgba(11,6,30,.08) 80%),linear-gradient(rgba(13,7,36,.16),rgba(13,7,36,.44))!important}.poster{gap:14px;padding:20px 14px;justify-content:center}.poster .play-circle{flex:0 0 auto}.poster .play-label{line-height:1.3;text-wrap:balance}.poster .play-sub{line-height:1.45;max-width:min(92%,46ch);text-wrap:pretty}.poster .play-hint{position:relative;z-index:2;margin:0;padding:0 14px;font-size:12px;line-height:1.4;color:#fff;opacity:.92;text-align:center;max-width:min(92%,44ch);text-wrap:pretty}@container (max-width:420px){.poster{gap:12px;padding:16px 10px}.poster .play-circle{width:clamp(30px,16%,52px)}.poster .play-label{font-size:14px}.poster .play-sub{font-size:11px;line-height:1.35}.poster .play-hint{font-size:10.5px;line-height:1.3;padding:0 8px}}</style><script data-fx="themesync">(function(){var K='bg_theme';
function groups(){return [].slice.call(document.querySelectorAll('#thmSeg,#themeSeg'))}
function mode(){try{var v=localStorage.getItem(K);return (v==='light'||v==='dark')?v:'system'}catch(e){return 'system'}}
function resolve(m){if(m==='light'||m==='dark')return m;return (window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'}
function paint(){var c=mode();groups().forEach(function(g){[].forEach.call(g.querySelectorAll('[data-t]'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-t')===c?'true':'false')})})}
function apply(m){try{if(m==='system')localStorage.removeItem(K);else localStorage.setItem(K,m)}catch(e){}
document.documentElement.setAttribute('data-theme',resolve(m));paint()}
function closeAll(){groups().forEach(function(x){x.removeAttribute('data-open')})}
document.addEventListener('click',function(e){
var b=e.target.closest?e.target.closest('[data-t]'):null;
if(!b){closeAll();return}
var g=b.closest('#thmSeg,#themeSeg');if(!g)return;
e.preventDefault();
var s=b.closest('#thmSeg');
if(s&&!s.hasAttribute('data-open')&&b.getAttribute('aria-pressed')==='true'){s.setAttribute('data-open','1');return}
apply(b.getAttribute('data-t'));closeAll()},false);
document.addEventListener('keydown',function(e){
if(e.key!=='Escape'&&e.keyCode!==27)return;
if(!document.querySelector('#thmSeg[data-open],#themeSeg[data-open]'))return;
closeAll();var g=document.getElementById('thmSeg');
if(g){var a=g.querySelector('[aria-pressed="true"]');if(a&&a.focus)a.focus()}
e.preventDefault()},false);
window.addEventListener('resize',function(){closeAll()},false);
paint();
if(window.matchMedia){var mq=matchMedia('(prefers-color-scheme: dark)');
var on=function(){if(mode()==='system')document.documentElement.setAttribute('data-theme',resolve('system'))};
if(mq.addEventListener)mq.addEventListener('change',on);else if(mq.addListener)mq.addListener(on)}})();</script>
<script data-fx="mute">(function(){var b=document.getElementById("muteBtn"),f=document.getElementById("gameFrame");if(!b||!f)return;var on=true;function paint(){b.setAttribute("aria-pressed",on?"false":"true");b.setAttribute("aria-label",on?"Sound":"Muted");b.setAttribute("title",on?"Sound":"Muted");var s=b.querySelector("span");if(s)s.textContent=on?"\uD83D\uDD0A":"\uD83D\uDD07";}b.addEventListener("click",function(){on=!on;paint();try{f.contentWindow.postMessage({bg:"mute",on:on},"*");}catch(e){}});paint();})();</script>@@JSONLD@@








<style data-fx="playerfit">
/* the frame is the game's own shape: full card width, height from the ratio */
.stage-frame{width:100%!important;height:auto!important;aspect-ratio:var(--gar,16/9)!important;max-height:none!important}
.stage-frame>iframe{display:block;width:100%!important;height:100%!important;border:0}
@media(max-width:759px){
.stage{width:100%!important;max-width:100%!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important}
}
/* the expanded player owns the screen; the frame is the biggest box of the game's own ratio that
   fits inside it, centred, so the player paints the game edge to edge instead of in a band */
body.expanded .stage{position:fixed!important;inset:0!important;width:auto!important;max-width:none!important;height:100dvh!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;display:flex!important;flex-direction:column!important;overflow:hidden!important;z-index:70}
body.expanded .stage-frame,body.playing .stage-frame,.stage:fullscreen .stage-frame,.stage:-webkit-full-screen .stage-frame{width:min(100%,calc(100dvh * var(--garr,1.3333)))!important;height:auto!important;aspect-ratio:var(--gar,16/9)!important;max-height:100dvh!important;margin:auto!important;flex:0 0 auto!important;min-height:0!important}
.stage:fullscreen,.stage:-webkit-full-screen{width:auto!important;max-width:none!important;height:100dvh!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important}
/* the player paints the game inside this box, so the box the player gets must be the game's own
   shape. The frame's own size is written by other scripts on their own timers; this rule does not
   depend on that timing: the iframe takes the full height of the frame and derives its width. */
body.expanded .stage-frame,body.playing .stage-frame,.stage:fullscreen .stage-frame{display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden!important}
body.expanded .stage-frame>iframe,body.playing .stage-frame>iframe,.stage:fullscreen .stage-frame>iframe{position:relative!important;inset:auto!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;transform:none!important;width:min(100%,calc(100dvh * var(--garr,1.3333)))!important;height:auto!important;aspect-ratio:var(--gar,16/9)!important;max-width:100%!important;max-height:100%!important;margin:auto!important;flex:0 0 auto!important}
/* Anything that is not the game must be an overlay, never a flex item. `.stage-frame` becomes a
   centred flex row while playing, so a static child of any width moves the iframe by half that
   width and the frame clips the overflow. Measured 16 Dec 2026 on a 390x844 phone: a 284px
   `.bg-load` backdrop put the iframe at x=+142 with its right 142px cut off, and a 284px load cue
   did the same. Both are pinned to the frame's box instead of the row. */
body.playing .stage-frame>.bg-load,body.expanded .stage-frame>.bg-load,.stage:fullscreen .stage-frame>.bg-load{position:absolute!important;inset:0!important;width:100%!important;max-width:100%!important;height:100%!important;margin:0!important;flex:0 0 auto!important;z-index:0!important;pointer-events:none!important}
body.playing .stage-frame>div[id$="-status"],body.expanded .stage-frame>div[id$="-status"],.stage:fullscreen .stage-frame>div[id$="-status"]{position:absolute!important;left:0!important;right:0!important;top:50%!important;bottom:auto!important;transform:translateY(-50%)!important;width:auto!important;max-width:100%!important;margin:0!important;flex:0 0 auto!important;z-index:4!important;pointer-events:none!important}
body.playing .stage-frame>div[id$="-status"]>*,body.expanded .stage-frame>div[id$="-status"]>*,.stage:fullscreen .stage-frame>div[id$="-status"]>*{pointer-events:auto!important}
body.playing .stage-frame>iframe,body.expanded .stage-frame>iframe,.stage:fullscreen .stage-frame>iframe{position:relative!important;z-index:1!important}
body.pf-up .stage .up-cue{display:flex!important}
</style>
<script data-fx="playerfit">
(function(){
var stage=document.getElementById('stage'),frameEl=document.querySelector('.stage-frame'),ifr=document.getElementById('gameFrame');
if(!stage||!frameEl||!ifr)return;
var src=ifr.getAttribute('data-src')||ifr.getAttribute('src')||'';
/* The ratio is written on the page at build time (data-gw/data-gh). It is never read back from
   the DOM and never guessed: a page without a size gets no fit at all and keeps its old
   behaviour, because a wrong ratio is worse than no ratio (a 16/9 guess turned a portrait game
   landscape on phones). */
var gw=parseFloat(ifr.getAttribute('data-gw')||stage.getAttribute('data-gw'))||0;
var gh=parseFloat(ifr.getAttribute('data-gh')||stage.getAttribute('data-gh'))||0;
var m=/[?&]w=(\d+)[^&"]*&h=(\d+)/.exec(src);
var w=(m?+m[1]:0)||gw,h=(m?+m[2]:0)||gh;
if(!(w>0)||!(h>0)){return}
var r=w/h;
stage.style.setProperty('--gar',w+'/'+h);
stage.style.setProperty('--garr',r.toFixed(5));
stage.style.setProperty('--garp',r.toFixed(5));
stage.classList.toggle('pf-land',w>h);stage.classList.toggle('pf-port',h>=w);
/* the turn cue is a phone cue; a desktop window keeps the frame's own shape and says nothing */
function phone(){return window.matchMedia('(pointer:coarse)').matches||window.innerWidth<=759}
function orient(){
var wide=window.innerWidth>window.innerHeight,p=phone();
document.body.classList.toggle('pf-turn',p&&w>h&&!wide);
document.body.classList.toggle('pf-up',p&&h>w&&wide);
}
orient();
window.addEventListener('resize',orient);
window.addEventListener('orientationchange',orient);
function playState(){var c=document.body.classList;return c.contains('expanded')||c.contains('playing')}
function box(el,bw,bh){
/* 17 Dec 2026 (Main: "player_fit.py ميحطّش style.width ولا style.height على الفريم خالص"): no geometry
   is written from here at all. Inline width/height with !important outrank every stylesheet rule, which
   is how a portrait game stayed 404px wide inside a 903px column. The frame's shape now comes from
   assets/overrides.css (one frame per orientation) and the game letterboxes itself inside it. */
[el].forEach(function(e){if(!e)return;
e.style.removeProperty('width');e.style.removeProperty('height');
e.style.removeProperty('flex');e.style.removeProperty('margin');});
}
/* The player box is written by more than one script, and the inline !important they write beats any
   stylesheet rule. So the same box is written here, for the card frame and for the player frame the
   game is painted into, from the game's own ratio: the biggest fit inside the space it has. */
function fit(){
var W=window.innerWidth,H=window.innerHeight,bw,bh;
if(playState()){ bw=Math.min(W,H*r); bh=bw/r;
  ifr.style.setProperty('position','relative','important');
  ifr.style.setProperty('inset','auto','important');
} else {
  /* A landscape phone has almost no vertical room, and H-top mixes the page's own scroll position
     into the game's height, so the same page settled on a different frame on different loads
     (measured 100x178, 164x292 and 138x245 at 844x390 with identical CSS). There the frame comes
     from the stage's own height minus the control bar instead. */
  var avail;
  if(matchMedia('(min-width:700px) and (max-height:520px)').matches){
    var barEl=document.querySelector('.stage-bar');
    var barH=(barEl&&barEl.offsetHeight)||44;
    avail=(stage.clientHeight||0)-barH;
    if(!(avail>0)){ avail=H-((stage.getBoundingClientRect().top)||0)-10; }
  } else {
    var top=stage.getBoundingClientRect().top||0;
    avail=H-top-10;
  }
  /* 17 Dec 2026 (Main): in the normal state the box is the COLUMN, not the game's ratio. The
   frame takes the stage's own width and the height the stylesheet gives it (calc(100dvh - 160px)),
   and the game letterboxes inside - which is what Playgama does (their frame is 972x844 on a 1280
   screen for a PORTRAIT game, ratio 1.15, nothing like the game's own shape). Writing avail*r here
   is what kept a portrait game 403px wide inside a 903px column. */
bw=(stage.clientWidth||W); bh=(H-160);
}
if(!(bw>0)||!(bh>0))return;
/* 17 Dec 2026 (Main): a phone gets its geometry from the stylesheet, never from here. Written
   inline on 390 the frame took stage.clientWidth, and the card is fit-content there - so the
   card shrank to the frame, the frame shrank to the card, and the page ended up with a 125px
   strip. Clearing the inline values is what lets width:100% do its job. */
if(window.innerWidth<=820){[frameEl,ifr].forEach(function(el){if(!el)return;el.style.removeProperty('width');el.style.removeProperty('height');el.style.removeProperty('flex');el.style.removeProperty('margin');});return;}
box(frameEl,bw,bh); box(ifr,bw,bh);
/* on a landscape phone the card is exactly the frame plus its 12px side padding, so the stage is not
   a wide empty box with a small game in the corner and no page content sits beside the game */
var cardEl=stage.closest?stage.closest('.b2-gcard'):null;
if(cardEl&&matchMedia('(min-width:700px) and (max-height:520px)').matches){
  /* the card width is the stylesheet's job now (17 Dec 2026): a card pinned to the game's own
     ratio is what made two games of the same orientation measure differently. */
  /* the page scrolls to the player on load but stops short of the top, which left the bottom of the
     frame below the fold (measured: stage at y=120 in a 390px viewport, 76px of frame cut off). In
     landscape the card goes to the top of the screen once, so the whole frame is visible. */
  if(!window.__khFitScrolled){
    var cardTop=cardEl.getBoundingClientRect().top+window.pageYOffset;
    if(Math.abs(window.pageYOffset-cardTop)>4){ window.scrollTo(0,cardTop); window.__khFitScrolled=true; }
  }
}else if(cardEl&&cardEl.style.getPropertyValue('width')){
  cardEl.style.removeProperty('width');
}
}
var tick=0;
function startFit(){ if(tick) return; tick=setInterval(fit,300); }
function stopFit(){ if(tick){clearInterval(tick);tick=0;} fit(); }
function watch(){ if(playState()){ fit(); startFit(); } else { stopFit(); } }
new MutationObserver(watch).observe(document.body,{attributes:true,attributeFilter:['class']});
window.addEventListener('resize',fit);
window.addEventListener('load',function(){ [0,120,400].forEach(function(t){ setTimeout(fit,t); }); });
[0,120,400,900].forEach(function(t){ setTimeout(fit,t); });
watch();
})();
</script>
<!--fit_strip--><script>(function(){function fit(){var f=document.querySelector('.b2-play .stage-frame'),s=document.querySelector('.b2-strip');if(!f||!s)return;var w=Math.round(f.getBoundingClientRect().width),cap=document.documentElement.clientWidth-20;if(w<=0)return;if(w>cap)w=cap;if(Math.abs(s.getBoundingClientRect().width-w)>1){s.style.width=w+'px';}}fit();window.addEventListener('resize',fit);window.addEventListener('load',fit);})();</script>
<style data-fx="fs-screen">
/* expanded = fullscreen, also where the Fullscreen API does not exist (iOS Safari) */
html body.expanded{background:#05080d!important;overflow:hidden!important;overscroll-behavior:none!important}
html body.expanded .stage{background:#05080d!important}
body.expanded .stage-frame{box-shadow:0 0 0 100vmax #05080d!important}
body.expanded .stage-ctl{position:fixed!important;top:calc(env(safe-area-inset-top,0px) + 10px)!important;right:calc(env(safe-area-inset-right,0px) + 10px)!important;z-index:90!important;display:flex!important;gap:8px!important}
body.expanded .stage-ctl .bar-btn{background:rgba(10,14,20,.82)!important;color:#fff!important;border-color:rgba(255,255,255,.28)!important;box-shadow:0 6px 18px rgba(0,0,0,.5)!important}
body.expanded.pf-turn .stage .turn-cue{display:flex!important;position:fixed!important;left:50%!important;bottom:calc(env(safe-area-inset-bottom,0px) + 16px)!important;top:auto!important;transform:translateX(-50%)!important;z-index:85!important;width:auto!important;max-width:min(92vw,440px)!important;margin:0!important;border-radius:999px!important;padding:10px 16px!important;text-align:center!important;background:rgba(255,122,69,.18)!important;border:1px solid rgba(255,122,69,.5)!important;color:#fff!important}
</style>
<script data-fx="fs-screen">
/* the real Fullscreen API is asked for by site.js; this only covers the case where it did not
   engage, and it never fights a successful request */
(function(){
  var stage=document.getElementById("stage");if(!stage)return;
  var doc=document.documentElement;
  function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement||null}
  function ask(el){try{var f=el.requestFullscreen||el.webkitRequestFullscreen;if(!f)return false;
    var r=f.call(el);if(r&&r.catch)r.catch(function(){});return true}catch(e){return false}}
  function leave(){try{if(!fsEl())return;var x=document.exitFullscreen||document.webkitExitFullscreen;if(!x)return;
    var r=x.call(document);if(r&&r.catch)r.catch(function(){});}catch(e){}}
  var asked=false;
  /* other scripts on the page write the stage box INLINE with !important, and an inline
     !important beats any stylesheet rule. Measured: the stage shrank to the frame (693px of an
     844px screen) and the frame sat 17px low. So the expanded geometry is written inline here,
     and cleared again on collapse so the page returns exactly as it was. */
  var mine=["position","inset","top","left","right","bottom","width","height","max-width","max-height","margin","padding"];
  function fill(){stage.style.setProperty("position","fixed","important");stage.style.setProperty("inset","0","important");
    stage.style.setProperty("width","100vw","important");stage.style.setProperty("height","100dvh","important");
    stage.style.setProperty("max-width","none","important");stage.style.setProperty("max-height","none","important");
    stage.style.setProperty("margin","0","important");stage.style.setProperty("padding","0","important");}
  function unfill(){for(var i=0;i<mine.length;i++){stage.style.removeProperty(mine[i]);}
    try{window.dispatchEvent(new Event("resize"));}catch(e){}}
  var frame=document.querySelector(".stage-frame"),ifr=document.getElementById("gameFrame");
  /* the biggest box of the game own ratio that fits the screen, written inline so no other
     script on the page can leave the player 17px past the bottom edge (measured in landscape) */
  function fitFrame(){
    if(!frame)return;
    var r=parseFloat(getComputedStyle(stage).getPropertyValue("--garr"))||1.3333;
    var W=window.innerWidth,H=window.innerHeight,bw=Math.min(W,H*r),bh=bw/r;
    if(!(bw>0)||!(bh>0))return;
    frame.style.setProperty("position","absolute","important");frame.style.setProperty("inset","0","important");
    frame.style.setProperty("margin","auto","important");
    frame.style.setProperty("width",Math.round(bw)+"px","important");frame.style.setProperty("height",Math.round(bh)+"px","important");
    if(ifr){ifr.style.setProperty("width",Math.round(bw)+"px","important");ifr.style.setProperty("height",Math.round(bh)+"px","important");}
  }
  function unframe(){if(!frame)return;
    var k=["position","inset","margin","width","height"];for(var i=0;i<k.length;i++){frame.style.removeProperty(k[i]);}
    if(ifr){ifr.style.removeProperty("width");ifr.style.removeProperty("height");}}
  function sync(){
    var on=document.body.classList.contains("expanded"),live=!!fsEl();
    doc.classList.toggle("kh-fs-live",on&&live);
    doc.classList.toggle("kh-fs-fallback",on&&!live);
    if(on){fill();fitFrame();}else if(stage.style.getPropertyValue("position")==="fixed"){unframe();unfill();}
    /* fullscreen is requested by site.js inside the Play tap itself - one request, one place */
    if(!on){if(asked){asked=false;leave();}}
  }
  window.addEventListener("resize",function(){if(document.body.classList.contains("expanded"))fitFrame();});
  window.addEventListener("orientationchange",function(){setTimeout(function(){if(document.body.classList.contains("expanded"))fitFrame();},120);});
  var wasLive=!!fsEl();
  /* leaving fullscreen with ESC or the system gesture never removed `expanded`, so the page
     stayed fixed, the bottom nav stayed hidden and nothing scrolled. Drop the class on exit and
     the observer above puts the stage and the frame back. */
  function onFsChange(){var live=!!fsEl();
    [0,150,400,800,1500].forEach(function(t){setTimeout(function(){try{window.dispatchEvent(new Event("resize"));}catch(e){}},t);});
    if(live){wasLive=true;return;}
    if(wasLive&&document.body.classList.contains("expanded")){wasLive=false;document.body.classList.remove("expanded");}}
  document.addEventListener("fullscreenchange",onFsChange);
  document.addEventListener("webkitfullscreenchange",onFsChange);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:["class"]});
  sync();
})();
</script>
</body>
</html>
