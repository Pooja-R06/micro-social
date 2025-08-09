// utils.js — shared helpers & canvas background + toast

// small safe DOM helper
function q(sel){ return document.querySelector(sel); }
function qAll(sel){ return Array.from(document.querySelectorAll(sel)); }

function showToast(msg, time=1500){
  const root = document.getElementById('toastRoot') || document.body;
  const t = document.createElement('div');
  t.className='toast';
  t.textContent = msg;
  root.appendChild(t);
  requestAnimationFrame(()=> t.classList.add('show'));
  setTimeout(()=> { t.classList.remove('show'); setTimeout(()=> t.remove(), 260); }, time);
}

function escapeHtml(s){ return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function timeNowId(){ return Date.now(); }
function timeAgo(ms){
  const s = Math.floor((Date.now()-ms)/1000);
  if (s<60) return s + 's';
  if (s<3600) return Math.floor(s/60) + 'm';
  if (s<86400) return Math.floor(s/3600) + 'h';
  return Math.floor(s/86400) + 'd';
}

/* canvas background: balanced, soft floating blobs */
(function initCanvas(){
  const canvas = document.getElementById('bgCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = canvas.width = innerWidth;
  let h = canvas.height = innerHeight;
  window.addEventListener('resize', ()=>{ w = canvas.width = innerWidth; h = canvas.height = innerHeight; });

  const blobs = Array.from({length:12}, (_,i)=>({
    x: Math.random()*w,
    y: Math.random()*h,
    r: 80 + Math.random()*160,
    vx: (Math.random()-0.5)*0.25,
    vy: (Math.random()-0.5)*0.15,
    hue: 180 + Math.random()*200,
    alpha: 0.06 + Math.random()*0.06
  }));

  function draw(){
    ctx.clearRect(0,0,w,h);
    // soft overlay
    for(const b of blobs){
      const g = ctx.createRadialGradient(b.x,b.y,b.r*0.2,b.x,b.y,b.r);
      g.addColorStop(0, `hsla(${b.hue}, 70%, 60%, ${b.alpha})`);
      g.addColorStop(1, `hsla(${b.hue}, 60%, 30%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,Math.PI*2); ctx.fill();
      b.x += b.vx; b.y += b.vy;
      if (b.x < -b.r) b.x = w + b.r;
      if (b.x > w + b.r) b.x = -b.r;
      if (b.y < -b.r) b.y = h + b.r;
      if (b.y > h + b.r) b.y = -b.r;
    }
    requestAnimationFrame(draw);
  }
  draw();
})();
