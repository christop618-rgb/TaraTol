// Appearance: theme (light / dark / auto) and style (glass / solid), saved on this device
(function(){
 var h=document.documentElement,mq=matchMedia('(prefers-color-scheme: dark)');
 var get=function(k,d){try{return localStorage.getItem('taratol_'+k)||d}catch(e){return d}};
 function apply(){var t=get('theme','light');h.dataset.theme=t==='auto'?(mq.matches?'dark':'light'):t;h.dataset.style=get('style','glass')}
 window.TTTheme={get:get,set:function(k,v){try{localStorage.setItem('taratol_'+k,v)}catch(e){}apply()}};
 apply();if(mq.addEventListener)mq.addEventListener('change',apply);addEventListener('storage',apply);
 var L='html[data-theme]',D='html[data-theme=dark]',S='html[data-style=solid]';
 var each=function(p,list){return list.split(',').map(function(x){return p+' '+x}).join(',')};
 var cards='.bg-cardSurface,.nf-box,.nf-post,.nf-notice,.ach-card,.tts-card,.ttd-box,.nf-menu,.bg-white,#chatPanel';
 var texts='h2,h3,h4,p,span:not([class*=badge]),b,label,dt,dd,td,th,li,small';
 var css=
 'html{--card:#fff;--text:#0f2a33;--muted:#64748b;--line:#e2e8f0;--bg:#eef4f5}'+
 D+'{--card:#13262d;--text:#e8f4f5;--muted:#9fb8bf;--line:#27424b;--bg:#07161b;color-scheme:dark}'+
 'html[data-style=glass]{--card:rgba(255,255,255,.96)}html[data-theme=dark][data-style=glass]{--card:rgba(15,38,47,.96)}'+
 // dark, both styles
 each(D+' body',cards)+'{background:var(--card)!important;border-color:var(--line)!important;color:var(--text)!important}'+
 cards.split(',').map(function(c){return each(D+' body '+c,texts)}).join(',')+'{color:var(--text)!important}'+
 each(D,'input,textarea,select,.nf-field,.tts-in,.tts-opt,.tts-dl,.fx-field,.nf-like,.nf-rep')+'{background:#0b1d23!important;color:var(--text)!important;border-color:var(--line)!important}'+
 D+' body .nf-btn.alt,'+D+' body .nf-empty{background:#13262d!important;color:#e8f4f5!important}'+D+' ::placeholder{color:#9fb8bf!important}'+
  D+' body.glass-page::after{background:rgba(2,14,18,.78)!important}'+
 // solid: no photo, no blur
 S+' body,'+S+' body *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;text-shadow:none!important}'+
 S+','+S+' body,'+S+' body .glass-login-panel,'+S+' body .bg-dashboardBg.p-3{background:var(--bg)!important}'+
 S+' body::before,'+S+' body.glass-page::before,'+S+' body.glass-page::after{display:none!important}'+
 each(S+' body',cards)+'{background:var(--card)!important}'+
 S+' body .bg-tealDark{background:#063b46!important}'+
 S+' body.glass-page h2,'+S+' body.glass-page .nf-h2{color:var(--text)!important}';
 css+=
 // nothing may look disabled, and pop-up cards are solid
 'html body button:disabled{opacity:1!important}html body .ttd-box,html body .tts-card{opacity:1!important}html body .ttd-box{background:var(--card)!important}html body .ttd-box :is(.ttd-t,.ttd-m){color:var(--text)!important}'+
 'html body .ttd-back{background:rgba(4,40,52,.15)!important;}html body .ttd-box{border:2px solid #0e7c86}html body .ttd-back{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}html body .tr-acc>h2,html body .tr-acc>h2 button{background:var(--card)!important;color:var(--text)!important;border-radius:18px}'+
 'html[data-theme=dark] body #tabAlbums,html[data-theme=dark] body #tabAll{background:#13262d!important;color:#e8f4f5!important}'+
 'html[data-theme=dark] body button[onclick^="editDiary"]{color:#7fe3e5!important;opacity:1!important}'+
 'html[data-theme=dark] body .bg-dashboardBg.p-3{background:#13262d!important;border:1px solid #3b5b66!important}html[data-theme=dark] body .bg-dashboardBg.p-3 :is(p,span,b,h3,h4){color:#e8f4f5!important}'+
 'html[data-theme=light] body .idc #dStatus{color:#14532d!important;filter:none!important}'+
 'html[data-style=solid] body #topNav#topNav{background:#063b46!important}html[data-style=solid] body #topNav#topNav nav{background:transparent!important}'+
 '@media(max-width:359px){html body #pp .bar{gap:6px}html body #pp .bar button{font-size:12px;white-space:nowrap;padding-left:2px;padding-right:2px}}'+
 '.dp-c>summary,#rvBox>summary{display:block;padding:12px 0;margin:-12px 0;cursor:pointer}'+
 '.nf-rep,.nf-like,.rv-item button,.tp-x,.ex-del,#btnSyncNow,.idc-sync button{min-height:40px;min-width:40px}.nf-rep,.nf-like{padding-top:9px!important;padding-bottom:9px!important}.nf-who a{display:inline-block;padding:13px 6px;margin:-13px -6px}#btnSyncNow,.idc-sync button{padding:11px 12px}.rv-item button,.tp-x,.ex-del{padding:8px 10px}'+
 'html body #ttFooter{background:#063b46!important}html body #nfPost,html body .fl-link{background:#0e5f68!important;color:#fff!important}html body #tabAlbums,html body #tabAll{opacity:1!important}'+
 S+' body.glass-dark:not(:has(#vProfile)),'+S+' body.glass-dark:not(:has(#vProfile)) .glass-login-panel{background:#063b46!important}';
 css+=
 // dark mode: buttons and tiles are solid, never grey
 D+' body :is(.tts-btn:not(.pri),.fx-btn,#ttsGeo,#ttsHear,.tts-card button:not(.pri):not(#ttsSave)){background:#0e5f68!important;color:#fff!important;border-color:#38C5C8!important}'+
 D+' body :is(.fx-stat,.fx-sbox,.fx-block,.fx-step,.fl-blk,.rt-card,.fx-mrow){background:#1b343d!important;border-color:#3b5b66!important}'+
 D+' body :is(.fx-stat,.fx-sbox,.fx-block,.fx-step,.fl-blk,.rt-card,.fx-mrow) *{color:#e8f4f5!important}'+D+' body .fx-pager span{color:#e8f4f5!important}'+
 // light solid: full-colour navigation, visible links and outlines
 S+' body #sideNav,'+S+' body nav{background:#063b46!important}'+
 'html[data-theme=light][data-style=solid] body :is(.glass-link,a.text-turquoise){color:#0e5f68!important}'+
 'html[data-theme=light][data-style=solid] body :is(input:not([type=radio]):not([type=checkbox]),select,textarea,.tts-btn:not(.pri),.fx-stat){border:1px solid #9fb8bf!important}'+
 'html body #trAll,html[data-theme=dark] body #fxVerify{background:#0e5f68!important;color:#fff!important;opacity:1!important}'+
 S+' body #topNav,'+S+' body div:has(> nav),'+S+' html body #sideNav#sideNav{background:#063b46!important}'+
 S+' body input[type=search],'+S+' body [class*=bg-tealDark] input{border:0!important}'+
 // pop-up cards fully opaque
 'html body .ttd-box{background:#fff!important}html[data-theme=dark] body .ttd-box{background:#13262d!important}';
 // readability pass: any text that is hard to read on its background gets a dark or light colour
 var rgb=function(c){var m=c.match(/[\d.]+/g);return m?m.map(Number):[0,0,0,0]};
 var lum=function(c){var f=function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
 var ratio=function(a,b){var x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 function readable(){
  document.querySelectorAll('[data-ttc]').forEach(function(e){e.style.removeProperty('color');e.removeAttribute('data-ttc')});
  var base=h.dataset.style==='solid'&&!document.querySelector('.glass-dark:not(:has(#vProfile))')?(h.dataset.theme==='dark'?[7,22,27]:[238,244,245]):[8,55,75],list=[];
  document.querySelectorAll('body *').forEach(function(e){
   if(!Array.prototype.some.call(e.childNodes,function(n){return n.nodeType===3&&n.textContent.trim()})||e.closest('#ttDrop,html[data-theme=dark] body .bg-dashboardBg.p-3,#townList,#dStatus,#pp,#ttOk,#ttErr,svg,.leaflet-container,.glass-spot,#ttsOv option'))return;
   var layers=[],n=e,s,b,a,g;
   while(n&&n.nodeType===1){s=getComputedStyle(n);g=s.backgroundImage.indexOf('gradient')>-1&&s.backgroundImage.match(/rgba?\([^)]+\)/);b=rgb(g?g[0]:s.backgroundColor);a=b.length>3?b[3]:1;if(a>0){layers.unshift([b,a]);if(a===1)break}n=n.parentElement}
   var bg=base;layers.forEach(function(l){bg=bg.map(function(v,i){return l[0][i]*l[1]+v*(1-l[1])})});
   var fg=rgb(getComputedStyle(e).color);if(fg.length>3)fg=bg.map(function(v,i){return fg[i]*fg[3]+v*(1-fg[3])});
   if(ratio(fg,bg)<4.5)list.push([e,ratio([255,255,255],bg)>ratio([6,35,44],bg)?'#ffffff':'#06232c'])});
  list.forEach(function(x){x[0].style.setProperty('color',x[1],'important');x[0].setAttribute('data-ttc','')});
 }
 var timer;function later(){clearTimeout(timer);timer=setTimeout(readable,350)}
 addEventListener('load',function(){later();new MutationObserver(later).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','aria-pressed','aria-expanded']})});
 new MutationObserver(later).observe(h,{attributes:true});document.addEventListener('transitionend',later,true);
 var st=document.createElement('style');st.textContent=css;
 (document.head||h).appendChild(st);
 document.addEventListener('DOMContentLoaded',function(){document.head.appendChild(st)});
})();
