'use strict';
// The three surfaces share one cloud, so the same particles can fly between them.
function createField(canvas, reduced) {
  const gl = canvas.getContext('webgl', {alpha:false, antialias:false, depth:false, powerPreference:'low-power'});
  if (!gl) return null;
  const vertex = `
precision highp float;
attribute vec4 seed;
attribute vec3 orbit;
uniform float time, pitch, yaw, resolution, scatter, burst, progress, expanded;
uniform int source, target;
uniform vec2 aspect;
varying vec3 light;
const float PI=3.141592653589793;
const float TAU=6.283185307179586;
vec2 spin(vec2 p,float a) {return mat2(cos(a),sin(a),-sin(a),cos(a))*p;}
vec3 turn(vec3 p) {
    p.xz=spin(p.xz,yaw);
    p.yz=spin(p.yz,pitch);
    return p;
}
void vortex(vec4 s,float t,out vec3 p,out vec3 color,out float size) {
    float u=s.x*TAU+t*.093;
    float line=floor(s.y*88.);
    float a=line/88.*TAU+u*2.+.64*sin(3.*u-.24*t)+.46*t;
    float noise=sin(line*431.19);
    float fuzz=pow(s.z,5.);
    float w=(.30+.08*cos(3.*u-t*.27)+.04*sin(5.*u+.3*t))*(.93+.18*noise);
    w+=.013*(s.z-.5)+fuzz*(s.w-.45)*.33;
    a+=.022*s.w+.25*cos(u*4.+a*3.+t*.2)+.45*fuzz*(s.w-.5);
    float R=.99+.07*sin(3.*u-t*.27)+w*cos(a);
    float z=w*sin(a)+.12*sin(2.*u+.23*t)+.07*sin(3.*u-.51*t);
    p=vec3(R*cos(u),R*sin(u),z);
    float fire=pow(max(0.,sin(a*2.-2.*u+t*.26)),5.);
    float glint=pow(s.w,30.);
    float energy=(.22+.52*fire+.61*glint+.22*noise*noise)*(1.-.7*fuzz);
    color=mix(vec3(1.,.245,.065),vec3(1.,.8,.52),.88*fire+.29*glint)*energy;
    size=1.65+1.26*s.w+1.35*glint;
    // Tightly bundled filaments follow the same winding as the diffuse torus.
    if(mod(line,5.)<1.) {
        float h=1.5*sin(u*2.+t*.34+line*.25)+u*2.+t*.19+line;
        float radius=.97+(.3+.04*sin(3.*u-.5*t))*cos(h);
        p=vec3(radius*cos(u),radius*sin(u),.31*sin(h)+.12*sin(2.*u+.23*t));
        p+=.007*vec3(s.z,s.w,s.z);
        float wave=.5+.5*sin(4.*u+line-.85*t);
        color=mix(vec3(1.,.25,.042),vec3(1.,.86,.67),wave*wave)*(.16+.81*wave*wave);
        size=1.5+.7*glint;
    }
    if(s.y>.93){
        float k=floor((s.y-.93)*150.);
        float radius=1.42+.18*sin(k*17.)+.18*pow(s.z,9.);
        p=vec3(radius*cos(u),radius*sin(u),.16*cos(3.*u+.6*t+k)+.14*sin(k*7.));
        color=vec3(1.,.34,.11)*(.29+.18*s.z+.32*glint)*(.55+.45*sin(3.*u+k+t));
        size=1.64+glint*1.9;
    }
    p.yz=spin(p.yz,.94+.10*cos(.19*t));
    p.xy=spin(p.xy,.52+.12*sin(.25*t));
    p=turn(p);
    color*=.88+p.z*.3;
}
void butterfly(vec4 s,float t,out vec3 p,out vec3 color,out float size){
    p=orbit;
    p.xy=spin(p.xy,-.21);
    p.xz=spin(p.xz,.25*sin(t*.24));
    p=turn(p);
    float pulse=pow(.5+.5*cos(s.x*TAU*147.-t*1.6),7.);
    float hot=pow(s.w,18.);
    float glow=(.16+.60*pulse+.62*hot)*(.86+.24*orbit.y);
    color=mix(vec3(.16,.6,1.),vec3(.57,.98,1.),smoothstep(-.86,.55,p.x+.25*p.z))*glow;
    size=1.6+.94*s.z+hot*.72;
}
// An eight-panel basketball. The curved channels are level sets on the sphere.
void hoop(vec4 seed, float t, out vec3 pos, out vec3 color, out float size) {
    float y = seed.x * 2.0 - 1.0;
    float phi = seed.y * TAU;
    float r = sqrt(max(0.0, 1.0 - y*y));
    vec3 n = vec3(r*cos(phi), y, r*sin(phi));

    float side = abs(n.x) - (.34 + .56*y*y);
    float dy = -1.12*y;
    float radial = abs(n.x) + dy*y;
    float d = min(min(abs(n.x), abs(y)), abs(side)*inversesqrt(max(.01, 1.0 + dy*dy - radial*radial)));
    float leather = smoothstep(.013, .024, d);
    float piping = 1. - smoothstep(.024, .041, d);

    n.xz = spin(n.xz, .12 + t*.13);
    n.yz = spin(n.yz, -.13 + .10*sin(.38*t));
    n.xy = spin(n.xy, -.40 + .06*sin(.24*t));
    n = turn(n);
    pos = n;
    float tangent = n.z - .20;
    float visible = smoothstep(-.012, .018, tangent);
    float lamp = max(0., dot(n, vec3(-.54, .67, .51)));
    float key = lamp*lamp;
    float light = .38 + .58*lamp;
    float twinkle = pow(seed.w, 15.);
    vec3 body = mix(vec3(1.,.24,.035), vec3(1.,.65,.25), key);
    body = mix(body, vec3(1.,.74,.35), piping*.85);
    float edge = 1. - smoothstep(0.,.08,tangent);
    float energy = (.20+.97*sqrt(abs(tangent))) * (.73+.45*seed.z);
    color = min(vec3(1.), body * (light + piping*.43 + twinkle*.60) * visible * leather * energy);
    size = 2.35 + seed.z*1.2 + twinkle*.9 - .64*edge;

    // A distant, tilted scattering of embers.
    if (seed.w > .955) {
        float u = phi + t*(.10 + seed.z*.12);
        pos = vec3(cos(u), y*.11, sin(u)) * (1.13 + seed.z*seed.z*.65);
        pos.yz = spin(pos.yz, .12);
        pos.xy = spin(pos.xy, .27);
        pos = turn(pos);
        float front = smoothstep(.4,1.,pos.z);
        float outside = smoothstep(.97,1.10, length(pos.xy)*5./(5.-pos.z));
        color = vec3(1.,.49,.16) * mix(.17, .89, pow(seed.z, 5.)) * max(front, outside);
        size = .9 + .9*seed.z;
    }
}

void sampleShape(int mode,out vec3 p,out vec3 c,out float sz){
    if(mode==0) butterfly(seed,time,p,c,sz);
    else if(mode==1) vortex(seed,time,p,c,sz);
    else hoop(seed,time,p,c,sz);
}
void main(){
    vec3 p,c; float sz;
    sampleShape(target,p,c,sz);
    float morph=0.;
    if(progress<1.){
        vec3 p0,c0;float sz0;
        sampleShape(source,p0,c0,sz0);
        float f=smoothstep(0.,.77,progress-.23*seed.z);
        morph=sin(f*PI);
        p=mix(p0,p,f);
        p.xy=spin(p.xy,morph*.6);
        c=mix(c0,c,f);
        sz=mix(sz0,sz,f);
    }
    vec3 noise=vec3(cos(seed.y*TAU),sin(seed.y*TAU),2.*seed.z-1.);
    p+=noise*(seed.w-.35)*(scatter*1.4+.85*morph+burst*.9);
    if(seed.z>.969 && expanded>.5){
        float a=TAU*seed.x+.046*time;
        p=vec3(cos(a)*2.,sin(a)*1.7,seed.w-.5)*sqrt(seed.y);
        p.xy=spin(p.xy,.43);
        float point=pow(seed.w,9.);
        c=mix(vec3(1.,.45,.14),vec3(.36,.77,1.),float(target==0))*(.102+.67*point);
        sz=1.4+1.65*point;
    }
    float f=5./max(1.5,5.-p.z);
    gl_Position=vec4(f*p.xy*aspect,0.,1.);
    light=c*(1.+.55*morph+.55*scatter+.62*burst);
    gl_PointSize=max(1.,sz*resolution);
}`;
  const fragment = `
precision mediump float;
varying vec3 light;
void main(){
    float intensity=1.-smoothstep(.12,.5,length(gl_PointCoord-.5));
    gl_FragColor=vec4(light,intensity);
}`;
  const program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,code);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
  const uniform={};
  for(let name of 'pitch yaw time scatter burst resolution progress source target aspect expanded'.split(' ')){
    uniform[name]=gl.getUniformLocation(program,name);
  }
  // Integrate Lorenz's system with a fixed-step, fourth-order Runge–Kutta method.
  const count=100000;
  const points=new Float32Array(count*7);
  let state=51977;
  function rand(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
  let x=.7,y=.2,z=20;
  function advance(){
    const h=.002;
    let dx=0,dy=0,dz=0,sx=0,sy=0,sz=0;
    for(let i=0;i<4;i++){
      const a=i===3?h:h*.5, b=(i===0||i===3)?1:2;
      const X=x+dx*a, Y=y+dy*a, Z=z+dz*a;
      dx=10*(Y-X);dy=X*(28-Z)-Y;dz=X*Y-8*Z/3;
      sx+=b*dx;sy+=b*dy;sz+=b*dz;
    }
    x+=sx*h/6;y+=sy*h/6;z+=sz*h/6;
  }
  for(let i=0;i<2500;i++) advance();
  for(let i=0;i<count;i++){
    advance();
    const off=i*7;
    points[off]=i/count;
    for(let j=1;j<4;j++) points[off+j]=rand();
    const noise=.006+.19*Math.pow(rand(),8);
    points[off+4]=(x+y)*.031+(rand()-.5)*noise;
    points[off+5]=(z-25)*.048+(rand()-.5)*noise;
    points[off+6]=(x-y)*.055+(rand()-.5)*noise;
  }
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
  for(const [name,n,offset] of [['seed',4,0],['orbit',3,16]]){
    const idx=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(idx);
    gl.vertexAttribPointer(idx,n,gl.FLOAT,false,28,offset);
  }
  let paused=reduced, onscreen=true, frame, clock=0, last=0, speed=1, scatter=0, zoom=1;
  let pitch=0,yaw=0,source=0,target=0,progress=1,burst=0,pointer=null,vx=0,vy=0;
  function schedule(){
    if(!frame && !document.hidden && onscreen) frame=requestAnimationFrame(draw);
  }
  function draw(now) {
    frame=0;
    const dt=last?Math.min(.055,(now-last)/1000):0;
    last=now;
    if(!paused){
      clock+=dt*speed*(zoom>1?1:.32);
      burst=Math.max(0,burst-1.3*dt);
      progress=Math.min(1,progress+dt*.81);
      if(!pointer) {
        yaw+=vx*dt; pitch+=vy*dt;
        vx*=Math.exp(-4*dt);vy*=Math.exp(-4*dt);
      }
    }
    gl.uniform1f(uniform.pitch,pitch);
    gl.uniform1f(uniform.yaw,yaw);
    gl.uniform1f(uniform.time,clock);
    gl.uniform1f(uniform.scatter,scatter);
    gl.uniform1f(uniform.burst,Math.sin(burst*Math.PI));
    gl.uniform1i(uniform.source,source);
    gl.uniform1i(uniform.target,target);
    gl.uniform1f(uniform.progress,progress);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS,0,count);
    if(!paused) schedule();
  }
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    const dpr=Math.min(devicePixelRatio,2,Math.sqrt(3200000/(w*h)));
    const sz=Math.min(w,h)*(zoom>1?1:1.085);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform1f(uniform.expanded,zoom>1?1:0);
    gl.uniform2f(uniform.aspect,.638*sz*zoom/w,.638*sz*zoom/h);
    gl.uniform1f(uniform.resolution,dpr*Math.pow(sz/715,.78));
    schedule();
  }
  function reset(){
    yaw=pitch=vx=vy=burst=scatter=0;
    speed=1;
    schedule();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  new IntersectionObserver(entries=>{onscreen=entries[0].isIntersecting;last=0;schedule()}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{last=0;schedule()});
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    pointer={x:e.clientX,y:e.clientY,dist:0};
    vx=vy=0;
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointer || !e.isPrimary) return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    pointer.dist+=Math.abs(dx)+Math.abs(dy);
    pointer.x=e.clientX;pointer.y=e.clientY;
    yaw+=dx*.009;pitch+=dy*.009;
    vx=Math.min(3,Math.max(-3,dx*.14));vy=Math.min(3,Math.max(-3,dy*.14));
    schedule();
  });
  canvas.addEventListener('lostpointercapture',e=>{
    if(!e.isPrimary) return;
    if(pointer && pointer.dist<6 && !paused) burst=1;
    pointer=null;
  });
  canvas.addEventListener('webglcontextlost',()=>{
    paused=true;
    observer.disconnect();
    cancelAnimationFrame(frame);
  });
  resize();
  return {
    reset,
    mode(n){
      if(n===target) return;
      source=target;target=n;progress=paused?1:0;
      yaw=pitch=vx=vy=burst=0;
      schedule();
    },
    pause(value){paused=value;if(paused){progress=1;burst=0;vx=vy=0}last=0;schedule()},
    speed(value){speed=value},
    scatter(value){scatter=value/100;schedule()},
    focus(on){zoom=on?1.08:1;resize()}
  };
}
