// SPDX-License-Identifier: GPL-2.0-or-later
.pragma library

// People who walk over ice, slip and fall, drawn on a Canvas. They walk to the right; the caller
// mirrors them. Lengths are in heights of a grown-up with y up. Angles are in degrees: limbs
// from straight down, the body from straight up, both positive forwards.
var R = Math.PI / 180;
var cast = [
 { name:"man",       s:1.0,  leg:.23, torso:.31, head:.095,arm:.16, w:.085,lt:.065, coat:"#4f8fd0", pants:"#6b7fa8", hat:"#d9534f", hair:"#5b3a24", scarf:"#f2c14e" },
 { name:"woman",     s:.95,  leg:.235,torso:.29, head:.095,arm:.15, w:.07, lt:.05,  coat:"#c65b9b", pants:"#8d6a99", hat:"",        hair:"#d9a441", scarf:"#f5f0e6", skirt:1, long:1 },
 { name:"boy",       s:.68,  leg:.19, torso:.29, head:.145,arm:.14, w:.1,  lt:.075, coat:"#58b368", pants:"#5f80b8", hat:"#f28c38", hair:"#5b3a24", scarf:"#e8e8e8" },
 { name:"girl",      s:.64,  leg:.19, torso:.28, head:.15, arm:.135,w:.09, lt:.065, coat:"#ef6f6c", pants:"#8e6bbf", hat:"#8e6bbf", hair:"#8a4b2a", scarf:"#ffd866", skirt:1, pig:1 },
 { name:"big man",   s:1.0,  leg:.2,  torso:.33, head:.1,  arm:.16, w:.19, lt:.085, coat:"#b5793c", pants:"#6f8a7e", hat:"#3f7f5f", hair:"#777777", scarf:"#d9534f", beard:1 },
 { name:"big woman", s:.92,  leg:.2,  torso:.31, head:.105,arm:.15, w:.18, lt:.08,  coat:"#7a6fd0", pants:"#85709c", hat:"#f2a7c3", hair:"#6b2f1f", scarf:"#9be0d0", skirt:1, long:1 }
];
// A pose: 1 = standing on the ground or 0 = the given hip height, that height, torso, head, arm1 upper/lower, arm2 upper/lower, leg1 thigh/shin, leg2 thigh/shin
function mix(a, b, k) { k = k < 0 ? 0 : k > 1 ? 1 : k; k = k*k*(3-2*k); return a.map(function(v, i) { return v + (b[i]-v)*k; }); }
function walk(p) { var s = Math.sin(p), c = Math.cos(p);
  return [1,0, 7+3*s, -4, 48+10*s,75+12*s, -42+10*s,-15+10*s, 10+17*s, 10+17*s-14-26*Math.max(0,c), 10-17*s, 10-17*s-14-26*Math.max(0,-c)]; }
function limp(p) { var s = Math.sin(p), c = Math.cos(p);
  return [1,0, 20+6*s, 8, 25-14*s,50-14*s, -62,8, 8+20*s, 8+20*s-10-30*Math.max(0,c), 6-10*s, -4-10*s]; }
function slip(t) { var s = Math.sin(t*15);
  return [1,0, -8+20*Math.sin(t*10), -6, 480*t,480*t+20, 480*t+180,480*t+200, 34*s, 34*s-14, -34*s, -34*s-14]; }
function crawl(p, h) { var s = Math.sin(p);
  return [0,h, 80,-30, 8+20*s,14+20*s, 8-20*s,14-20*s, 6-16*s,-88, 6+16*s,-88]; }
var AIR = [0,.6, -58,18, 150,165, -150,-140, 105,112, 80,70];
var FLY = [0,.45, 62,-25, 120,105, 95,80, -50,-75, -25,-60];
var STAND = [1,0, 2,0, 14,24, -10,4, 4,0, -3,-7];
var CROUCH = [1,0, 48,-12, 40,30, 20,10, 88,-22, 70,-34];
var FROZEN = [1,0, -20,14, 92,100, -92,-100, 28,16, -20,-34];
var PHEW = [1,0, -3,8, 128,212, -8,6, 4,0, -4,-8];
function near(a, b) { return a.map(function(v, i) { return i >= 4 && i < 8 ? b[i] + ((v-b[i]+180)%360+360)%360-180 : v; }); }
// Seconds when one starts to slip, loses the ground, lands, gets up, walks again and is gone
var A = 2.5, B = 3.5, C = 3.95, D = 5.8, E = 6.6, T = 9;

