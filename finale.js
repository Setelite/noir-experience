"use strict";
(()=>{
  const finale=document.getElementById("finale");
  if(!finale)return;
  const stage=finale.querySelector(".finale-stage");
  if(!stage)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const sequence=[
    [finale.querySelector(".finale-kicker"),0,.22],
    [finale.querySelector("#finale-title"),.10,.40],
    [finale.querySelector(".finale-tagline"),.34,.53],
    [finale.querySelector(".finale-description"),.48,.72],
    [finale.querySelector(".finale-cta"),.65,.84]
  ];
  const cta=sequence[4][0];
  const clamp=n=>Math.max(0,Math.min(1,n));
  const smooth=n=>{const t=clamp(n);return t*t*(3-2*t);};
  let scheduled=false;
  function render(){
    scheduled=false;
    const distance=Math.max(1,finale.offsetHeight-stage.clientHeight);
    const progress=reduced.matches?1:clamp(-finale.getBoundingClientRect().top/distance);
    const ease=smooth(progress);
    finale.style.setProperty("--final-zoom",String(reduced.matches?1:.86+.21*ease));
    finale.style.setProperty("--final-shift",((1-ease)*36)+"px");
    finale.style.setProperty("--final-hint",String(reduced.matches?0:1-smooth((progress-.5)/.35)));
    finale.style.setProperty("--final-progress",(progress*100)+"%");
    for(const [el,start,end] of sequence){
      if(!el)continue;
      const t=reduced.matches?1:smooth((progress-start)/(end-start));
      el.style.setProperty("--reveal",String(t));
      el.style.setProperty("--reveal-y",((1-t)*30)+"px");
    }
    if(cta)cta.inert=!reduced.matches&&progress<.82;
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(render);}}
  finale.classList.add("is-enhanced","is-visible");
  addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",schedule);
  reduced.addEventListener("change",schedule);
  render();
})();
