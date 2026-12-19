'use strict';
(() => {
  const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const scenes=[['Vortex ring','涡环','vortex'],['Lorenz attractor','洛伦兹吸引子','lorenz'],['Basketball','篮球','basketball']];
  const controls=all('.tracks button'), canvas=$('#field'), poster=$('#poster');
  const texts=all('[data-zh]').map(el=>[el,el.innerHTML]);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let zh=new URL(location.href).searchParams.get('lang')==='zh';
  let index=0,paused=motion.matches,focus=false,field;
  function label(el,str){
    el.setAttribute('aria-label',str);
    el.title=str;
  }
  function scene(n){
    index=(n+scenes.length)%scenes.length;
    const data=scenes[index];
    document.body.dataset.mode=index;
    $('.stage').dataset.mode=index;
    $('#scene').textContent=data[Number(zh)];
    $('#counter').firstChild.data='0'+(index+1)+' ';
    controls.forEach((el,i)=>el.setAttribute('aria-pressed',i===index));
    if(field) field.mode(index);
    else poster.src='assets/'+data[2]+'.jpg';
    poster.alt=data[Number(zh)];
  }
  function showPlaybackState(){
    label($('#pause'),paused?(zh?'播放动画':'Play animation'):(zh?'暂停动画':'Pause animation'));
    $('#pause use').setAttribute('href',paused?'#icon-play':'#icon-pause');
  }
  function pause(value){
    paused=value;
    showPlaybackState();
    field?.pause(paused);
  }
  function language(){
    document.documentElement.lang=zh?'zh-CN':'en';
    document.title=zh?'Minghao Feng — 个人主页':'Minghao Feng — Interactive homepage';
    $('#lang').textContent=zh?'EN':'中文';
    label($('#lang'),zh?'Switch to English':'切换到中文');
    texts.forEach(([el,en])=>{el.innerHTML=zh?el.dataset.zh:en});
    controls.forEach((el,i)=>label(el,scenes[i][Number(zh)]));
    label($('#prev'),zh?'上一幕':'Previous scene');
    label($('#next'),zh?'下一幕':'Next scene');
    label($('#ball'),zh?'显示篮球':'Show the basketball');
    $('#field').setAttribute('aria-label',zh?'拖动旋转，点击散开。方向键切换场景，空格暂停。':'Drag to rotate, click to scatter. Arrow keys change scenes, space pauses.');
    $('.stage').setAttribute('aria-label',zh?'交互粒子场景':'Interactive particle studies');
    $('.tracks').setAttribute('aria-label',zh?'场景':'Scenes');
    $('nav').setAttribute('aria-label',zh?'导航':'Main');
    scene(index);
    showPlaybackState();
  }
  function toggle(on){
    focus=on;
    document.body.classList.toggle('focus',on);
    $('#explore').setAttribute('aria-expanded',on);
    $('#exit').hidden=$('.tuner').hidden=!on;
    field?.focus(on);
    if(on) $('#exit').focus({preventScroll:true});
    else $('#explore').focus({preventScroll:true});
  }
  function fallback(){
    field=null;
    if(focus) toggle(false);
    document.body.classList.add('static');
    poster.hidden=false;
    scene(index);
  }
  try{field=createField(canvas,paused)}
  catch(error){console.warn('Particle preview',error.message)}
  if(!field) fallback();
  else requestAnimationFrame(()=>{poster.hidden=true});
  canvas.addEventListener('webglcontextlost',fallback);
  $('#lang').onclick=()=>{
    zh=!zh;
    const url=new URL(location.href);
    url.searchParams.set('lang',zh?'zh':'en');
    try{history.replaceState(null,'',url)}catch{}
    language();
  };
  $('#ball').onclick=()=>scene(2);
  $('#next').onclick=()=>scene(index+1);
  $('#prev').onclick=()=>scene(index-1);
  $('#pause').onclick=()=>pause(!paused);
  controls.forEach((el,i)=>el.onclick=()=>scene(i));
  $('#explore').onclick=()=>toggle(true);
  $('#exit').onclick=()=>toggle(false);
  function tune(){
    for(const name of ['speed','scatter']){
      const input=$('#'+name);
      const value=Number(input.value);
      input.nextElementSibling.value=name==='speed'?value.toFixed(1)+'×':value+'%';
      field?.[name](value);
    }
  }
  $('.tuner').oninput=tune;
  $('#reset').onclick=()=>{
    $('#speed').value=1;
    $('#scatter').value=0;
    field?.reset();
    tune();
  };
  motion.addEventListener?.('change',e=>pause(e.matches));
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey) return;
    if(e.key==='Escape' && focus) return toggle(false);
    if(e.target.tagName==='INPUT') return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault();scene(index+(e.key==='ArrowRight'?1:-1));
    }
    if(['1','2','3'].includes(e.key)) scene(Number(e.key)-1);
    if(e.code==='Space' && field && (e.target===canvas||e.target===document.body)){
      e.preventDefault();pause(!paused);
    }
  });
  language();
})();
