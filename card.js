// Favorite spots, public profile card, achievement progress
(function(){
 var me=localStorage.getItem('taratol_session')||'',$=function(i){return document.getElementById(i)};
 var esc=function(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return '&#'+c.charCodeAt(0)+';'})};
 var FK='taratol_user_featured:'+me,PK='taratol_card_pct:'+me;
 var favs=function(){try{return JSON.parse(localStorage.getItem(FK))||[]}catch(e){return[]}};
 function publish(){if(!window.TTSupa||!me)return;TTSupa.session(me).then(function(s){if(!s)return;var b={user_id:s.uid,favorites:favs().map(function(f){return f.name}).slice(0,30)},p=localStorage.getItem(PK);if(p!==null)b.achievement_pct=+p;
  return TTSupa.raw('/rest/v1/user_cards?on_conflict=user_id',{method:'POST',token:s.token,headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(b)})}).catch(function(){})}
 function paint(){var l=$('favList');if(!l)return;l.innerHTML=favs().map(function(f,i){return '<li class="pf-row"><span>'+esc(f.name)+'</span><button type="button" class="pf-danger" data-no-result data-unfav="'+i+'">Remove</button></li>'}).join('')||'<li class="pf-row">No favorite spots yet</li>';
  $('favCard').innerHTML=favs().map(function(f){return '<span class="chip">'+esc(f.name)+'</span>'}).join('')||'None yet';var p=localStorage.getItem(PK);$('achPct').textContent=p===null?'Open Achievements to update':p+'%';$('achBar').style.width=(p||0)+'%'}
 function save(a){var more=a.length>favs().length;localStorage.setItem(FK,JSON.stringify(a));paint();publish();window.TTOk&&TTOk(more?'Favorite added':'Favorite removed','Your profile card was updated on this device.');if(window.TTSync)TTSync.kick()}
 var ALL=(window.TT_PLACES||[]).concat(window.TT_FEATURED||[]);
 function add(){var v=$('favInput').value.trim().toLowerCase(),p=ALL.find(function(x){return x.name.toLowerCase()===v});
  if(!p)return TTErr([$('favInput')],'Spot not added',v?'Choose a spot from the suggestions.':'Type a spot name first.');
  var a=favs();if(a.some(function(f){return f.name===p.name}))return TTErr([$('favInput')],'Spot not added','It is already in your favorites.');
  a.push({name:p.name,town:p.town,lat:p.lat,lon:p.lon});$('favInput').value='';save(a)}
 var ICON={joined:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 11h18"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4c0 3 2 5 4 5M16 6h4c0 3-2 5-4 5M12 13v4M8 21h8M10 17h4v4h-4z"/>',
  heart:'<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"/>',
  pin:'<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.800 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>'};
 function svg(n){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[n]+'</svg>'}
 function decorate(c,joined){var all=document.querySelectorAll('.ttd-m'),m=all[all.length-1];if(!m)return;
  if(!$('pcCss')){var st=document.createElement('style');st.id='pcCss';st.textContent='.pc-row{display:flex;gap:12px;align-items:center;margin-top:12px}.pc-ic{width:40px;height:40px;flex:none;border-radius:12px;display:flex;align-items:center;justify-content:center;background:#0e7c86;color:#fff}.pc-ic svg{width:22px;height:22px}.pc-row small{display:block;font-size:12px;opacity:.8}.pc-row b{font-size:15px}.pc-bar{height:7px;margin-top:5px;border-radius:7px;background:rgba(100,116,139,.3);overflow:hidden}.pc-bar i{display:block;height:100%;background:#14b8a6}.pc-chip{display:inline-flex;align-items:center;gap:5px;margin:6px 6px 0 0;padding:5px 10px;border:1px solid #14b8a6;border-radius:99px;font-size:13px}.pc-chip svg{width:14px;height:14px}';document.head.appendChild(st)}
  var p=c.achievement_pct,row=function(i,l,v){return '<div class="pc-row"><span class="pc-ic">'+svg(i)+'</span><div style="flex:1;min-width:0"><small>'+l+'</small>'+v+'</div></div>'};
  m.style.whiteSpace='normal';
  m.innerHTML=row('joined','Joined','<b>'+esc(joined)+'</b>')+
   row('trophy','Achievements',p==null?'<b>Not shared yet</b>':'<b>'+(+p)+'%</b><div class="pc-bar"><i style="width:'+Math.min(100,Math.max(0,+p||0))+'%"></i></div>')+
   row('heart','Favorite spots',(c.favorites||[]).map(function(f){return '<span class="pc-chip">'+svg('pin')+esc(f)+'</span>'}).join('')||'<b>None yet</b>')}
 function view(uid,btn){if(btn){if(btn.classList.contains('pc-load'))return;btn.classList.add('pc-load');btn.setAttribute('aria-busy','true')}var done=function(){if(btn){btn.classList.remove('pc-load');btn.removeAttribute('aria-busy')}};TTSupa.session(me).then(function(s){if(!s)throw 0;return TTSupa.rpc('public_card',{target:uid},s.token)}).then(function(r){if(!r.ok)throw r.status;var c=r.json;if(!c)throw 'none';
  var d=new Date(c.joined);TTDialog.alert(' ',{title:c.username,ok:'Close'});decorate(c,isNaN(d)?'Unknown':d.toLocaleDateString('en-PH',{day:'numeric',month:'short',year:'numeric'}))})
  .catch(function(x){TTErr([],'Profile unavailable',x===404?'Profile cards are not set up in the database yet (error 404). Run the profile cards SQL in Supabase.':x==='none'?'This user has no profile record.':x===0?'Log in online again to view profiles.':typeof x==='number'?'The server returned error '+x+'.':'Check your connection and try again.')}).then(done)}
 var sp=document.createElement('style');sp.textContent='.pc-load{position:relative;pointer-events:none}.pc-load .tt-ring,.pc-load .tt-pct{display:none!important}.nf-av.pc-load::after,.pc-load::after{content:""!important;display:block!important;position:absolute;inset:-3px;width:auto;height:auto;margin:0;vertical-align:baseline;border-radius:50%;box-sizing:border-box;border:3px solid rgba(14,124,134,.25)!important;border-top-color:#0e7c86!important;animation:pcspin .7s linear infinite}@keyframes pcspin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.pc-load::after{animation-duration:2s}}';document.head.appendChild(sp);
 document.addEventListener('click',function(e){var c=e.target.closest('[data-card]');if(c)return view(c.dataset.card,c);var u=e.target.closest('[data-unfav]');if(u){var a=favs();a.splice(+u.dataset.unfav,1);return save(a)}if(e.target.id==='favAdd')add()});
 if($('favList')){paint();var fill=function(){$('favOpts').innerHTML=ALL.map(function(p){return '<option value="'+esc(p.name)+'">'}).join('')};fill();
  if(window.TTAllPlaces)TTAllPlaces.watch(function(l){ALL=l;fill()})}
 setTimeout(function(){var A=window.TTAchievements;(A?A().then(function(l){var g=0,n=0;l.forEach(function(a){g+=a.earnedCount;n+=a.tiers.length});if(n)localStorage.setItem(PK,Math.round(g/n*100))}):Promise.resolve()).then(publish,publish)},1500);
})();