// What somebody does at the time t. Kinds: "limp" and "crawl" fall on their back and leave that way,
// "belly" slides away, "save" keeps the balance, "pin" does too but stays there.
function state(ch, kind, t, x0, xf, x1, S) {
  var step = (ch.s < .8 ? 13 : 9.5), hipR = Math.max(.075, ch.w*.72), st = { stars:0, hit:-1, mouth:0, x:xf, squash:0 }, h = .43;
  var SIT = [0,hipR, -14+3*Math.sin(t*3),8+5*Math.sin(t*5), -30,-34, -46,-38, 90,86, 82,78];
  var BELLY = [0,hipR*.95, 88,-42, 100+18*Math.sin(t*16),95+18*Math.sin(t*16), 92-18*Math.sin(t*16),88, -88,-100-14*Math.sin(t*9), -86,-96+14*Math.sin(t*9)];
  if (t < A) { st.x = x0 + (xf-x0)*t/A; st.p = walk(t*step); return st; }
  if (t < B) { st.x = xf + 4*Math.sin(t*15); st.p = mix(near(walk(A*step), slip(t-A)), slip(t-A), (t-A)/.15); st.mouth = 1; return st; }
  var end = slip(B-A), k = (t-B)/(C-B);
  if (kind === "save" || kind === "pin") {
    st.mouth = t < B+1 ? 1 : 0;
    if (t < B+1.1) { st.p = mix(near(end, FROZEN), FROZEN, k); st.p[2] += 3*Math.sin(t*22); }
    else if (t < E || kind === "pin") { st.p = mix(FROZEN, PHEW, (t-B-1.1)/.45); st.p[5] += 7*Math.sin(t*9); st.phew = t-B-1.7; }
    else { st.x = xf + (x1-xf)*(t-E)/(T-E); st.p = mix(PHEW, walk((t-E)*step), (t-E)/.3); }
    return st;
  }
  var last = kind === "belly" ? BELLY : SIT, air = kind === "belly" ? FLY : AIR;
  if (t < C) {
    st.mouth = 1; st.x = xf + .12*S*k;
    st.p = k < .5 ? mix(near(end, air), air, k*2) : mix(air, last, (k-.5)*2);
    st.p[0] = 0; st.p[1] = h + (hipR-h)*k*k + .75*k*(1-k); return st;
  }
  var q = t-C; st.hit = q; st.squash = Math.exp(-q*7)*Math.cos(q*26)*(ch.w > .15 ? .3 : .16);
  if (kind === "belly") { st.p = BELLY; st.mouth = 1; st.x = xf + .12*S + (x1+.6*S-xf-.12*S)*Math.min(1, q/2.6); return st; }
  st.x = xf + .12*S + .22*S*(1-Math.exp(-q*3));
  st.p = SIT.slice(); st.p[1] += .1*Math.abs(Math.sin(q*9))*Math.exp(-q*5);
  st.stars = Math.max(0, Math.min(1, (q-.15)*4, (D+.1-t)*3));
  if (t < D) return st;
  st.stars = Math.max(0, (D+.3-t)*3); var xs = st.x, ch0 = crawl(0, ch.leg+ch.lt*.4), kk = (t-D)/(E-D);
  if (kind === "crawl") {
    if (t < E) { st.p = kk < .5 ? mix(SIT, CROUCH.map(function(v,i){ return i === 0 ? 0 : i === 1 ? ch.leg : v; }), kk*2) : mix(CROUCH.map(function(v,i){ return i === 0 ? 0 : i === 1 ? ch.leg : v; }), ch0, kk*2-1); return st; }
    st.p = crawl((t-E)*8, ch.leg+ch.lt*.4); st.x = xs + (x1+.4*S-xs)*(t-E)/(T-E); return st;
  }
  if (t < E) { var c = CROUCH.slice(); st.p = kk < .5 ? mix(SIT, c.map(function(v,i){ return i === 0 ? 0 : i === 1 ? .2 : v; }), kk*2) : mix(c, limp(0), kk*2-1); return st; }
  st.p = limp((t-E)*7); st.x = xs + (x1-xs)*(t-E)/(T-E); return st;
}

