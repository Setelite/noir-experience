"use strict";
(()=>{
  const craft=document.getElementById("craft");
  if(!craft)return;
  const stage=craft.querySelector(".craft-stage");
  const panels=[...craft.querySelectorAll(".craft-panel")];
  const indicators=[...craft.querySelectorAll(".craft-indicators i")];
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const clamp=n=>Math.max(0,Math.min(1,n));
  const smooth=n=>{const t=clamp(n);return t*t*(3-2*t);};
  let scheduled=false;
  function render(){
    scheduled=false;
    if(reduced.matches){
      panels.forEach(panel=>{
        panel.style.opacity="1";
        panel.style.setProperty("--zoom","1");
        panel.style.setProperty("--text-opacity","1");
        panel.style.setProperty("--shift","0px");
        panel.removeAttribute("aria-hidden");
      });
      return;
    }
    const range=Math.max(1,craft.offsetHeight-stage.clientHeight);
    const p=clamp(-craft.getBoundingClientRect().top/range);
    const a=smooth((p-.15)/.20),b=smooth((p-.65)/.20);
    const weights=[1-a,a*(1-b),b];
    const opacity=[1,a,b];
    const local=[clamp(p/.35),clamp((p-.15)/.7),clamp((p-.65)/.35)];
    const active=weights.indexOf(Math.max(...weights));
    panels.forEach((panel,i)=>{
      panel.style.opacity=String(opacity[i]);
      panel.style.setProperty("--zoom",String(1+local[i]*.08));
      panel.style.setProperty("--text-opacity",String(smooth((weights[i]-.5)*2)));
      panel.style.setProperty("--shift",((1-weights[i])*25)+"px");
      // The background layers remain visible underneath the next one
      // for consistent luminance during the dissolve. Hide inactive copy from AT.
      panel.setAttribute("aria-hidden",String(i!==active));
    });
    indicators.forEach((el,i)=>el.classList.toggle("active",i===active));
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(render);}}
  addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",schedule);
  reduced.addEventListener("change",schedule);
  schedule();
})();
