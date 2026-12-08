(function(){var s=document.getElementById('sp');if(!s)return;try{if(sessionStorage.sp){s.remove();return}sessionStorage.sp=1}catch(e){}
var t0=Date.now();function hide(){s.classList.add('out');setTimeout(function(){s.remove()},800)}
function go(){setTimeout(hide,Math.max(0,2400-(Date.now()-t0)))}
if(document.readyState==='complete')go();else addEventListener('load',go);
setTimeout(function(){if(s.parentNode)hide()},6500)})();
