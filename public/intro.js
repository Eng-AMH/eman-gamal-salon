/* intro.js — شاشة الافتتاح: ورقة كريمي عليها اللوجو، ثم تنزل من فوق بقوسها الذهبي وتستقر مكان قسم الخدمات.
   بيتحمّل في <head> (قبل أول رسمة) عشان الهيرو ميظهرش لحظة قبل الانترو.
   الإعدادات: */
(()=>{
const ONCE_PER_SESSION=false;   // true = الانترو يشتغل مرة واحدة لكل جلسة متصفح بس
const MIN_SHOW=1500;            // أقل مدة يفضل فيها اللوجو ظاهر (ms)
const MAX_WAIT=4200;            // أقصى انتظار لتحميل الصورة والخطوط قبل ما الورقة تنزل
const DROP=1500;                // مدة نزول الورقة (ms)

const H=document.documentElement,q=new URLSearchParams(location.search);
const nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{};
const sameSite=document.referrer&&(()=>{try{return new URL(document.referrer).origin===location.origin}catch(e){return false}})();
let skip=q.has('nointro')||location.hash.length>1||nav.type==='back_forward'||(nav.type==='navigate'&&sameSite)
  ||matchMedia('(prefers-reduced-motion:reduce)').matches||!/^\/(index\.html)?$/.test(location.pathname);
try{if(ONCE_PER_SESSION&&!q.has('intro')){if(sessionStorage.getItem('egIntro'))skip=true;else sessionStorage.setItem('egIntro','1')}}catch(e){}
if(q.has('intro'))skip=false;
if(skip)return;

H.classList.add('intro');
try{history.scrollRestoration='manual'}catch(e){}

// قفل السكرول أثناء الانترو من غير overflow:hidden (عشان السكرول بار مايتحركش ويهز الصفحة)
const KEYS=[' ','PageDown','PageUp','ArrowDown','ArrowUp','End','Home'];
const lock=e=>{if(e.type==='keydown'&&!KEYS.includes(e.key))return;e.preventDefault()};
const EV=['wheel','touchmove','keydown'];EV.forEach(n=>addEventListener(n,lock,{passive:false}));
const unlock=()=>EV.forEach(n=>removeEventListener(n,lock));
const done=()=>{unlock();H.classList.remove('intro','intro-land');const el=document.getElementById('intro');if(el)el.remove();try{history.scrollRestoration='auto'}catch(e){}};

addEventListener('DOMContentLoaded',()=>{
  const root=document.getElementById('intro');if(!root){done();return}
  const sheet=root.querySelector('.isheet'),t0=performance.now();
  scrollTo(0,0);
  setTimeout(done,MAX_WAIT+DROP+2500);              // شبكة أمان: مهما حصل الانترو يتشال

  const hero=new Promise(ok=>{const i=new Image();i.onload=i.onerror=ok;i.src='/img/hero-front.webp'});
  const fonts=document.fonts?document.fonts.ready:Promise.resolve();
  const ready=Promise.race([Promise.all([hero,fonts]),new Promise(ok=>setTimeout(ok,MAX_WAIT))]);
  const minimum=new Promise(ok=>setTimeout(ok,MIN_SHOW));

  Promise.all([ready,minimum]).then(()=>{
    scrollTo(0,0);
    const sv=document.getElementById('services');
    if(!sv||!sheet.animate){done();return}
    // مكان الاستقرار = أعلى قسم الخدمات بالظبط (القوس مطابق في الشكل واللون)
    const dist=sv.getBoundingClientRect().top-sheet.getBoundingClientRect().top;
    root.classList.add('out');                      // اللوجو يخفّ
    setTimeout(()=>{
      const a=sheet.animate([{transform:'translateY(0)'},{transform:`translateY(${dist}px)`}],
        {duration:DROP,easing:'cubic-bezier(.72,0,.2,1)',fill:'forwards'});
      setTimeout(()=>H.classList.add('intro-go'),DROP*.5);   // الهيرو يبدأ يطلع لما الورقة تعدّي النص
      a.onfinish=()=>{
        H.classList.add('intro-land');               // نفس لون الخدمات تحتها: الورقة تختفي والمحتوى يظهر
        H.classList.remove('intro');unlock();        // فك قفل السكرول
        setTimeout(done,520);
      };
      a.oncancel=done;
    },380);
  });
});
})();
