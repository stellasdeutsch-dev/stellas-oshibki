(function(){
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var G = !reduce && window.gsap && window.ScrollTrigger ? window.gsap : null;
  var phone = innerWidth <= 700;
  function $(s,r){ return (r||document).querySelector(s); }
  function $$(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }

  /* озвучка только по нажатию */
  var tts = 'speechSynthesis' in window, voice = null;
  if(!tts) document.documentElement.classList.add('no-tts');
  function pick(){ voice = speechSynthesis.getVoices().find(function(v){ return /^de/i.test(v.lang); }) || null; }
  if(tts){ pick(); speechSynthesis.onvoiceschanged = pick; }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-say]'); if(!b || !tts) return;
    speechSynthesis.cancel(); $$('.say.on').forEach(function(x){ x.classList.remove('on'); });
    var u = new SpeechSynthesisUtterance(b.dataset.say); u.lang = 'de-DE'; u.rate = .88; if(voice) u.voice = voice;
    b.classList.add('on'); u.onend = u.onerror = function(){ b.classList.remove('on'); }; speechSynthesis.speak(u);
  });

  /* меню, полоса прогресса, шапка прячется при прокрутке вниз */
  var mn = $('.mn'), nav = $('#nav'), bar = $('#pbar'), last = 0;
  $$('a',mn).forEach(function(a){ a.addEventListener('click',function(){ mn.open = false; }); });
  function onScroll(){ var y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    if(Math.abs(y - last) > 6){ nav.classList.toggle('away', y > last && y > 260 && !mn.open); last = y; } }
  addEventListener('scroll', onScroll, {passive:true}); onScroll();

  /* видео гайдов: играют только на экране */
  if(!reduce && 'IntersectionObserver' in window) $$('video[data-src]').forEach(function(v){ v.muted = true;
    new IntersectionObserver(function(es){ es.forEach(function(en){
      if(en.isIntersecting){ if(!v.src) v.src = v.dataset.src; var p = v.play(); p && p.catch(function(){}); } else v.pause();
    }); },{threshold:.3}).observe(v); });

  /* первая сцена: найти слово, которое стоит не там */
  var hws = $('#hws'), ask = $('#ask'), fp = $('#fp'), found = false, idle = null;
  function pointAt(el, d){ if(!G) return;
    var a = el.getBoundingClientRect(), b = $('#find').getBoundingClientRect(), f = fp.offsetWidth;
    G.to(fp,{x:a.left + a.width/2 - b.left - b.width/2, y:Math.min(0, a.bottom - b.bottom + f*.76 + 8), duration:d||.6, ease:'power3.inOut', overwrite:'auto'}); }
  hws.addEventListener('click', function(e){
    var b = e.target.closest('.hw'); if(!b || found) return;
    if(idle){ idle.kill(); idle = null; }
    if(b.textContent !== 'bin'){
      $$('.hw.no').forEach(function(x){ x.classList.remove('no'); }); b.classList.add('no');
      ask.innerHTML = b.dataset.w === '7' ? 'Почти. <b>Посмотри на слово левее.</b>' : 'Тут все чисто. <b>Ищи дальше.</b>';
      pointAt(b,.35); if(G) G.fromTo(b,{x:-7},{x:0,duration:.6,ease:'elastic.out(1.6,.25)'}); return;
    }
    found = true; $$('.hw.no').forEach(function(x){ x.classList.remove('no'); });
    var k = $('[data-w="7"]',hws), was = [b,k].map(function(x){ return x.getBoundingClientRect(); });
    hws.insertBefore(k,b); k.textContent = 'krank'; b.textContent = 'bin.'; b.classList.add('hit');
    ask.innerHTML = '<b>Точно!</b> После <b lang="de">weil</b> глагол уходит в конец.';
    if(G) [b,k].forEach(function(x,i){ var n = x.getBoundingClientRect(); G.fromTo(x,{x:was[i].left-n.left,y:was[i].top-n.top},{x:0,y:0,duration:.8,ease:'back.out(1.5)'}); });
    if(G) setTimeout(function(){ pointAt(b,.6); },120);
  });

  /* отмеченные ошибки попадают в рекламную часть */
  var mine = {}, cnt = $('#cnt');
  function marks(){ var n = Object.keys(mine).length;
    cnt.textContent = n ? 'Ты отметила ' + n + ' из 5.' : 'Все 5 ошибок тут.';
    $('#gh').textContent = n ? (n === 1 ? 'Твоя ошибка уже разобрана' : 'Твои ошибки уже разобраны') : 'Под каждую ошибку есть тема';
    $('#gs').textContent = n ? 'Зеленым то, что ты отметила. Темы лежат на платформе.' : 'Все пять уже лежат на платформе.';
    $$('#tags li').forEach(function(l){ l.classList.toggle('on', !!mine[l.dataset.t]); }); }
  $$('.mine').forEach(function(b){ b.addEventListener('click',function(){
    var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on);
    $('span',b).textContent = on ? 'Отмечено' : 'Моя ошибка';
    if(on) mine[b.dataset.m] = 1; else delete mine[b.dataset.m]; marks();
    if(G) G.fromTo($('.ic',b),{rotation:-40,scale:.6},{rotation:0,scale:1,duration:.6,ease:'back.out(3)'});
  }); });

  /* пример разбора */
  $$('.op').forEach(function(o){ o.addEventListener('click',function(){
    $$('.op').forEach(function(x){ x.classList.remove('hit','no'); }); var ok = o.dataset.ok === '1';
    o.classList.add(ok ? 'hit' : 'no'); $('#gap').textContent = ok ? o.textContent : '…';
    $('#fb span').innerHTML = ok ? '<b>Верно.</b> Впереди <b lang="de">weil</b>, значит глагол <b lang="de">brauche</b> закрывает фразу.' : '<b>Вот место.</b> После <b lang="de">weil</b> глагол не стоит сразу за <b lang="de">ich</b>. Он ждет до конца.';
    if(G) G.fromTo('#fb .ic',{x:-24,scale:1.6},{x:0,scale:1,duration:.6,ease:'back.out(2.4)'});
  }); });

  if(!G) return;
  G.registerPlugin(ScrollTrigger); if(window.SplitText) G.registerPlugin(SplitText);
  ScrollTrigger.config({ignoreMobileResize:true});
  function enter(el, fn, start){ if(typeof el === 'string') el = $(el); if(el) ScrollTrigger.create({trigger:el, start:start||'top 84%', once:true, onEnter:function(){ fn(el); }}); }
  function scrub(tr, a, b, n){ return {trigger:tr, start:a, end:b, scrub:n||.6}; }

  /* первый экран: слова заголовка, палец ходит по фразе и ищет */
  if(window.SplitText){ var sp = new SplitText('.h1',{type:'words'}); G.from(sp.words,{yPercent:70,rotation:5,duration:.8,ease:'back.out(1.9)',stagger:.07}); }
  G.from('.hw',{y:-26,rotation:function(i){ return i%2 ? 10 : -10; },duration:.7,ease:'bounce.out',stagger:.06,delay:.35,clearProps:'transform'});
  G.set(fp,{rotation:-90});
  function seek(){ if(found) return; var low = $('[data-w="7"]').getBoundingClientRect().top, w = $$('.hw').filter(function(x){ return x.getBoundingClientRect().top > low - 9; }), n1 = w.length;
    idle = G.timeline({repeat:-1,scrollTrigger:{trigger:'#find',start:'top bottom',end:'bottom top',toggleActions:'play pause resume pause'}});
    [0,2,1,3,n1-1,n1-3].forEach(function(n){ idle.call(function(){ if(!found) pointAt(w[n],.7); }).to({}, {duration:1.5}); }); }
  G.delayedCall(1.3, seek);

  /* заголовки по словам */
  if(window.SplitText) $$('.h2:not(.nosplit):not(#gh)').forEach(function(h){ var s = new SplitText(h,{type:'words'}); G.from(s.words,{yPercent:45,rotation:4,duration:.7,ease:'back.out(1.9)',stagger:.05,scrollTrigger:{trigger:h,start:'top 92%',once:true}}); });
  if(window.SplitText) $$('[data-words]').forEach(function(h){ var s = new SplitText(h,{type:'words'}); G.fromTo(s.words,{opacity:.25},{opacity:1,stagger:.1,ease:'none',scrollTrigger:scrub(h,'top 92%','top 62%')}); });

  /* ошибки 1 и 2: слова стоят неверно и на глазах встают на место */
  function swap(card, a, b){ var W = $$('.w',card), A = W[a], B = W[b], p = A.parentNode;
    function off(){ G.set([A,B],{clearProps:'transform'}); var na = A.getBoundingClientRect(), nb = B.getBoundingClientRect();
      p.insertBefore(B,A); var oa = A.getBoundingClientRect(), ob = B.getBoundingClientRect(); p.insertBefore(A,B);
      return [[oa.left-na.left,oa.top-na.top],[ob.left-nb.left,ob.top-nb.top]]; }
    var d = off();
    var t = G.timeline({paused:true});
    t.fromTo(A,{x:d[0][0],y:d[0][1]},{x:0,y:0,duration:.8,ease:'back.out(1.4)'},0).fromTo(B,{x:d[1][0],y:d[1][1]},{keyframes:{y:[d[1][1],-22,0],x:[d[1][0],d[1][0]/2,0]},duration:.8,ease:'power2.inOut'},0);
    enter(card,function(){ G.delayedCall(.45,function(){ t.play(); }); },'top 66%'); }
  document.fonts.ready.then(function(){ swap($('#e1'),6,7); swap($('#e2'),1,2); });
  /* ошибка 3: человечек доходит до дома, 5: линия времени дотягивается до сегодня */
  G.fromTo('#e3 .go',{strokeDasharray:216,strokeDashoffset:216},{strokeDashoffset:0,ease:'none',scrollTrigger:scrub('#e3','top 74%','top 34%')});
  G.fromTo('#e3 .man',{x:-196},{x:0,ease:'none',scrollTrigger:scrub('#e3','top 74%','top 34%')});
  G.fromTo('#e5 .go',{strokeDasharray:214,strokeDashoffset:214},{strokeDashoffset:0,ease:'none',scrollTrigger:scrub('#e5','top 80%','top 40%')});
  G.fromTo('#e5 circle',{x:-214},{x:0,ease:'none',scrollTrigger:scrub('#e5','top 80%','top 40%')});
  /* ошибки 3 и 4: неверное слово отваливается, под ним верное */
  $$('.w s').forEach(function(s){ var c = s.closest('.er'); G.set(s,{opacity:1});
    enter(c,function(){ G.timeline({delay:.6}).to(s,{rotation:14,transformOrigin:'0% 100%',duration:.25}).to(s,{y:46,rotation:40,opacity:0,duration:.5,ease:'power2.in'}).fromTo(s.parentNode,{scale:.86},{scale:1,duration:.6,ease:'elastic.out(1,.45)'},'-=.2'); },'top 66%'); });
  $$('.er header i').forEach(function(i){ G.fromTo(i,{rotation:-90,scale:.5},{rotation:0,scale:1,duration:.7,ease:'back.out(2.2)',scrollTrigger:{trigger:i,start:'top 92%',once:true}}); });

  /* мостик: буквы gut и шары собираются за прокруткой */
  var L = $$('#balls span'), O = $$('#balls img'), wide = innerWidth > 1020;
  G.set(L,{translate:'none',xPercent:-50,yPercent:-50});
  var k = phone ? .45 : 1;
  G.timeline({scrollTrigger: wide ? {trigger:'#platform',start:'top top',end:'+=60%',pin:'.dstick',scrub:.6,anticipatePin:1} : scrub('#platform','top 92%','top 22%')})
    .fromTo(O,{scale:.3,y:function(i){ return [60,-120,0][i]*k; }},{scale:1,y:0,duration:1,stagger:.06},0)
    .fromTo(L,{x:function(i){ return [-300,300,-300,300][i]*k; },y:function(i){ return [-160,-160,60,60][i]*k; },rotation:function(i){ return [-70,60,50,-60][i]; },scale:.5},{x:0,y:0,rotation:0,scale:1,duration:1.1,ease:'power3.out',stagger:.08},.1)
    .fromTo('.glh2.l',{xPercent:-80},{xPercent:0,duration:.8},.6).fromTo('.glh2.r',{xPercent:80},{xPercent:0,duration:.8},.6);

  /* чек выезжает из кассы за прокруткой */
  G.fromTo('#rc',{yPercent:-88},{yPercent:0,ease:'none',scrollTrigger:scrub('#kassa','top 80%',phone?'top 12%':'top 20%',.4)});
  G.to('.slot',{x:1.5,duration:.06,yoyo:true,repeat:-1,ease:'none',scrollTrigger:{trigger:'#kassa',start:'top 80%',end:'top 14%',toggleActions:'play pause resume pause'}});

  enter('.path4',function(el){ G.fromTo($$('i',el),{scale:.3,rotation:-40},{scale:1,rotation:0,duration:.6,ease:'back.out(2.4)',stagger:.16,clearProps:'transform'}); });
  $$('.mock').forEach(function(m){ var x = +(m.dataset.mx||0)*(phone?.5:1), y = +(m.dataset.my||0);
    G.fromTo(m,{x:x,y:y||30,rotation:x?x/16:0},{x:0,y:0,rotation:0,ease:'none',scrollTrigger:scrub(m,'top 98%','top 48%')}); });

  /* ошибка едет к своей теме */
  enter('#tags',function(el){ G.fromTo($$('.ic',el),{x:-18,scale:.4},{x:0,scale:1,duration:.6,ease:'back.out(2)',stagger:.1}); G.fromTo($$('b',el),{x:-26},{x:0,duration:.6,ease:'back.out(1.6)',stagger:.1}); });
  if(!phone){ G.fromTo('.gd:nth-child(2)',{xPercent:70,rotation:10},{xPercent:0,rotation:0,ease:'none',scrollTrigger:scrub('.gds','top 92%','top 34%')}); G.fromTo('.gd:nth-child(3)',{xPercent:-70,rotation:-10},{xPercent:0,rotation:0,ease:'none',scrollTrigger:scrub('.gds','top 92%','top 34%')}); }
  else $$('.gd').forEach(function(g,i){ G.fromTo(g,{rotation:[0,-8,8][i],scale:.88},{rotation:0,scale:1,ease:'none',scrollTrigger:scrub(g,'top 98%','top 62%')}); });

  /* двенадцать месяцев заполняются за прокруткой */
  $$('.lane').forEach(function(l){ G.fromTo($$('li',l),{scale:.25,rotation:-60},{scale:1,rotation:0,stagger:.08,duration:.3,ease:'back.out(2)',scrollTrigger:scrub(l,'top 90%','top 44%')}); });
  G.fromTo(phone?'.km':'.kw',{rotationX:20,transformPerspective:1200,transformOrigin:'50% 100%'},{rotationX:0,ease:'none',scrollTrigger:scrub('.karta','top 96%','top 46%')});

  ScrollTrigger.batch('[data-rv]',{start:'top 93%',once:true,onEnter:function(b){ G.fromTo(b,{y:40,scale:.96},{y:0,scale:1,duration:.7,ease:'back.out(1.5)',stagger:.09,clearProps:'transform'}); }});
  $$('[data-tilt]').forEach(function(r){ var d = +r.dataset.tilt; G.fromTo(r,{rotation:d*1.6,x:phone?d*5:d*-16},{rotation:0,x:0,ease:'none',scrollTrigger:scrub(r,'top 98%','top 58%')}); });
  $$('.count').forEach(function(c){ var v = {n:0}, to = +c.dataset.to; G.to(v,{n:to,duration:1.4,ease:'power2.out',scrollTrigger:{trigger:c,start:'top 94%',once:true},onUpdate:function(){ c.textContent = Math.round(v.n) + c.dataset.s; }}); });

  /* финал: глагол прилетает в конец */
  G.timeline({scrollTrigger:scrub('#fw','top 92%','top 56%')}).fromTo('#fw .g1',{x:phone?-150:-420,y:-70,rotation:-20},{x:0,y:0,rotation:0,duration:1,ease:'back.out(1.3)'});

  /* фон образца */
  $$('.gl[data-y]').forEach(function(g){ G.to(g,{y:+g.dataset.y,rotation:+g.dataset.r,ease:'none',scrollTrigger:scrub(g.closest('section'),'top bottom','bottom top',1)}); });
  $$('.ghost').forEach(function(g,i){ G.fromTo(g,{x:i%2?60:-60},{x:i%2?-60:60,ease:'none',scrollTrigger:scrub(g.closest('section'),'top bottom','bottom top',1)}); });
  G.fromTo('.drape',{yPercent:48},{yPercent:0,ease:'none',scrollTrigger:{trigger:'#final',start:'top 80%',end:'bottom bottom',scrub:1}});
  if(matchMedia('(hover:hover) and (pointer:fine)').matches){
    addEventListener('pointermove',function(e){ G.to('.glh',{x:(e.clientX/innerWidth-.5)*26,y:(e.clientY/innerHeight-.5)*18,duration:.7,overwrite:'auto'}); },{passive:true});
  }
  addEventListener('load',function(){ ScrollTrigger.refresh(); });
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ ScrollTrigger.refresh(); });
})();