function draw(c, ch, st, G, H) {          // G = ground y, H = pixels per unit
  var S = H*ch.s, p = st.p, X = st.x;
  function d(a, l) { return [Math.sin(a*R)*l, -Math.cos(a*R)*l]; }
  function add(a, b) { return [a[0]+b[0], a[1]+b[1]]; }
  var f = ch.lt*.5, reach = Math.max(-d(p[8],ch.leg)[1]-d(p[9],ch.leg)[1], -d(p[10],ch.leg)[1]-d(p[11],ch.leg)[1]) + f;
  var hip = [0, p[0]*reach + (1-p[0])*p[1]];
  var sh = [hip[0]+Math.sin(p[2]*R)*ch.torso, hip[1]+Math.cos(p[2]*R)*ch.torso], ha = p[2]+p[3];
  var hc = [sh[0]+Math.sin(ha*R)*ch.head*1.15, sh[1]+Math.cos(ha*R)*ch.head*1.15];
  function px(q) { return [X+q[0]*S, G-q[1]*S]; }
  function limb(from, a, b, l, w, col, tip) {
    var m = add(from, d(a,l)), e = add(m, d(b,l)), u = px(from), v = px(m), z = px(e);
    c.strokeStyle = col; c.lineWidth = w*S; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(u[0],u[1]); c.lineTo(v[0],v[1]); c.lineTo(z[0],z[1]); c.stroke();
    if (tip) { c.fillStyle = tip; c.beginPath(); c.arc(z[0],z[1],w*S*.55,0,7); c.fill(); }
    else { var n = px(add(e, d(b+75, .055))); c.strokeStyle = "#3a2c28"; c.beginPath(); c.moveTo(z[0],z[1]); c.lineTo(n[0],n[1]); c.stroke(); }
  }
  var skin = "#f3cda8", aw = ch.lt*.85, as = add(sh, [-Math.sin(p[2]*R)*.045, -Math.cos(p[2]*R)*.045]);
  limb(as, p[6], p[7], ch.arm, aw, shade(ch.coat,.72), skin);
  limb(hip, p[10], p[11], ch.leg, ch.lt, shade(ch.pants,.75));
  limb(hip, p[8], p[9], ch.leg, ch.lt, ch.pants);
  var h0 = px(hip), s0 = px(sh);
  // body, squashed when it lands
  c.save(); c.translate(h0[0], h0[1]); c.rotate(p[2]*R); var sq = st.squash; c.scale(1+sq, 1-sq);
  c.fillStyle = ch.coat; var w = ch.w*S, L = ch.torso*S;
  c.beginPath(); c.moveTo(-w*.55, -L); c.bezierCurveTo(-w*1.15,-L*.7, -w*1.1,-L*.05, -w*.7, L*.1);
  c.lineTo(w*.75, L*.1); c.bezierCurveTo(w*1.35,-L*.05, w*1.25,-L*.6, w*.55,-L); c.quadraticCurveTo(0,-L*1.08,-w*.55,-L); c.fill();
  c.strokeStyle = shade(ch.coat,.7); c.lineWidth = Math.max(1,.012*S); c.beginPath(); c.moveTo(w*.5,-L*.85); c.quadraticCurveTo(w*.85,-L*.4,w*.5,L*.06); c.stroke();
  c.restore();
  if (ch.skirt) { var mid = (p[8]+p[10])/2, hem = add(hip, d(mid, ch.leg*.85)), n = [Math.cos(mid*R), Math.sin(mid*R)], sw = ch.w*1.35+Math.abs(p[8]-p[10])/90*.06, tw = ch.w*.85;
    var a1 = px([hip[0]-n[0]*tw,hip[1]-n[1]*tw+.03]), a2 = px([hip[0]+n[0]*tw,hip[1]+n[1]*tw+.03]), b2 = px([hem[0]+n[0]*sw,hem[1]+n[1]*sw]), b1 = px([hem[0]-n[0]*sw,hem[1]-n[1]*sw]);
    var low = G-.012*S; [a1,a2,b1,b2].forEach(function(q) { q[1] = Math.min(q[1], low); });
    c.fillStyle = ch.coat; c.beginPath(); c.moveTo(a1[0],a1[1]); c.lineTo(a2[0],a2[1]); c.lineTo(b2[0],b2[1]); c.lineTo(b1[0],b1[1]); c.closePath(); c.fill(); }
  // head
  var hp = px(hc), r = ch.head*S; c.save(); c.translate(hp[0],hp[1]); c.rotate(ha*R);
  c.fillStyle = ch.hair;
  if (ch.long) { c.beginPath(); c.moveTo(r*.2,-r*1.05); c.bezierCurveTo(-r*1.7,-r*1.1,-r*1.5,r*.8,-r*1.25,r*1.7); c.lineTo(-r*.2,r*1.2); c.closePath(); c.fill(); }
  if (ch.pig) { [[-1.25,.35],[-.75,.85]].forEach(function(q) { c.beginPath(); c.arc(q[0]*r,q[1]*r,r*.36,0,7); c.fill(); }); }
  c.fillStyle = skin; c.beginPath(); c.arc(0,0,r,0,7); c.fill();
  c.beginPath(); c.arc(r*1.02,r*.12,r*.17,0,7); c.fill();
  c.fillStyle = ch.hair; c.beginPath(); c.arc(0,0,r*1.04,Math.PI*.8,Math.PI*1.72); c.quadraticCurveTo(-r*.1,-r*.3,-r*.85,r*.6); c.fill();
  if (ch.beard) { c.beginPath(); c.arc(r*.1,r*.15,r*.95,.15,Math.PI*.8); c.quadraticCurveTo(r*.1,r*.2,r*.95,r*.35); c.fill(); }
  if (ch.hat) { c.fillStyle = ch.hat; c.beginPath(); c.arc(0,-r*.22,r*1.08,Math.PI,0); c.closePath(); c.fill(); c.fillStyle = shade(ch.hat,.75); c.fillRect(-r*1.14,-r*.42,r*2.28,r*.32); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(0,-r*1.38,r*.28,0,7); c.fill(); }
  c.strokeStyle = c.fillStyle = "#1d2433"; c.lineWidth = Math.max(1,r*.13);
  if (st.stars > .2) { c.beginPath(); c.moveTo(r*.3,-r*.1); c.lineTo(r*.65,r*.25); c.moveTo(r*.65,-r*.1); c.lineTo(r*.3,r*.25); c.stroke(); }
  else { c.beginPath(); c.arc(r*.5,r*.06,r*(st.mouth ? .17 : .12),0,7); c.fill(); }
  if (st.mouth) { c.beginPath(); c.arc(r*.6,r*.55,r*.2,0,7); c.fill(); }
  c.restore();
  // scarf
  var n1 = px(add(sh,[-ch.w*.55-.01,.005])), n2 = px(add(sh,[ch.w*.55+.01,.005])), tail = px(add(sh,[-ch.w*.6-.1-(st.mouth?.05:0),(st.mouth?.05:-.05)]));
  c.strokeStyle = ch.scarf; c.lineWidth = .05*S; c.beginPath(); c.moveTo(tail[0],tail[1]); c.lineTo(n1[0],n1[1]); c.lineTo(n2[0],n2[1]); c.stroke();
  limb(as, p[4], p[5], ch.arm, aw, shade(ch.coat,.88), skin);
  // stars, chips of ice, relief
  if (st.stars > 0) for (var i = 0; i < 4; i++) { var a = st.hit*4+i*Math.PI/2; star(c, hp[0]+Math.cos(a)*r*1.7, hp[1]-r*1.75+Math.sin(a)*r*.5, r*(.33+.08*Math.sin(a)), st.stars); }
  if (st.hit >= 0 && st.hit < .6) { var q = st.hit; c.fillStyle = "rgba(225,242,255,"+(1-q/.6)+")";
    for (var j = 0; j < 10; j++) { var v = (j-4.5)/4.5, sp = S*(.5+.25*((j*7)%5)/5); c.beginPath(); c.arc(X+v*sp*(.25+q*1.6), G-Math.max(0,(1.6-Math.abs(v))*sp*q*2.2-S*2.6*q*q), Math.max(1,S*.018), 0, 7); c.fill(); } }
  if (st.phew > 0 && st.phew < 1.2) { c.fillStyle = "rgba(235,245,255,"+.7*(1-st.phew/1.2)+")"; [0,.35,.7].forEach(function(o) { c.beginPath(); c.arc(hp[0]+r*(1.6+o+st.phew*1.4), hp[1]+r*(.5-o*.6-st.phew*.5), r*(.2+o*.35), 0, 7); c.fill(); }); }
}
function shade(h, k) { var n = parseInt(h.slice(1),16); return "rgb("+[n>>16,(n>>8)&255,n&255].map(function(v) { return Math.round(v*k); }).join(",")+")"; }
function star(c, x, y, r, al) { c.fillStyle = "rgba(255,214,74,"+al+")"; c.beginPath(); for (var i = 0; i < 10; i++) { var a = i*Math.PI/5-Math.PI/2, q = i%2 ? r*.45 : r; c.lineTo(x+Math.cos(a)*q, y+Math.sin(a)*q); } c.closePath(); c.fill(); }
// The ice on the ground, with a few still reflections
function ice(c, w, G, h) {
  var g = c.createLinearGradient(0,G,0,G+h); g.addColorStop(0,"#e6f6ff"); g.addColorStop(.2,"#a9d6f2"); g.addColorStop(1,"#4b83ad");
  c.fillStyle = g; c.fillRect(0,G,w,h); c.fillStyle = "rgba(255,255,255,.4)";
  for (var x = h*2; x < w; x += h*(7+(x*13)%9)) [[0,h*1.1],[h*1.7,h*.4]].forEach(function(q) {
    c.beginPath(); c.moveTo(x+q[0],G); c.lineTo(x+q[0]+q[1],G); c.lineTo(x+q[0]+q[1]-h*.8,G+h); c.lineTo(x+q[0]-h*.8,G+h); c.fill(); });
}
// Icicles hanging from the top edge
function icicles(c, w, k) { var y = 0; for (var i = 0; i*13*k < w-4; i++) { var l = (9+((i*37)%17))*k, a = (4+i*13)*k, g = c.createLinearGradient(0,y,0,y+l); g.addColorStop(0,"rgba(215,238,252,.95)"); g.addColorStop(1,"rgba(150,205,240,.55)"); c.fillStyle = g; c.beginPath(); c.moveTo(a-5*k,y); c.lineTo(a+7*k,y); c.lineTo(a+k,y+l); c.fill(); } }

