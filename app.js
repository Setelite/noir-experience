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
  if(mobile){startMobile();return;}
  const folder="frames";
  function startMobile(){
    // Eight independently decoded sheets replace 120 individual network requests.
    const tileW=624,tileH=580,columns=4,perSheet=8,sheetCount=8,total=64;
    const sheets=new Map(), loading=new Set(), failedSheets=new Set();
    const stage=canvas.closest(".stage");
    const clampMobile=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
    let frame=0,shown=-1,scheduled=false,lastProgress=-1,previousWidth=0,previousHeight=0;
    function scheduleMobile(){
      if(!scheduled){scheduled=true;requestAnimationFrame(updateMobile);}
    }
    function requestSheet(n){
      if(n<0||n>=sheetCount||sheets.has(n)||loading.has(n)||failedSheets.has(n))return;
      const img=new Image();
      loading.add(n);
      img.decoding="async";
      img.fetchPriority=n===Math.floor(frame/perSheet)?"high":"low";
      img.src="mobile-atlas/sheet-"+n+".webp?v=2";
      const decoded=typeof img.decode==="function"?img.decode():new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;});
      decoded.then(()=>{
        loading.delete(n);sheets.set(n,img);scheduleMobile();
      },()=>{
        loading.delete(n);failedSheets.add(n);scheduleMobile();
      });
    }
    function pumpMobile(){
      const group=Math.floor(frame/perSheet);
      const order=[group];
      for(let d=1;d<sheetCount;d++)order.push(group+d,group-d);
      for(const n of order){
        if(loading.size>=3)break;
        requestSheet(n);
      }
    }
    function drawMobile(){
      if(!sheets.size)return;
      let drawFrame=frame;
      if(!sheets.has(Math.floor(drawFrame/perSheet))){
        let distance=Infinity;
        for(const n of sheets.keys()){
          const candidate=clampMobile(frame,n*perSheet,n*perSheet+perSheet-1);
          if(Math.abs(candidate-frame)<distance){drawFrame=candidate;distance=Math.abs(candidate-frame);}
        }
      }
      if(shown===drawFrame)return;
      const img=sheets.get(Math.floor(drawFrame/perSheet));
      const slot=drawFrame%perSheet,sx=(slot%columns)*tileW,sy=Math.floor(slot/columns)*tileH;
      const w=canvas.width,h=canvas.height;
      const scale=Math.min(w*1.14/tileW,h/tileH);
      const iw=tileW*scale,ih=tileH*scale;
      ctx.fillStyle="#000";ctx.fillRect(0,0,w,h);
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="medium";
      ctx.drawImage(img,sx,sy,tileW,tileH,(w-iw)/2,(h-ih)/2,iw,ih);
      shown=drawFrame;setup.hidden=true;
    }
    function resizeMobile(){
      const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);
      const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
      if(w!==previousWidth||h!==previousHeight){
        canvas.width=w;canvas.height=h;previousWidth=w;previousHeight=h;shown=-1;
      }
      scheduleMobile();
    }
    function updateMobile(){
      scheduled=false;
      const range=Math.max(1,sequence.offsetHeight-stage.clientHeight);
      const p=reduced.matches?1:clampMobile(-sequence.getBoundingClientRect().top/range);
      frame=Math.round(p*(total-1));
      if(p!==lastProgress){
        intro.style.opacity=String(1-clampMobile((p-.04)/.32));
        const visible=clampMobile((p-.65)/.25);
        outro.style.opacity=String(visible);
        outro.style.pointerEvents=visible>.95?"auto":"none";
        outro.inert=visible<=.95;
        hint.style.opacity=String(1-clampMobile(p*3));
        progressBar.style.width=(p*100)+"%";
        lastProgress=p;
      }
      pumpMobile();drawMobile();
      if(!sheets.size&&failedSheets.size===sheetCount){
        setup.hidden=false;setup.textContent="Не удалось загрузить анимацию. Обновите страницу.";
      }
    }
    addEventListener("scroll",scheduleMobile,{passive:true});
    addEventListener("resize",resizeMobile,{passive:true});
    reduced.addEventListener("change",scheduleMobile);
    resizeMobile();
  }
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