/* окно при уходе: один раз за визит, не поверх оплаты и не после скачивания */
(function(){
  var d=document.getElementById('xq'),K='xq'+location.pathname,off=false,anchor=0;if(!d||!d.showModal)return;
  try{off=!!sessionStorage.getItem(K)}catch(e){}
  function done(){off=true;try{sessionStorage.setItem(K,'1')}catch(e){}}
  function payNear(){return Array.prototype.some.call(document.querySelectorAll('a[href*="lava.top"]'),function(a){var r=a.getBoundingClientRect();return r.width&&r.bottom>0&&r.top<innerHeight})}
  function open(){if(off||d.open||document.querySelector('.sheet.open,.toc[open],.mn[open]')||payNear())return;done();d.showModal()}
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(!a)return;var h=a.getAttribute('href')||'';if(h.charAt(0)==='#')anchor=Date.now();if(/lava\.top|\.pdf$/.test(h)){done();if(d.open)setTimeout(function(){d.close()},50)}});
  d.addEventListener('click',function(e){if(e.target===d||e.target.closest('.xc'))d.close()});
  if(matchMedia('(hover:hover) and (pointer:fine)').matches)document.documentElement.addEventListener('mouseleave',function(e){if(e.clientY<=0)open()});
  else{var ly=scrollY,lt=Date.now(),deep=false,up=0;addEventListener('scroll',function(){var y=scrollY,t=Date.now(),m=document.documentElement.scrollHeight-innerHeight;if(m>0&&y/m>.6)deep=true;
    if(t-lt>200||y>ly)up=0;if(y<ly)up+=ly-y;ly=y;lt=t;if(deep&&up>innerHeight*.9&&t-anchor>2500)open()},{passive:true})}
})();
