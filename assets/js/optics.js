(() => {
  const root = document.querySelector('.lens-stage');
  if (!root) return;
  const canvas = root.querySelector('canvas'), control = root.querySelector('input');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const tau = 2*Math.PI, {sin,cos,PI} = Math;
  const stops = [1.4,1.7,2.8,4,6,8,11];
  const labels = root.querySelector('output');

  function gradient(g,colors) {
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  function disc(r,fill,stroke) {
    ctx.beginPath(); ctx.arc(0,0,r,0,tau);
    ctx.fillStyle=fill; ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}
  }
  // Orthographic projection. Each z plane is a perpendicular section of the barrel.
  const tilt=.56, squash=cos(tilt);
  function plane(z,fn) {
    ctx.save(); ctx.translate(-z*sin(tilt),0); ctx.scale(squash,1); fn(); ctx.restore();
  }
  function shell(z,depth,r,colors,grooves=0,phase=0) {
    const x=-z*sin(tilt), w=depth*sin(tilt);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x,0,r*squash,r,0,PI/2,1.5*PI);
    ctx.ellipse(x+w,0,r*squash,r,0,-PI/2,PI/2);
    ctx.closePath();
    ctx.fillStyle=gradient(ctx.createLinearGradient(0,-r,0,r),colors);
    ctx.fill(); ctx.clip();
    for(let i=0;i<grooves;i++){
      const a=tau*i/grooves+phase;
      if(cos(a)<0) continue;
      const u=x+r*squash*cos(a), v=r*sin(a);
      ctx.fillStyle='#000a'; ctx.fillRect(u-1,v,w+2,2.4*cos(a));
      ctx.fillStyle='#d4ecff45'; ctx.fillRect(u-1,v-.85*cos(a),w+2,.85*cos(a));
    }
    ctx.restore();
    plane(z,()=>disc(r,'#0c1017','#67717d'));
  }
  function iris(radius) {
    // Six identical knife edges rotate about pins on a fixed pitch circle.
    // Intersect adjacent edges, then paint only each blade's exposed region.
    const step=PI/3, pin=109, angle=Math.asin(radius/pin);
    const edge=Math.sqrt(pin*pin-radius*radius);
    const half=radius*Math.tan(step/2);
    ctx.save(); ctx.beginPath(); ctx.arc(0,0,91,0,tau);ctx.clip();
    disc(92,gradient(ctx.createRadialGradient(0,0,0,0,0,91),['#010307','#060910','#101927']));
    ctx.rotate(-angle);
    for(let i=0;i<6;i++){
      ctx.save();ctx.rotate(step*i);
      // Leading edge terminates at a bevel before the outer guide.
      const outline = new Path2D();
      outline.moveTo(-half,-radius);
      outline.lineTo(-edge+22,-radius);
      outline.lineTo(-edge,-radius-22);
      outline.lineTo(-edge,-170);
      outline.lineTo(160,-170);
      const rot=(x,y)=>[x*cos(step)-y*sin(step),x*sin(step)+y*cos(step)];
      outline.lineTo(...rot(-edge,-radius-22));
      outline.lineTo(...rot(-edge+22,-radius));
      outline.lineTo(half,-radius);
      outline.closePath();
      ctx.fillStyle=gradient(ctx.createLinearGradient(-55,-radius,10,-radius-60),
        ['#252c36','#626b76','#474f5c','#202630']);
      ctx.fill(outline);ctx.clip(outline);
      ctx.strokeStyle='#0c1019';ctx.lineWidth=2;ctx.stroke(outline);
      ctx.fillStyle=gradient(ctx.createLinearGradient(0,-radius,0,-radius-6),['#c7d7ec66','#0000']);
      ctx.fillRect(-edge,-radius-6,edge+half,6);
      ctx.restore();
    }
    disc(92,gradient(ctx.createRadialGradient(-10,-8,30,0,0,94),['#0000','#02091612','#020610c9']));
    ctx.restore();
  }
  // Bake the convex front element once. Light stays fixed as the ring turns.
  function frontGlass(){
    const layer=document.createElement('canvas');
    layer.width=layer.height=576;
    const g=layer.getContext('2d');
    g.setTransform(3,0,0,3,288,288);
    g.beginPath();g.arc(0,0,92,0,tau);g.clip();
    const edge=g.createRadialGradient(-8,-12,13,0,0,92);
    for(const [at,color] of [[0,'#10204a08'],[.56,'#08183220'],[.81,'#020a18a0'],
      [.925,'#1a37587a'],[.97,'#648ca577'],[1,'#030714eb']]) edge.addColorStop(at,color);
    g.fillStyle=edge;g.fillRect(-92,-92,184,184);
    g.globalCompositeOperation='screen';
    function glow(x,y,w,h,angle,color){
      g.save();g.translate(x,y);g.rotate(angle);g.scale(w,h);
      g.fillStyle=gradient(g.createRadialGradient(0,0,0,0,0,1),[color,color.slice(0,7)+'20','#0000']);
      g.fillRect(-1,-1,2,2);g.restore();
    }
    // Curved softbox reflection and a fine rim on the opposite edge.
    const light=g.createLinearGradient(-65,-76,5,-44);
    light.addColorStop(0,'#87cfff00');light.addColorStop(.42,'#bcf6ffe0');
    light.addColorStop(.65,'#a9dcff70');light.addColorStop(1,'#5c9bff00');
    g.fillStyle=light;
    g.fill(new Path2D('M-73 -40 Q-52 -79 3 -85 Q-15 -72 -18 -55 Q-47 -56 -73 -40Z'));
    glow(-39,-62,48,14,-.41,'#b6f5ffa0');
    glow(-29,-42,14,5,.75,'#9080ffb0');
    glow(-16,-25,5,4,0,'#ffffffe0');
    glow(-8,-21,3,3,0,'#ffe4a4bf');
    glow(3,1,55,16,.18,'#8849e859');
    glow(5,16,36,7,.18,'#ff872a78');
    glow(22,57,26,6,-.15,'#63a7ff66');
    for(const [r,a,b,w,c] of [[87,3.27,4.98,1.6,'#deffff97'],[81,3.65,4.42,.85,'#dcffff7a'],
      [86,.55,1.85,1.2,'#c9f9ff63'],[74,.8,1.5,2.3,'#928eff40']]){
      g.beginPath();g.arc(0,0,r,a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke();
    }
    return layer;
  }
  const glass=frontGlass();
  function draw(value) {
    const n=Math.min(5,Math.floor(value)), f=stops[n]*(stops[n+1]/stops[n])**(value-n);
    const t=value/6, turn=t*1.55, z=120+128*(1-t);
    const dark=['#242933','#616977','#303542','#161a22','#090c11','#202632','#07090e'];
    const metal=['#4a5363','#bbc7d2','#454c55','#111723','#333a44','#0e1218'];
    ctx.setTransform(canvas.width/600,0,0,canvas.height/440,0,0);ctx.clearRect(0,0,600,440);
    ctx.save();ctx.translate(326,217);ctx.rotate(-.24);
    shell(-96,38,130,metal);
    shell(-76,32,147,dark,140);
    shell(-66,10,149,metal);
    shell(-24,42,154,dark);
    shell(42,66,158,dark,184,turn);
    shell(52,10,157,metal);
    shell(z-60,z-112,139,dark);
    shell(56+(z-116)*.52,4,140,metal);
    shell(z-54,6,155,metal);
    shell(z-9,45,161,dark,196,turn);
    shell(z,9,162,metal);
    plane(z,()=>{
      const bevel=gradient(ctx.createConicGradient(.4,0,0),['#121820','#697483','#12151a','#1b212b','#909caa','#202634','#121820']);
      disc(161,bevel);disc(157,'#141820','#020507');disc(153,'#191d24','#424854');
      ctx.save();ctx.rotate(turn-.48);
      for(let i=0;i<120;i++){
        ctx.fillStyle=i%10?'#7c8591':'#e4edf8';
        ctx.fillRect(-.55,-151,1.1,i%10?3:7);
        if(i%10===0){ctx.font='bold 10px monospace';ctx.textAlign='center';ctx.fillText(String(i/10).padStart(2,'0'),0,-131);}
        ctx.rotate(tau/120);
      }
      ctx.restore();
      disc(126,'#090c11','#4b5361');
      for(let r=123;r>94;r-=3)disc(r,'#11151b','#343941');
      disc(94,'#03060a','#656b72');
      iris(74*1.4/f);
      ctx.fillStyle='#70d7ff';ctx.fillRect(-2,-158,4,12);
      ctx.drawImage(glass,-96,-96,192,192);
    });
    ctx.restore();
    labels.textContent='ƒ/'+Number(f.toFixed(1));
    control.setAttribute('aria-valuetext',labels.textContent);
  }
  // Coalesce pointer samples, never restart a tween or run after release.
  let drag=null, frame=0;
  function paint(){
    frame=0;
    draw(Number(control.value));
  }
  function schedule(){
    root.classList.add('engaged');
    if(!frame) frame=requestAnimationFrame(paint);
  }
  function resize(){
    const width=Math.min(1200,Math.max(480,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2))));
    canvas.width=width; canvas.height=Math.round(width*440/600);
    paint();
  }
  function move(e){
    if(!drag || drag.id!==e.pointerId) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    const x=drag.x-drag.cx, y=drag.y-drag.cy;
    // Signed tangential motion on the ring, horizontal motion near its centre.
    const radius=Math.hypot(x,y);
    const travel=drag.linear ? dx : (x*dy-y*dx)/Math.max(radius,drag.width*.12);
    control.value=Number(control.value)+travel*11/drag.width;
    drag.x=e.clientX; drag.y=e.clientY;
    schedule();
  }
  function finish(e){
    if(!drag || drag.id!==e.pointerId)return;
    if(e.type==='pointerup') move(e);
    drag=null;
    if(frame){ cancelAnimationFrame(frame); paint(); }
  }
  canvas.addEventListener('pointerdown',e=>{
    if(drag || e.button!==0)return;
    const box=canvas.getBoundingClientRect();
    const cx=box.left+box.width*.44, cy=box.top+box.height*.54;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx,cy,width:box.width,
      linear:Math.hypot(e.clientX-cx,e.clientY-cy)<box.width*.17};
    canvas.setPointerCapture(e.pointerId);
    root.classList.add('engaged');
  });
  canvas.addEventListener('pointermove',move);
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>canvas.addEventListener(name,finish));
  control.addEventListener('input',schedule);
  resize();
  window.addEventListener('resize',resize);
})();
