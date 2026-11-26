/* Clinique K — interactive 3D tooth.
   A ray-marched signed-distance tooth (no 3D library, ~10 KB).
   Drag to rotate like a globe; [data-tooth-mode] buttons morph natural tooth <-> implant. */
(function () {
  "use strict";

  var VERT = "attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}";

  var FRAG = [
    "precision highp float;",
    "varying vec2 v;",
    "uniform vec2 uRes;uniform mat3 uRot;uniform float uMorph;uniform float uTime;",
    "float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}",
    "float smax(float a,float b,float k){return -smin(-a,-b,k);}",
    "float sdE(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/k1;}",
    "float sdRC(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba);float rr=r1-r2;float a2=l2-rr*rr;float il2=1./l2;vec3 pa=p-a;float y=dot(pa,ba);float z=y-l2;vec3 xv=pa*l2-ba*y;float x2=dot(xv,xv);float y2=y*y*l2;float z2=z*z*l2;float k=sign(rr)*rr*rr*x2;if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;return (sqrt(x2*a2*il2)+y*rr)*il2-r1;}",
    "float sdTC(vec3 p,float y0,float y1,float r0,float r1){float h=clamp((p.y-y1)/(y0-y1),0.,1.);float r=mix(r1,r0,h);vec2 d=vec2(length(p.xz)-r,max(p.y-y0,y1-p.y));return min(max(d.x,d.y),0.)+length(max(d,0.));}",
    "float crown(vec3 q){",
    "  float c=sdE(q-vec3(0.,.42,0.),vec3(.8,.5,.72));",
    "  float b=length(q-vec3(.37,.74,.31))-.3;",
    "  b=min(b,length(q-vec3(-.37,.74,.31))-.3);",
    "  b=min(b,length(q-vec3(.37,.74,-.31))-.3);",
    "  b=min(b,length(q-vec3(-.37,.74,-.31))-.3);",
    "  c=smin(c,b,.22);",
    "  c=smax(c,-sdE(q-vec3(0.,1.,0.),vec3(.1,.17,.46)),.07);",
    "  c=smax(c,-sdE(q-vec3(0.,1.,0.),vec3(.46,.17,.09)),.07);",
    "  return c;}",
    "float natural(vec3 q){",
    "  float r=sdRC(q,vec3(.33,.12,.13),vec3(.47,-1.12,.12),.3,.07);",
    "  r=min(r,sdRC(q,vec3(-.33,.12,.13),vec3(-.45,-1.08,.16),.3,.07));",
    "  r=min(r,sdRC(q,vec3(0.,.12,-.25),vec3(.02,-.98,-.44),.3,.07));",
    "  return smin(crown(q),r,.28);}",
    "float metal(vec3 q){",
    "  float ab=sdTC(q,.16,-.14,.22,.25);",
    "  float ang=atan(q.z,q.x);",
    "  float th=.032*sin(q.y*34.+ang)*smoothstep(-.16,-.3,q.y)*smoothstep(-1.28,-1.12,q.y);",
    "  float fx=(sdTC(q,-.14,-1.22,.27,.18)-th)*.7;",
    "  fx=smin(fx,length(q-vec3(0.,-1.18,0.))-.17,.06);",
    "  return smin(ab,fx,.03);}",
    "float implant(vec3 q){return min(crown((q-vec3(0.,.06,0.))*1.04)/1.04,metal(q));}",
    "float map(vec3 p){vec3 q=uRot*(p+vec3(0.,.12,0.));",
    "  q.y+=.03*sin(uTime*.9);",
    "  return mix(natural(q),implant(q),uMorph);}",
    "float isMetal(vec3 p){vec3 q=uRot*(p+vec3(0.,.12,0.));q.y+=.03*sin(uTime*.9);",
    "  float c=crown((q-vec3(0.,.06,0.))*1.04)/1.04;float m=metal(q);return uMorph*smoothstep(.02,-.02,m-c);}",
    "vec3 nrm(vec3 p){vec2 e=vec2(1.,-1.)*.0015;return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}",
    "float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<6;i++){float h=.04*float(i);o+=(h-map(p+n*h))*s;s*=.6;}return clamp(1.-2.2*o,0.,1.);}",
    "void main(){",
    "  vec2 uv=v*vec2(uRes.x/uRes.y,1.);",
    "  vec3 ro=vec3(0.,0.,3.55);vec3 rd=normalize(vec3(uv,-1.75));",
    "  float t=0.,d=1.,md=1e3;bool hit=false;",
    "  for(int i=0;i<110;i++){vec3 p=ro+rd*t;d=map(p);md=min(md,d/t);if(d<.0012*t){hit=true;break;}t+=d;if(t>8.)break;}",
    "  float px=2.2/uRes.y;",
    "  if(!hit){float a=1.-smoothstep(0.,px*1.6,md);gl_FragColor=vec4(vec3(.93,.94,.91)*a,a*.6);return;}",
    "  vec3 p=ro+rd*t;vec3 n=nrm(p);vec3 V=-rd;",
    "  float mt=isMetal(p);",
    "  vec3 L1=normalize(vec3(.55,.75,.65));vec3 L2=normalize(vec3(-.8,.2,-.4));",
    "  float dif=clamp((dot(n,L1)+.45)/1.45,0.,1.);",
    "  float back=clamp(dot(n,L2),0.,1.);",
    "  vec3 H=normalize(L1+V);float nh=max(dot(n,H),0.);",
    "  float fr=pow(1.-max(dot(n,V),0.),3.);",
    "  float oc=ao(p,n);",
    "  vec3 enamel=vec3(.978,.968,.944);",
    "  vec3 shade=vec3(.64,.68,.63);",
    "  vec3 col=mix(shade,enamel,dif)*mix(.72,1.,oc);",
    "  col+=vec3(.66,.75,.62)*back*.22;col+=vec3(.98,.86,.74)*pow(clamp(1.-dif,0.,1.),2.)*.05;",
    "  col+=vec3(1.)*pow(nh,90.)*.55+vec3(1.,.98,.94)*pow(nh,14.)*.08;",
    "  col=mix(col,vec3(.98,.98,.96),fr*.35);",
    "  vec3 R=reflect(-V,n);float sky=R.y*.5+.5;",
    "  vec3 env=mix(vec3(.22,.25,.25),vec3(.95,.95,.92),smoothstep(.1,.9,sky));",
    "  vec3 ti=vec3(.6,.62,.63)*(.35+.65*dif)*mix(.65,1.,oc)+env*.45+vec3(1.)*pow(nh,60.)*.9;",
    "  ti=mix(ti,vec3(.79,.70,.54),.08);",
    "  col=mix(col,ti,mt);",
    "  col=pow(col,vec3(.96));",
    "  gl_FragColor=vec4(col,1.);",
    "}"
  ].join("\n");

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(s)); }
    return s;
  }

  function rotMat(yaw, pitch) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    // R = Rx(pitch) * Ry(yaw), column-major for WebGL
    return new Float32Array([
      cy, sp * sy, -cp * sy,
      0, cp, sp,
      sy, -sp * cy, cp * cy
    ]);
  }

  function initTooth(stage) {
    var canvas = stage.querySelector("canvas");
    var gl = canvas && (canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" }) ||
      canvas.getContext("experimental-webgl"));
    if (!gl) { stage.classList.add("no-webgl"); return; }

    var prog = gl.createProgram();
    try {
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    } catch (e) { stage.classList.add("no-webgl"); if (window.console) console.warn(e); return; }
    gl.linkProgram(prog);
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(prog, "uRes");
    var uRot = gl.getUniformLocation(prog, "uRot");
    var uMorph = gl.getUniformLocation(prog, "uMorph");
    var uTime = gl.getUniformLocation(prog, "uTime");

    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var yaw = 0.6, pitch = 0.32, vy = 0, vp = 0;
    var tiltX = 0, tiltY = 0, targetTX = 0, targetTY = 0;
    var dragging = false, lastX = 0, lastY = 0, lastInteract = -1e9;
    var morph = stage.getAttribute("data-mode") === "implant" ? 1 : 0, morphFrom = morph, morphTo = morph, morphStart = 0;
    var visible = false, running = false, start = performance.now();

    function resize() {
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 1.75);
      var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }

    function frame(now) {
      if (!visible || document.hidden) { running = false; return; }
      var idle = now - lastInteract > 1800;
      if (!dragging) {
        yaw += vy; pitch += vp;
        vy *= 0.94; vp *= 0.9;
        if (idle && !reduce) { yaw += 0.0045; pitch += (0.32 - pitch) * 0.02; }
      }
      pitch = Math.max(-1.1, Math.min(1.1, pitch));
      tiltX += (targetTX - tiltX) * 0.06; tiltY += (targetTY - tiltY) * 0.06;
      if (morphStart) {
        var k = Math.min(1, (now - morphStart) / 1100);
        var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        morph = morphFrom + (morphTo - morphFrom) * e;
        if (k >= 1) morphStart = 0;
      }
      resize();
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniformMatrix3fv(uRot, false, rotMat(yaw + tiltX, pitch + tiltY));
      gl.uniform1f(uMorph, morph);
      gl.uniform1f(uTime, reduce ? 0 : (now - start) / 1000);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      requestAnimationFrame(frame);
    }
    function kick() { if (!running && visible) { running = true; requestAnimationFrame(frame); } }

    // drag to rotate (globe-like)
    canvas.addEventListener("pointerdown", function (e) {
      dragging = true; lastX = e.clientX; lastY = e.clientY; vy = vp = 0;
      lastInteract = performance.now();
      canvas.setPointerCapture(e.pointerId);
      stage.classList.add("is-dragging", "has-interacted");
    });
    canvas.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      if (!dragging) {
        targetTX = ((e.clientX - r.left) / r.width - 0.5) * 0.35;
        targetTY = ((e.clientY - r.top) / r.height - 0.5) * 0.25;
        return;
      }
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      vy = dx * 0.011; vp = dy * 0.009;
      yaw += vy; pitch += vp;
      lastInteract = performance.now();
    });
    function end() { dragging = false; stage.classList.remove("is-dragging"); lastInteract = performance.now(); }
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("pointerleave", function () { targetTX = targetTY = 0; });

    // keyboard support
    canvas.setAttribute("tabindex", "0");
    canvas.addEventListener("keydown", function (e) {
      var step = 0.18;
      if (e.key === "ArrowLeft") vy -= step * 0.3;
      else if (e.key === "ArrowRight") vy += step * 0.3;
      else if (e.key === "ArrowUp") vp -= step * 0.3;
      else if (e.key === "ArrowDown") vp += step * 0.3;
      else return;
      e.preventDefault();
      lastInteract = performance.now();
    });

    // natural <-> implant
    var buttons = Array.prototype.slice.call(stage.querySelectorAll("[data-tooth-mode]"));
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        var mode = b.getAttribute("data-tooth-mode");
        stage.setAttribute("data-mode", mode);
        buttons.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        morphFrom = morph; morphTo = mode === "implant" ? 1 : 0; morphStart = performance.now();
        vy += 0.06; lastInteract = performance.now() - 1500;
      });
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; kick(); }, { threshold: 0.01 }).observe(stage);
    } else { visible = true; kick(); }
    document.addEventListener("visibilitychange", kick);
    window.addEventListener("resize", kick);
    stage.classList.add("is-ready");
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-tooth3d]"), initTooth);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