// Somebody keeps the balance, but the one behind does not and knocks them down like a pin
var FLIGHT = .6;
function pairState(sc, t) {
  var a = sc.a, b = sc.b, H = sc.H, W = sc.W, Sa = H*a.s, Sb = H*b.s, sb = null;
  if (t >= sc.delay) sb = state(b, "belly", t-sc.delay, -.35*Sb, W*.14, W+.35*Sb, Sb);
  if (sc.hit === undefined || t < sc.hit) return [sb, state(a, "pin", t, -.35*Sa, sc.xa, W, Sa)];
  var q = t-sc.hit, k = q/FLIGHT, hipR = Math.max(.075, a.w*.72), sa;
  if (k >= 1 && !sc.ride) sa = state(a, "limp", C+q-FLIGHT, 0, sc.xa+.08*Sa, W+.35*Sa, Sa);
  else {
    var up = 14*Math.sin(t*18), SIT = [0,hipR, -8,4, 150+up,165+up, 140-up,155-up, 90,80, 80,68];
    sa = { stars:0, hit:-1, mouth:1, squash:0, x:sc.xa+.2*Sa*k, lift:0 };
    sa.p = k < .4 ? mix(PHEW, AIR, k/.4) : mix(AIR, SIT, (k-.4)/.6); k = Math.min(1, k);
    sa.p[0] = 0; sa.p[1] = .43+(hipR-.43)*k*k+3*k*(1-k);
    if (sc.ride) { sa.x = sc.xa+(sb.x+.1*Sb-sc.xa)*k; sa.lift = b.w*1.5*Sb*k; }
    else { var turn = -360*k; [2,4,5,6,7,8,9,10,11].forEach(function(i) { sa.p[i] += turn; }); }
  }
  sa.bang = q; return [sb, sa];
}

