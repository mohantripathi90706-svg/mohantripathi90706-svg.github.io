(() => {
  "use strict";
  const canvas=document.getElementById("opt-canvas");
  if (!canvas) return;
  const ctx=canvas.getContext("2d");
  if (!ctx) return;
  const play=document.getElementById("opt-play"), restart=document.getElementById("opt-restart");
  const stepLabel=document.getElementById("opt-step"), lossLabel=document.getElementById("opt-loss");
  const W=420,H=278, cx=210,cy=139, scale=51;
  const cos=Math.cos(.47),sin=Math.sin(.47),a=.55,b=4.3,lr=.405;
  const xy=(u,v)=>[u*cos-v*sin,u*sin+v*cos];
  const uv=(x,y)=>[x*cos+y*sin,-x*sin+y*cos];
  const loss=(p)=>{const [u,v]=uv(p[0],p[1]);return .5*(a*u*u+b*v*v)};
  const points=[xy(-2.85,1.30)];
  for(let i=0;i<25;i++){const [u,v]=uv(...points[i]);points.push(xy((1-lr*a)*u,(1-lr*b)*v))}
  const toScreen=p=>[cx+p[0]*scale,cy-p[1]*scale];
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let paused=reduced.matches, elapsed=0,last=0,frame=0,visible=true;
  const interval=480, hold=1600, period=interval*(points.length-1)+hold;
  function draw(time){
    const dpr=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==W*dpr||canvas.height!==H*dpr){canvas.width=W*dpr;canvas.height=H*dpr}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle="#f7f9fc";ctx.fillRect(0,0,W,H);
    // Contours are exact level sets of f(u,v)=0.5*(a*u^2+b*v^2).
    ctx.save();
    ctx.strokeStyle="#dce6ef";ctx.lineWidth=1;
    for(let i=1;i<9;i++){ctx.beginPath();ctx.moveTo(i*W/9,0);ctx.lineTo(i*W/9,H);ctx.stroke()}
    for(let i=1;i<6;i++){ctx.beginPath();ctx.moveTo(0,i*H/6);ctx.lineTo(W,i*H/6);ctx.stroke()}
    const levels=[.045,.14,.32,.65,1.15,1.85,2.8,4.1,5.8,8.2,11];
    for(let k=levels.length-1;k>=0;k--){
      const l=levels[k],ru=Math.sqrt(2*l/a),rv=Math.sqrt(2*l/b);
      ctx.beginPath();
      for(let i=0;i<=128;i++){const t=i*Math.PI*2/128;const p=toScreen(xy(ru*Math.cos(t),rv*Math.sin(t)));if(i===0)ctx.moveTo(...p);else ctx.lineTo(...p)}
      ctx.closePath();ctx.strokeStyle=k<4?"#91b2d2":"#bfd1e2";ctx.lineWidth=k<4?1.25:1;ctx.stroke()
    }
    ctx.restore();
    const i=Math.min(points.length-1,Math.floor(time/interval)),frac=i===points.length-1?0:(time/interval-i),ease=frac*frac*(3-2*frac);
    const p=i===points.length-1?points[i]:[points[i][0]+(points[i+1][0]-points[i][0])*ease,points[i][1]+(points[i+1][1]-points[i][1])*ease];
    ctx.strokeStyle="#174e83";ctx.lineWidth=2.3;ctx.lineJoin="round";ctx.beginPath();ctx.moveTo(...toScreen(points[0]));for(let j=1;j<=i;j++)ctx.lineTo(...toScreen(points[j]));ctx.lineTo(...toScreen(p));ctx.stroke();
    for(let j=0;j<=i;j++){const [x,y]=toScreen(points[j]);ctx.beginPath();ctx.arc(x,y,2.2,0,2*Math.PI);ctx.fillStyle="#346b9f";ctx.fill()}
    ctx.beginPath();ctx.arc(cx,cy,4,0,2*Math.PI);ctx.strokeStyle="#163a5e";ctx.lineWidth=1.4;ctx.stroke();
    const [x,y]=toScreen(p);ctx.beginPath();ctx.arc(x,y,6.5,0,2*Math.PI);ctx.fillStyle="#16558c";ctx.fill();ctx.strokeStyle="white";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle="#527087";ctx.font="11px Arial";ctx.fillText("minimum",cx+9,cy-10);
    stepLabel.textContent=String(i);lossLabel.textContent=loss(points[i]).toFixed(3);
  }
  function sync(){play.textContent=paused?"Play":"Pause";play.setAttribute("aria-pressed",String(paused))}
  function loop(now){if(!last)last=now;const dt=Math.min(now-last,70);last=now;if(!paused&&visible){elapsed=(elapsed+dt)%period;draw(elapsed)}frame=requestAnimationFrame(loop)}
  play.addEventListener("click",()=>{paused=!paused;sync();draw(elapsed)});
  restart.addEventListener("click",()=>{elapsed=0;last=0;draw(0)});
  document.addEventListener("visibilitychange",()=>{visible=!document.hidden;last=0});
  reduced.addEventListener?.("change",e=>{if(e.matches){paused=true;sync()}});
  sync();draw(0);frame=requestAnimationFrame(loop);
  window.addEventListener("pagehide",()=>cancelAnimationFrame(frame),{once:true});
})();