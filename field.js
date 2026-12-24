(() => {
  const one = s => document.querySelector(s);
  const root = document.documentElement;
  const theme = one('.theme'), menu = one('.menu'), links = one('.navlinks');
  function nameTheme() {
    theme.title = 'Switch to ' + (root.dataset.theme === 'dark' ? 'light' : 'dark') + ' theme';
    theme.setAttribute('aria-label', theme.title);
  }
  nameTheme();
  theme.onclick = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('portfolio-theme',root.dataset.theme); } catch {}
    nameTheme();
  };
  function menuOpen(open) {
    menu.setAttribute('aria-expanded',String(open));
    links.classList.toggle('visible',open);
  }
  menu.onclick = () => menuOpen(!links.classList.contains('visible'));
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && links.classList.contains('visible')) { menuOpen(false); menu.focus(); }
  });
  document.addEventListener('click',e => {
    if (!e.target.closest('.bar') || e.target.closest('.navlinks a')) menuOpen(false);
  });
  document.addEventListener('focusin',e => { if(!e.target.closest('.bar')) menuOpen(false); });
  const time = one('#time');
  if (time) {
    const format = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'});
    const now = () => time.textContent = format.format(new Date()) + ' IST';
    now(); setInterval(now,15000);
  }
  const split=one('.comparison input');
  if(split) {
    const setSplit=()=>split.parentNode.style.setProperty('--split',split.value+'%');
    split.addEventListener('input',setSplit);
    setSplit();
  }
  const img = one('#mountain');
  if (!img) return;
  const stage=one('#stage'), lens=one('#inspector'), controls=one('.controls');
  const ctx = one('#inspector canvas').getContext('2d');
  if(!ctx) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const run=one('#run'), label=one('.mode');
  const filters=['Edge detection','Pixelation','Magnifier'];
  let mode=0, playing=!reduced.matches, onScreen=true, frame, last, phase=0.28, aim=null;
  let x, y, w, h, size, left, top, ratio, px, py, edges, raw;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const buffer=(width,height)=>{
    const c=document.createElement('canvas');
    c.width=width; c.height=height;
    return c.getContext('2d',{willReadFrequently:true});
  };
  // Compute the Sobel gradient once at display resolution. The animation
  // only has to blit a small window of the saved result on each frame.
  function sobel(source) {
    const W=source.canvas.width,H=source.canvas.height;
    const input=source.getImageData(0,0,W,H).data;
    const grey=new Uint8Array(W*H);
    const result=buffer(W,H), pixels=result.createImageData(W,H);
    for(let i=0,j=0;i<input.length;i+=4,j++) grey[j]=(input[i]*54+input[i+1]*183+input[i+2]*19)>>8;
    for(let i=W+1;i<grey.length-W-1;i++){
      const a=grey[i-W-1], b=grey[i-W], c=grey[i-W+1], d=grey[i-1], f=grey[i+1];
      const g=grey[i+W-1], h=grey[i+W], k=grey[i+W+1];
      const dx=c+2*f+k-a-2*d-g, dy=g+2*h+k-a-2*b-c;
      const intensity=Math.min(226,Math.max(0,Math.sqrt(dx*dx+dy*dy)-28)*1.08);
      const j=i*4;
      pixels.data[j]=16+intensity;
      pixels.data[j+1]=32+intensity*.95;
      pixels.data[j+2]=48+intensity*.83;
      pixels.data[j+3]=186;
    }
    result.putImageData(pixels,0,0);
    return result.canvas;
  }
  function measure() {
    const box=img.getBoundingClientRect(), area=stage.getBoundingClientRect();
    w=area.width; h=area.height; left=area.left-box.left; top=area.top-box.top;
    size=lens.offsetWidth;
    px=stage.offsetLeft; py=stage.offsetTop;
    ratio=Math.min(1.5,devicePixelRatio,1850/box.width);
    const scale=Math.max(box.width/img.naturalWidth,box.height/img.naturalHeight);
    const [u,v]=getComputedStyle(img).objectPosition.split(' ').map(s=>parseFloat(s)/100);
    const target=buffer(Math.round(box.width*ratio),Math.round(box.height*ratio));
    const dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;
    target.drawImage(img,(box.width-dw)*u*ratio,(box.height-dh)*v*ratio,dw*ratio,dh*ratio);
    raw=target.canvas;
    edges=sobel(target);
    aim=null;
    x=undefined;
    draw();
  }
  function draw(){
    if(!raw) return;
    const tx=aim ? aim.x : (w-size)*(.51+.32*Math.sin(phase));
    const ty=aim ? aim.y : (h-size)*(.47+.18*Math.sin(2*phase+.2));
    if(x===undefined || (reduced.matches && !playing)){x=tx; y=ty;}
    x+=(tx-x)*.13; y+=(ty-y)*.13;
    const side=mode===1 ? 16 : Math.round(size*ratio);
    if(ctx.canvas.width!==side) ctx.canvas.width=ctx.canvas.height=side;
    const span=mode===2?size/2.2:size, margin=(size-span)/2;
    ctx.clearRect(0,0,side,side);
    ctx.drawImage(mode===0?edges:raw,(x+left+margin)*ratio,(y+top+margin)*ratio,span*ratio,span*ratio,0,0,side,side);
    lens.style.transform='translate3d('+Math.round(px+x)+'px,'+Math.round(py+y)+'px,0)';
  }
  function tick(now){
    frame=0;
    if(!onScreen || document.hidden) return;
    if(playing && !aim) phase+=Math.min(now-(last||now),50)*.00047;
    last=now;
    draw();
    if((playing && !aim) || (aim && !reduced.matches && Math.abs(aim.x-x)+Math.abs(aim.y-y)>.2)) schedule();
  }
  function schedule(){ if(!frame && onScreen && !document.hidden) frame=requestAnimationFrame(tick); }
  function pause(paused){
    playing=!paused;
    controls.classList.toggle('paused',paused);
    run.title=paused?'Play lens':'Pause lens';
    run.setAttribute('aria-label',run.title);
    if(!paused){aim=null; schedule();} else if (x!==undefined){aim={x,y};}
  }
  function position(nx,ny){
    aim={x:clamp(nx,0,w-size),y:clamp(ny,0,h-size)};
    schedule();
  }
  function point(e){
    const box=stage.getBoundingClientRect();
    position(e.clientX-box.left-size/2,e.clientY-box.top-size/2);
  }
  stage.onpointermove=e=>{if((e.pointerType==='mouse' && playing) || (e.pointerType!=='mouse' && e.buttons)) point(e)};
  stage.onpointerdown=e=>{if(e.pointerType==='mouse' && playing) {point(e);return;} pause(true);point(e);};
  stage.onpointerleave=()=>{if(playing){aim=null;schedule();}};
  stage.onkeydown=e=>{
    const dir={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[e.key];
    if(dir){e.preventDefault();pause(true); position(x+dir[0],y+dir[1]);}
    if(e.key===' '||e.key==='Enter'){e.preventDefault();pause(playing);}
  };
  function switchMode(delta){
    mode=(mode+delta+filters.length)%filters.length;
    label.textContent=filters[mode];
    ctx.canvas.style.imageRendering=mode===1?'pixelated':'auto';
    draw();
  }
  one('#prev').onclick=()=>switchMode(-1);
  one('#next').onclick=()=>switchMode(1);
  run.onclick=()=>pause(playing);
  reduced.addEventListener('change',()=>pause(reduced.matches));
  document.addEventListener('visibilitychange',schedule);
  new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting; if(onScreen)schedule();}).observe(img);
  async function start(){
    try{
      await img.decode();
      lens.hidden=stage.hidden=false;
      measure();
      controls.hidden=false;
      pause(!playing);
      let timer;
      const resize=new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(measure,120);});
      resize.observe(img);
      resize.observe(stage);
    }catch { lens.hidden=stage.hidden=controls.hidden=true; }
  }
  start();
})();
