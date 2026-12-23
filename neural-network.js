(() => {
  "use strict";
  const canvas=document.getElementById("nn-canvas");
  if(!canvas)return;
  const ctx=canvas.getContext("2d");
  if(!ctx)return;
  const play=document.getElementById("nn-play"),restart=document.getElementById("nn-restart");
  const sampleLabel=document.getElementById("nn-sample"),stageLabel=document.getElementById("nn-stage");
  const W=420,H=278, widths=[3,5,4,2], xs=[42,152,268,378];
  const samples=[[.8,.24,.62],[.15,.91,.42],[.46,.55,.94]];
  const weights=[
    [[.8,-.45,.6],[.25,.7,-.4],[-.55,.45,.9],[.9,.35,-.2],[-.3,.8,.52]],
    [[.75,-.3,.42,.6,-.25],[-.2,.82,.36,-.35,.7],[.5,.25,-.55,.63,.2],[-.4,.3,.78,.16,.56]],
    [[.7,-.45,.8,.2],[-.4,.65,.35,.75]]
  ];
  const bias=[[.04,.18,.08,.03,.13],[.02,.08,.12,.04],[.15,-.05]];
  const names=["Input","Hidden 1","Hidden 2","Output"];
  const y=(l,j)=>140+(j-(widths[l]-1)/2)*38;
  const sigmoid=v=>1/(1+Math.exp(-v));
  function infer(input){
    const layers=[input];
    weights.forEach((matrix,l)=>{
      const z=matrix.map((row,j)=>row.reduce((s,w,k)=>s+w*layers[l][k],bias[l][j]));
      if(l===weights.length-1){
        const max=Math.max(...z),exp=z.map(v=>Math.exp(v-max)),total=exp.reduce((s,v)=>s+v,0);
        layers.push(exp.map(v=>v/total));
      }else layers.push(z.map(sigmoid));
    });
    return layers;
  }
  const activations=samples.map(infer);
  const interval=1150,hold=1700,period=3*interval+hold;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  let elapsed=0,sample=0,paused=reduce.matches,last=0,visible=true,request=0;
  const blend=(a,b,t)=>Math.round(a+(b-a)*t);
  function draw(){
    const dpr=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==W*dpr||canvas.height!==H*dpr){canvas.width=W*dpr;canvas.height=H*dpr}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle="#f8fafc";ctx.fillRect(0,0,W,H);
    const layerValues=activations[sample],stage=Math.min(3,Math.floor(elapsed/interval)),progress=stage===3?1:(elapsed%interval)/interval;
    ctx.font="12px Arial, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
    names.forEach((name,l)=>{ctx.fillStyle=l===stage?"#194d82":"#65778a";ctx.fillText(name,xs[l],22)});
    ctx.strokeStyle="#e3eaf1";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(15,36);ctx.lineTo(405,36);ctx.stroke();
    // Each edge is an actual fixed network weight.
    for(let l=0;l<3;l++){
      for(let j=0;j<widths[l];j++){
        for(let k=0;k<widths[l+1];k++){
          const w=weights[l][k][j],v=layerValues[l][j]*w,fromX=xs[l],toX=xs[l+1],fromY=y(l,j),toY=y(l+1,k);
          ctx.beginPath();ctx.moveTo(fromX,fromY);ctx.lineTo(toX,toY);
          ctx.strokeStyle=l<stage?"rgba(48,98,144,"+(.10+.21*Math.abs(v))+")":"rgba(159,178,199,.28)";
          ctx.lineWidth=.75+Math.abs(w)*.6;ctx.stroke();
          if(l===stage&&Math.abs(v)>.16){
            // Slightly offset pulses, but each travels along its own exact connection.
            const t=Math.max(0,Math.min(1,(progress-.035*(j%3))/0.9));
            if(t>0&&t<1){
              ctx.beginPath();ctx.arc(fromX+(toX-fromX)*t,fromY+(toY-fromY)*t,2.3+Math.min(Math.abs(v),.6)*1.6,0,Math.PI*2);
              ctx.fillStyle=v>=0?"rgba(32,89,145,.90)":"rgba(147,113,83,.75)";ctx.fill();
            }
          }
        }
      }
    }
    for(let l=0;l<4;l++){
      for(let j=0;j<widths[l];j++){
        const active=l<=stage, a=layerValues[l][j], x=xs[l],yy=y(l,j);
        const strength=active?(l===stage&&stage>0?Math.min(1,.48+progress*.9):1)*a:0;
        const radius=l===stage?10.5:9.2;
        ctx.beginPath();ctx.arc(x,yy,radius,0,2*Math.PI);
        ctx.fillStyle=active?"rgb("+blend(232,66,strength)+","+blend(240,112,strength)+","+blend(248,170,strength)+")":"#ffffff";ctx.fill();
        ctx.strokeStyle=active?"#36699a":"#b8c9d9";ctx.lineWidth=active?1.5:1.15;ctx.stroke();
        if(l===0){ctx.font="10px Arial";ctx.fillStyle="#4a637a";ctx.fillText(a.toFixed(2),x,yy-17)}
        if(l===3&&stage===3){ctx.font="10px Arial";ctx.fillStyle="#194d82";ctx.fillText(a.toFixed(2),x,yy+18)}
      }
    }
    ctx.fillStyle="#65778a";ctx.font="10px Arial";ctx.fillText("3 inputs",xs[0],251);ctx.fillText("5 neurons",xs[1],251);ctx.fillText("4 neurons",xs[2],251);ctx.fillText("2 classes",xs[3],251);
    sampleLabel.textContent=String(sample+1);stageLabel.textContent=stage===3?"Prediction":names[stage]+" → "+names[stage+1];
  }
  function sync(){play.textContent=paused?"Play":"Pause";play.setAttribute("aria-pressed",String(paused))}
  function loop(now){if(!last)last=now;const dt=Math.min(now-last,70);last=now;if(!paused&&visible){elapsed+=dt;if(elapsed>=period){elapsed%=period;sample=(sample+1)%samples.length}draw()}request=requestAnimationFrame(loop)}
  play.addEventListener("click",()=>{paused=!paused;last=0;sync();draw()});
  restart.addEventListener("click",()=>{elapsed=0;sample=0;last=0;draw()});
  document.addEventListener("visibilitychange",()=>{visible=!document.hidden;last=0});
  reduce.addEventListener?.("change",e=>{if(e.matches){paused=true;sync()}});
  sync();draw();request=requestAnimationFrame(loop);
  window.addEventListener("pagehide",()=>cancelAnimationFrame(request),{once:true});
})();