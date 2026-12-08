/* Install prompt + service worker for the public site. CSP-safe: no inline code. */
(function(){
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(function(){});
var standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
if(standalone)return;
var KEY='pwaX',DAY=864e5,ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
try{var d=+localStorage[KEY];if(d&&(d===9e15||Date.now()-d<7*DAY))return}catch(e){}
var T={ar:{t:'ثبّتي تطبيق إيمان جمال',s:'احجزي أسرع بضغطة واحدة من شاشة موبايلك',i:'تثبيت',l:'لاحقًا',h:'اضغطي على زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»'},
en:{t:'Install the Eman Gamal app',s:'Book faster, right from your home screen',i:'Install',l:'Not now',h:'Tap the Share button, then “Add to Home Screen”'}};
var ev=null,shown=false,box;
function remember(v){try{localStorage[KEY]=v}catch(e){}}
function close(){if(!box)return;box.classList.remove('in');var b=box;setTimeout(function(){b.remove()},400);box=null}
function show(){if(shown)return;shown=true;var x=T[document.documentElement.lang==='en'?'en':'ar'];
box=document.createElement('div');box.className='pwa';box.setAttribute('role','dialog');box.setAttribute('aria-label',x.t);
var im=document.createElement('img');im.src='/icon-192.png';im.width=52;im.height=52;im.alt='';
var tx=document.createElement('div');tx.className='pw-t';var b=document.createElement('b');b.textContent=x.t;var p=document.createElement('span');p.textContent=ios?x.h:x.s;tx.appendChild(b);tx.appendChild(p);
var ac=document.createElement('div');ac.className='pw-a';
if(!ios){var ib=document.createElement('button');ib.className='btn sm';ib.textContent=x.i;ib.addEventListener('click',function(){if(!ev)return;ev.prompt();ev.userChoice.then(function(c){if(c&&c.outcome==='accepted')remember(9e15);else remember(Date.now());ev=null;close()}).catch(close)});ac.appendChild(ib)}
var lb=document.createElement('button');lb.className='pw-l';lb.textContent=ios?'✕':x.l;lb.setAttribute('aria-label',x.l);lb.addEventListener('click',function(){remember(Date.now());close()});ac.appendChild(lb);
box.appendChild(im);box.appendChild(tx);box.appendChild(ac);document.body.appendChild(box);requestAnimationFrame(function(){requestAnimationFrame(function(){box&&box.classList.add('in')})})}
function later(){setTimeout(show,7000)}
addEventListener('beforeinstallprompt',function(e){e.preventDefault();ev=e;later()});
addEventListener('appinstalled',function(){remember(9e15);close()});
if(ios)later();
})();
