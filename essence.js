"use strict";
(()=>{
  const section=document.querySelector(".essence");
  if(!section)return;
  const buttons=[...section.querySelectorAll(".essence-note")];
  const layers=[...section.querySelectorAll(".essence-image")];
  const character=section.querySelector("#essence-character");
  const detail=section.querySelector("#essence-detail");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer=matchMedia("(hover: hover) and (pointer: fine)");
  const notes=[
    ["Тепло. Глубина. Притяжение.","Медовые оттенки амбры окутывают композицию мягким золотым теплом."],
    ["Древесность. Сила. Тайна.","Благородный уд добавляет тёмную древесную глубину и выразительный характер."],
    ["Воздух. Тишина. След.","Тонкий дымный аккорд растворяется в воздухе, оставляя загадочное послевкусие."]
  ];
  let selected=0,visible=false,scheduled=false;
  function select(i){
    if(!Number.isInteger(i)||i<0||i>=notes.length)return;
    selected=i;
    buttons.forEach((button,j)=>{
      button.classList.toggle("is-active",j===i);
      button.setAttribute("aria-pressed",String(j===i));
    });
    layers.forEach((layer,j)=>layer.classList.toggle("is-active",j===i));
    character.textContent=notes[i][0];
    detail.textContent=notes[i][1];
  }
  buttons.forEach((button,i)=>{
    button.addEventListener("click",()=>select(i));
    button.addEventListener("pointerenter",()=>{if(finePointer.matches)select(i);});
    button.addEventListener("keydown",event=>{
      if(!["ArrowDown","ArrowUp","ArrowRight","ArrowLeft","Home","End"].includes(event.key))return;
      event.preventDefault();
      const next=event.key==="Home"?0:event.key==="End"?buttons.length-1:
        (i+(["ArrowDown","ArrowRight"].includes(event.key)?1:-1)+buttons.length)%buttons.length;
      select(next);buttons[next].focus();
    });
  });
  const reset=()=>{
    section.style.setProperty("--px","0px");section.style.setProperty("--py","0px");
    section.style.setProperty("--scroll-y","0px");
  };
  section.addEventListener("pointermove",event=>{
    if(motion.matches||!finePointer.matches)return;
    const rect=section.getBoundingClientRect();
    section.style.setProperty("--px",((event.clientX-rect.left)/rect.width-.5)*24+"px");
    section.style.setProperty("--py",((event.clientY-rect.top)/rect.height-.5)*18+"px");
  },{passive:true});
  section.addEventListener("pointerleave",()=>{
    section.style.setProperty("--px","0px");section.style.setProperty("--py","0px");
  });
  function scroll(){
    scheduled=false;
    if(!visible||motion.matches)return;
    const rect=section.getBoundingClientRect();
    const p=Math.max(-1,Math.min(1,(rect.top+rect.height*.5-innerHeight*.5)/innerHeight));
    section.style.setProperty("--scroll-y",p*-18+"px");
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(scroll);}}
  if("IntersectionObserver" in window){
    section.classList.add("is-enhanced");
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        visible=entry.isIntersecting;
        if(visible){section.classList.add("is-in-view");schedule();}
      }
    },{threshold:0.08});
    observer.observe(section);
  }else{visible=true;section.classList.add("is-in-view");}
  addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",schedule);
  motion.addEventListener("change",()=>{if(motion.matches)reset();else schedule();});
  select(selected);
})();
