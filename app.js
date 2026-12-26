"use strict";
(()=>{
  const sequence=document.getElementById("sequence");
  const canvas=document.getElementById("canvas");
  const ctx=canvas.getContext("2d");
  const intro=document.getElementById("intro");
  const outro=document.getElementById("outro");
  const hint=document.getElementById("hint");
  const progressBar=document.getElementById("progress");
  const setup=document.getElementById("setup");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const mobile=matchMedia("(max-width: 700px)").matches;
  const folder=mobile?"frames-mobile":"frames";
  const maxCache=mobile?18:24;
  const maxPending=mobile?4:6;
  const images=new Map(),pending=new Map(),failed=new Set();
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  let count=0,target=1,shown=0,scheduled=false,ready=false,previousProgress=-1;

  function trim(){
    if(images.size<=maxCache)return;
    const keys=[...images.keys()].sort((a,b)=>Math.abs(b-target)-Math.abs(a-target));
    while(images.size>maxCache&&keys.length){
      const n=keys.shift();if(n!==shown&&n!==target)images.delete(n);
    }
  }
  function frameURL(n){return folder+"/frame-"+String(n).padStart(4,"0")+".webp";}
  function start(n){
    if(n<1||n>count||images.has(n)||pending.has(n)||failed.has(n))return;
    const img=new Image();pending.set(n,img);img.decoding="async";
    img.onload=()=>{pending.delete(n);images.set(n,img);trim();schedule();};
    img.onerror=()=>{pending.delete(n);failed.add(n);schedule();};
    img.src=frameURL(n);
  }
  function pump(){
    const wanted=[target];
    if(!reduced.matches){
      for(let i=1;i<=6;i++)wanted.push(target+i,target-i);
    }
    for(const n of wanted){
      if(pending.size>=maxPending)break;
      start(n);
    }
  }
  function draw(){
    if(!ctx||!ready)return;
    const closest=images.has(target)?target:[...images.keys()].sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))[0];
    if(!closest||shown===closest)return;
    const img=images.get(closest),w=canvas.width,h=canvas.height;
    const portrait=w/h<.9;
    const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight)*.95;
    const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
    const x=(w-iw)/2+(portrait?0:(w-iw)*.20),y=portrait?(h-ih)*.3:(h-ih)/2;
    ctx.clearRect(0,0,w,h);ctx.fillStyle="#000";ctx.fillRect(0,0,w,h);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
    ctx.drawImage(img,x,y,iw,ih);
    const fx=iw*.12,fy=ih*.045;
    const edges=[
      [x,y,x+fx,y,x,y,fx,ih,false],
      [x+iw-fx,y,x+iw,y,x+iw-fx,y,fx,ih,true],
      [x,y,x,y+fy,x,y,iw,fy,false],
      [x,y+ih-fy,x,y+ih,x,y+ih-fy,iw,fy,true]
    ];
    for(const [x1,y1,x2,y2,rx,ry,rw,rh,reverse] of edges){
      const g=ctx.createLinearGradient(x1,y1,x2,y2);
      g.addColorStop(0,reverse?"transparent":"#000");
      g.addColorStop(1,reverse?"#000":"transparent");
      ctx.fillStyle=g;ctx.fillRect(rx,ry,rw,rh);
    }
    shown=closest;
  }
  function resize(){
    const rect=canvas.getBoundingClientRect();
    const pixels=Math.max(1,rect.width*rect.height);
    const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(8_000_000/pixels));
    const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;shown=0;}
    schedule();
  }
  function update(){
    scheduled=false;
    const range=Math.max(1,sequence.offsetHeight-canvas.clientHeight);
    const p=reduced.matches?1:clamp(-sequence.getBoundingClientRect().top/range);
    target=1+Math.round(p*Math.max(0,count-1));
    if(p!==previousProgress){
      intro.style.opacity=String(1-clamp((p-.08)/.35));
      const visible=clamp((p-.65)/.25);
      outro.style.opacity=String(visible);
      outro.style.pointerEvents=visible>.95?"auto":"none";
      outro.inert=visible<=.95;
      hint.style.opacity=String(1-clamp(p*3));
      progressBar.style.width=(p*100)+"%";
      previousProgress=p;
    }
    if(ready){
      pump();trim();draw();
      if(failed.has(target)){setup.hidden=false;setup.textContent="Кадр "+target+" не найден.";}
      else if(shown){setup.hidden=true;}
    }
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
  async function init(){
    try{
      const response=await fetch(folder+"/manifest.json");
      if(!response.ok)throw Error("missing manifest");
      const data=await response.json();
      if(!Number.isInteger(data.count)||data.count<2||data.count>600)throw Error("invalid manifest");
      count=data.count;ready=true;setup.hidden=true;schedule();
    }catch(e){setup.hidden=false;setup.textContent="Не удалось загрузить анимацию. Обновите страницу.";}
  }
  addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",resize);
  reduced.addEventListener("change",schedule);
  resize();init();
})();
