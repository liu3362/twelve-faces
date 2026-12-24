/* Project the same twenty vertices used by the study. Keep labels level as
 * the crystal turns, so the front course can be read from any angle. */
function MakerCrystal(canvas, onPick) {
  'use strict';
  const ctx = canvas.getContext('2d');
  const matrix = Dodeca.orientations.face;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const palette = [
    ['#f9dcde','#e8dde8'], ['#c2eeff','#cddffd'], ['#d2e8ff','#b8d9fb'],
    ['#caf8db','#a4e4d4'], ['#b9d7fb','#dbc8f3'], ['#e7dfdf','#ffcc97'],
    ['#c4efa9','#a8e7df'], ['#fcdcbf','#f7cccf'], ['#eee4ba','#fcdca8'],
    ['#e7f9e4','#d9eafa','#ffe9d1'], ['#aaeae0','#d0f1ec'], ['#9dd8ff','#c7d6ef']
  ];
  function orient(p) {
    const dot = i => matrix[i]*p[0] + matrix[i+1]*p[1] + matrix[i+2]*p[2];
    return [dot(0), dot(6), dot(3)];
  }
  const corners = Dodeca.vertices.map(orient);
  const normals = Dodeca.faces.map(f => orient(f.n));
  const front = normals.findIndex(n => n[2] > .99);
  const ring = normals.map((_,i) => i).filter(i => normals[i][2] > 0 && i !== front)
    .sort((i,j) => Math.atan2(normals[i][0],-normals[i][1]) - Math.atan2(normals[j][0],-normals[j][1]));
  // Top, left, right, lower left, lower right and centre.
  const layout = [ring[2],ring[1],ring[3],ring[0],ring[4],front];
  let topics = [], positions = [], visible = [], yaw = 0, pitch = 0, hovered = -1, frame, start;
  ctx.setTransform(canvas.width/360,0,0,canvas.height/360,0,0);
  function paint() {
    const c = Math.cos(yaw), s = Math.sin(yaw), u = Math.cos(pitch), v = Math.sin(pitch);
    function turn([x,y,z]) {
      const depth = z*c-x*s;
      return [x*c+z*s, y*u-depth*v, y*v+depth*u];
    }
    const points = corners.map(turn).map(([x,y]) => [180+100*x,180+100*y]);
    ctx.clearRect(0,0,360,360);
    visible = normals.map((n,i) => ({i, n:turn(n)})).filter(f => f.n[2] > .001).sort((a,b) => a.n[2]-b.n[2]);
    const outlines = new Map();
    for (const face of visible) {
      const {i,n:[x,y,z]} = face, ids = Dodeca.faces[i].idx;
      const path = face.path = new Path2D();
      ids.forEach((id,j) => {
        const next = ids[(j+1)%5], key = Math.min(id,next)*20+Math.max(id,next);
        if (outlines.has(key)) outlines.delete(key);
        else outlines.set(key,[id,next]);
        path.lineTo(...points[id]);
      });
      path.closePath();
      const cx = 180+138*x, cy = 180+138*y;
      const gradient = ctx.createLinearGradient(cx-65,cy-90,cx+55,cy+95);
      const colors = palette[i];
      colors.forEach((color,j) => gradient.addColorStop(j/(colors.length-1), color));
      ctx.fillStyle = gradient;
      ctx.fill(path);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = z > .7 ? '#ffffffec' : '#ffffff85'; ctx.lineWidth = 2.2;
      ctx.stroke(path);
      ctx.save();
      ctx.clip(path);
      const light = ctx.createRadialGradient(cx-24,cy-32,2,cx-15,cy-30,110);
      light.addColorStop(0,'#ffffff42');
      light.addColorStop(.75,'#ffffff00');
      light.addColorStop(1,'#778bad12');
      ctx.fillStyle = light; ctx.fill(path);
      ctx.strokeStyle = '#ffffff31'; ctx.lineWidth = 10; ctx.stroke(path);
      // A faint inner bevel suggests the far edges of the frosted crystal.
      ctx.beginPath();
      ids.forEach(id => ctx.lineTo(180+(points[id][0]-180)*.84,180+(points[id][1]-180)*.84));
      ctx.closePath();
      ctx.lineWidth = 1.1; ctx.strokeStyle = '#7198ae23'; ctx.stroke();
      if (i === hovered) { ctx.fillStyle = '#ffffff55'; ctx.fill(path); }
      const text = topics[positions[i]] || '';
      if (z > .18 && text) {
        const size = 16 + 7*Math.max(0,(z-.5)*2);
        ctx.globalAlpha = Math.min(1,(z-.18)*5);
        ctx.fillStyle = z > .8 ? '#152b40' : '#203648';
        ctx.font = (z > .8 ? 700 : 550) + ' ' + size + 'px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const width = Math.min(143, 58 + z*82 - Math.abs(x)*18);
        if (ctx.measureText(text).width > width*1.12 && z > .35) {
          const boundary = text.match(/^.*?(?:\s+|与|及|和|计算机|心理学)/)?.[0].length;
          const cut = boundary && boundary > 1 && boundary < text.length-1 ?
            boundary : Math.ceil(text.length/2);
          ctx.fillText(text.slice(0,cut).trim(),cx,cy-5-size*.56,width);
          ctx.fillText(text.slice(cut).trim(),cx,cy-5+size*.56,width);
        } else ctx.fillText(text, cx, cy-5, width);
      }
      ctx.restore();
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#6188a573';
    ctx.beginPath();
    for (const [a,b] of outlines.values()) { ctx.moveTo(...points[a]); ctx.lineTo(...points[b]); }
    ctx.stroke();
  }
  function focus(index) {
    const [x,y,z] = normals[positions.indexOf(index)];
    const fromY = yaw, fromP = pitch;
    const shortest = a => Math.atan2(Math.sin(a), Math.cos(a));
    const dy = shortest(-Math.atan2(x,z) - yaw), dp = shortest(Math.asin(y) - pitch);
    const time = performance.now();
    cancelAnimationFrame(frame);
    function move(now) {
      const t = reduced.matches ? 1 : Math.min(1,Math.max(0,now-time)/520);
      const f = t*t*(3-2*t);
      yaw = fromY + f*dy; pitch = fromP + f*dp;
      paint();
      if (t < 1) frame = requestAnimationFrame(move);
    }
    frame = requestAnimationFrame(move);
  }
  function hit(e) {
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX-box.left)*canvas.width/box.width, y = (e.clientY-box.top)*canvas.height/box.height;
    return visible.find(f => ctx.isPointInPath(f.path,x,y))?.i ?? -1;
  }
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    cancelAnimationFrame(frame);
    start = { x:e.clientX, y:e.clientY, yaw, pitch, moved:false };
    hovered = -1;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = e => {
    if (!e.isPrimary) return;
    if (!start) {
      const id = hit(e);
      if (id !== hovered) { hovered = id; paint(); }
      return;
    }
    const x = e.clientX-start.x, y = e.clientY-start.y;
    if (!start.moved && Math.hypot(x,y)<4) return;
    start.moved = true;
    const k = 3/canvas.clientWidth;
    yaw = start.yaw + x*k;
    pitch = start.pitch - y*k;
    paint();
  };
  canvas.onpointerup = e => {
    if (!start || !e.isPrimary) return;
    const index = hit(e);
    if (!start.moved && index >= 0) {
      focus(positions[index]);
      onPick?.(positions[index]);
    }
    start = null;
  };
  canvas.onpointercancel = canvas.onlostpointercapture = () => { start = null; };
  canvas.onpointerleave = () => { hovered = -1; paint(); };
  canvas.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onPick?.(positions[visible[visible.length-1].i]);
      return;
    }
    if (!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home'].includes(e.key)) return;
    e.preventDefault();
    const index = positions[visible[visible.length-1].i];
    focus(e.key === 'Home' ? positions[front] : (index + (['ArrowRight','ArrowDown'].includes(e.key) ? 1 : 11)) % 12);
  };
  return {
    focus,
    set(names, arrangement = [0,1,2,3,4,5]) {
      cancelAnimationFrame(frame);
      topics = names;
      positions = [];
      layout.forEach((id,j) => { positions[id] = arrangement[j]; });
      const rest = normals.map((_,i) => i).filter(i => !positions.includes(i));
      normals.forEach((_,i) => { if (positions[i] == null) positions[i] = rest.shift(); });
      yaw = pitch = 0;
      hovered = -1;
      paint();
    }
  };
}