function pick(list) { return list[Math.floor(Math.random()*list.length)]; }

// A new scene for a stage of the width W, H pixels per grown-up. The wish can fix any part of it.
function plan(W, H, wish) {
  var sc = { W:W, H:H, kind:Math.random() < .35 ? "pair" : pick(["limp","limp","crawl","belly","save"]),
             a:pick(cast), ride:Math.random() < .5, mirror:Math.random() < .5, delay:1.4, xa:W*.56 };
  sc.b = pick(cast.filter(function(ch) { return ch !== sc.a; }));
  for (var i in wish || {}) sc[i] = wish[i];
  sc.length = T;
  if (sc.kind === "pair") {
    var t = sc.delay+C; while (t < 20 && pairState(sc, t)[0].x+.42*H*sc.b.s < sc.xa-.08*H*sc.a.s) t += .02;
    sc.hit = t; sc.length = sc.ride ? sc.delay+C+2.7 : sc.hit+FLIGHT+T-C;
  }
  return sc;
}

// Draws the scene on a clean canvas with the ground at G. Fade: people appear and vanish on the way.
function paint(c, sc, t, G, fade) {
  c.save();
  if (sc.mirror) { c.translate(sc.W, 0); c.scale(-1, 1); }
  if (sc.kind === "pair") {
    var s = pairState(sc, t);
    if (s[0]) draw(c, sc.b, s[0], G, sc.H);
    draw(c, sc.a, s[1], G-(s[1].lift || 0), sc.H);
    if (s[1].bang < .3) bang(c, sc.xa-.05*sc.H, G-.22*sc.H, sc.H*(.12+s[1].bang*.9), 1-s[1].bang/.3);
  } else {
    var S = sc.H*sc.a.s; draw(c, sc.a, state(sc.a, sc.kind, t, -.35*S, sc.W*.42, sc.W+.35*S, S), G, sc.H);
  }
  if (fade) {
    var m = sc.H*.6; c.globalCompositeOperation = "destination-out";
    [[0,m],[sc.W,sc.W-m]].forEach(function(e) { var g = c.createLinearGradient(e[0],0,e[1],0); g.addColorStop(0,"rgba(0,0,0,1)"); g.addColorStop(1,"rgba(0,0,0,0)");
      c.fillStyle = g; c.fillRect(Math.min(e[0],e[1]), 0, m, G+sc.H); });
  }
  c.restore();
}
function bang(c, x, y, r, al) {
  c.strokeStyle = "rgba(255,226,110,"+al+")"; c.lineWidth = Math.max(1.5, r*.14); c.lineCap = "round"; c.beginPath();
  for (var i = 0; i < 9; i++) { var a = i*Math.PI*2/9; c.moveTo(x+Math.cos(a)*r*.55, y+Math.sin(a)*r*.55); c.lineTo(x+Math.cos(a)*r*1.3, y+Math.sin(a)*r*1.3); } c.stroke();
}
