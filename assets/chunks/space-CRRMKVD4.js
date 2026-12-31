var C=m=>()=>{m=m+1831565813|0;let n=Math.imul(m^m>>>15,1|m);return n=n+Math.imul(n^n>>>7,61|n)^n,((n^n>>>14)>>>0)/4294967296},I=m=>Math.abs(m.reduce((n,[i,e],r)=>{let[t,h]=m[(r+1)%m.length];return n+i*h-t*e},0))/2,U=m=>{let n=m.length;return[m.reduce((i,e)=>i+e[0],0)/n,m.reduce((i,e)=>i+e[1],0)/n]};function D({x:m,y:n,w:i,h:e,pieces:r,keep:t},h){let o=[[[m,n],[m+i,n],[m+i,n+e],[m,n+e]]];for(let l=0;o.length<r&&l<r*12;l++){let f=0;for(let a=1;a<o.length;a++)I(o[a])*(.75+h()*.5)>I(o[f])&&(f=a);let v=o[f],[T,P]=U(v),d=v.map(a=>a[0]),s=v.map(a=>a[1]),u=Math.max(...d)-Math.min(...d),g=Math.max(...s)-Math.min(...s),x=(u>g?Math.PI/2:0)+(h()-.5)*1.5,b=-Math.sin(x),E=Math.cos(x),A=b*(T+(h()-.5)*u*.3)+E*(P+(h()-.5)*g*.3),R=a=>a[0]*b+a[1]*E-A;if(t){let[a,p,y,w]=t,_=[[a,p],[a+y,p],[a+y,p+w],[a,p+w]].map(R);if(Math.min(...d)<a+y&&Math.max(...d)>a&&Math.min(...s)<p+w&&Math.max(...s)>p&&Math.min(..._)<0&&Math.max(..._)>0)continue}let c=[],L=[];v.forEach((a,p)=>{let y=v[(p+1)%v.length],w=R(a),_=R(y);if((w<0?c:L).push(a),w<0!=_<0){let M=w/(w-_),k=[a[0]+(y[0]-a[0])*M,a[1]+(y[1]-a[1])*M];c.push(k),L.push(k)}}),c.length>2&&L.length>2&&o.splice(f,1,c,L)}return o}var N=`#version 300 es
precision highp float;
in vec3 at; in float edge; in float seed;
uniform vec4 turn; uniform vec2 centre, view; uniform float lens; uniform vec4 box;
out vec2 uv; out float rim, own, far; out vec3 eye; flat out vec3 normal;
vec3 spin(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  uv = (at.xy - box.xy) / box.zw; rim = edge; own = seed;
  vec3 v = spin(turn, vec3(at.x, -at.y, at.z)); normal = spin(turn, vec3(0., 0., 1.));
  float w = 1. - v.z * lens; eye = vec3(-v.xy * lens, w); far = v.z * lens;
  gl_Position = vec4((v.xy + centre * w) / (view * .5), w - .3, w);
}`,G=`#version 300 es
precision highp float;
in vec2 uv; in float rim, own, far; in vec3 eye; flat in vec3 normal;
uniform sampler2D art; uniform int kind; uniform float dark, fade, ratio, tall; uniform vec2 shore; uniform vec3 ink;
out vec4 colour;
// Interference in a thin film: some wavelengths pass, the rest are turned back.
vec3 film(float facing, float thick){
  float inside = sqrt(1. - (1. - facing * facing) / 2.1);
  return 1. - .84 * (.5 - .5 * cos(12.566 * 1.45 * thick * inside / vec3(645., 535., 450.)));
}
void main(){
  float facing = dot(normal, normalize(eye)); if (facing <= 0.) discard;
  // Almost edge on, a film is too thin to see. Outside its stage it dims, so text stays readable.
  float y = tall - gl_FragCoord.y / ratio, here = mix(.16, 1., smoothstep(shore.x - 46., shore.x + 10., y) * (1. - smoothstep(shore.y - 6., shore.y + 60., y)));
  float show = fade * here * smoothstep(.05, .16, facing);
  float away = 1. - facing, open = smoothstep(.0012, .3, away);
  vec3 glass = film(facing, mix(150., 330., own));
  vec4 print = texture(art, uv, clamp(abs(far) * open * 2.4, 0., 2.5));
  float line = (1. - smoothstep(.6, 1.9, rim)) * open;
  if (kind == 2) {
    // The portrait dissolves as it turns, before perspective can bend the face.
    vec3 seen = print.rgb * mix(vec3(1.), glass, open * .6); seen = mix(seen, seen * 1.25 + .06 * print.a, line);
    colour = vec4(seen, print.a) * fade * smoothstep(.72, .97, facing); return;
  }
  // Dark glass: a faint spectrum slides over the letters as the angle changes.
  float slide = own * 6.28 + normal.x * 34. + normal.y * 23. + uv.x * 2.6; vec3 hue = .5 + .5 * cos(slide + vec3(0., 2.1, 4.2));
  vec3 sheen = hue * (.05 + .3 * pow(.5 + .5 * sin(slide * .8 + uv.y * 2.4), 4.) + .4 * (1. - smoothstep(.2, 1.3, rim))) * (1. - open);
  vec3 pane = mix(vec3(1.), glass, open * .9);
  if (dark > .5) {
    vec3 lit = (1. - pane) * .34 + line * .5 * (1.2 - glass);
    lit += kind == 1 ? print.rgb * .95 : print.r * mix(vec3(1.), .35 + 1.1 * (1. - glass), open);
    colour = vec4(lit * show, 1.); return;
  }
  pane *= 1. - line * .35;
  vec3 printed = kind == 1 ? 1. - print.a + print.rgb : mix(vec3(1.), mix(ink + sheen, glass * glass * .62, open * .8), print.r);
  colour = vec4(mix(vec3(1.), pane * printed, show), 1.);
}`,F=`#version 300 es
precision highp float;
uniform vec3 near, off; uniform vec2 light, view; out vec4 colour;
void main(){
  vec2 p = (gl_FragCoord.xy / view - light) * vec2(view.x / view.y, 1.) / max(1., view.x / view.y);
  float d = smoothstep(0., 1.05, length(p));
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  colour = vec4(mix(near, off, d) + grain / 170., 1.);
}`,O=`#version 300 es
void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }`,S=class{constructor(n){this.canvas=n;let i=n.getContext("webgl2",{alpha:!1,antialias:!0,depth:!1,powerPreference:"high-performance"});if(!i)throw new Error("WebGL2 is not available");this.gl=i,this.film=this.program(N,G),this.ground=this.program(O,F),this.empty=i.createVertexArray(),i.enable(i.BLEND),this.resize()}canvas;frames=0;ratio=1;gl;film;ground;empty;wide=1;tall=1;program(n,i){let e=this.gl,r=e.createProgram();for(let[o,l]of[[e.VERTEX_SHADER,n],[e.FRAGMENT_SHADER,i]]){let f=e.createShader(o);if(e.shaderSource(f,l),e.compileShader(f),!e.getShaderParameter(f,e.COMPILE_STATUS))throw new Error(e.getShaderInfoLog(f)??"Shader failed");e.attachShader(r,f)}if(["at","edge","seed"].forEach((o,l)=>e.bindAttribLocation(r,l,o)),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(r)??"Link failed");let t={},h=e.getProgramParameter(r,e.ACTIVE_UNIFORMS);for(let o=0;o<h;o++){let l=e.getActiveUniform(r,o);l&&(t[l.name]=e.getUniformLocation(r,l.name))}return{id:r,at:t}}resize(n=2){this.wide=this.canvas.clientWidth||innerWidth,this.tall=this.canvas.clientHeight||innerHeight,this.ratio=Math.min(devicePixelRatio||1,n,Math.sqrt(65e5/(this.wide*this.tall)));let i=Math.round(this.wide*this.ratio),e=Math.round(this.tall*this.ratio);(this.canvas.width!==i||this.canvas.height!==e)&&(this.canvas.width=i,this.canvas.height=e)}load(n,i){let e=this.gl,r=C(i),t=[],h=[],o=D(n,r),l=n.keep,f=o.map((s,u)=>((u+.5)/o.length*2-1)*n.depth);for(let s=f.length-1;s>0;s--){let u=Math.floor(r()*(s+1));[f[s],f[u]]=[f[u],f[s]]}o.forEach((s,u)=>{let[g,x]=U(s),b=l&&s.some(c=>c[0]<l[0]+l[2]/2)&&s.some(c=>c[0]>l[0]+l[2]/2)&&s.some(c=>c[1]<l[1]+l[3]/2)&&s.some(c=>c[1]>l[1]+l[3]/2),E=b?0:f[u]+(n.lift??0),A=r(),R=t.length/5;s.forEach((c,L)=>{let a=s[(L+1)%s.length],p=Math.hypot(a[0]-c[0],a[1]-c[1])||1,y=Math.abs((a[0]-c[0])*(c[1]-x)-(c[0]-g)*(a[1]-c[1]))/p;t.push(g,x,E,y,A,c[0],c[1],E,0,A,a[0],a[1],E,0,A)}),h.push({start:R,count:t.length/5-R,middle:[g,x,E]})});let v=e.createVertexArray(),T=e.createBuffer(),P=e.createTexture();e.bindVertexArray(v),e.bindBuffer(e.ARRAY_BUFFER,T),e.bufferData(e.ARRAY_BUFFER,new Float32Array(t),e.STATIC_DRAW),[[0,3,0],[1,1,12],[2,1,16]].forEach(([s,u,g])=>{e.enableVertexAttribArray(s),e.vertexAttribPointer(s,u,e.FLOAT,!1,20,g)}),e.bindVertexArray(null);let d=n.kind==="ink";e.bindTexture(e.TEXTURE_2D,P),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!d),e.texImage2D(e.TEXTURE_2D,0,d?e.R8:e.RGBA8,d?e.RED:e.RGBA,e.UNSIGNED_BYTE,n.source),e.generateMipmap(e.TEXTURE_2D);for(let[s,u]of[[e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE],[e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE],[e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR],[e.TEXTURE_MAG_FILTER,e.LINEAR]])e.texParameteri(e.TEXTURE_2D,s,u);return{plate:n,vao:v,vertices:T,texture:P,fans:h,count:t.length/5}}drop({vao:n,vertices:i,texture:e}){this.gl.deleteVertexArray(n),this.gl.deleteBuffer(i),this.gl.deleteTexture(e)}begin(n,i,e){let{gl:r,ground:t}=this;this.frames++,r.viewport(0,0,this.canvas.width,this.canvas.height),r.blendFunc(r.ONE,r.ZERO),r.useProgram(t.id),r.bindVertexArray(this.empty),r.uniform3fv(t.at.near,n),r.uniform3fv(t.at.off,i),r.uniform2f(t.at.light,e[0],1-e[1]),r.uniform2f(t.at.view,this.canvas.width,this.canvas.height),r.drawArrays(r.TRIANGLES,0,3)}draw(n,i,e,r){let{gl:t,film:h}=this,o=h.at;t.useProgram(h.id),t.uniform4fv(o.turn,i.turn),t.uniform2f(o.centre,i.x-this.wide/2,this.tall/2-i.y),t.uniform2f(o.view,this.wide,this.tall),t.uniform1f(o.lens,i.lens),t.uniform1f(o.dark,e?1:0),t.uniform1f(o.fade,i.fade),t.uniform2f(o.shore,i.top,i.bottom),t.uniform1f(o.ratio,this.ratio),t.uniform1f(o.tall,this.tall),r?t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA):e?t.blendFunc(t.ONE,t.ONE):t.blendFunc(t.ZERO,t.SRC_COLOR);for(let{plate:l,vao:f,texture:v,fans:T,count:P}of n){if(l.kind==="photo"!==r)continue;if(t.uniform1i(o.kind,l.kind==="ink"?0:l.kind==="film"?1:2),t.uniform4f(o.box,l.x,l.y,l.w,l.h),t.uniform3fv(o.ink,l.ink??[.045,.04,.075]),t.bindTexture(t.TEXTURE_2D,v),t.bindVertexArray(f),!r){t.drawArrays(t.TRIANGLES,0,P);continue}let[d,s,u,g]=i.turn,x=b=>2*(d*u-g*s)*b[0]+2*(s*u+g*d)*-b[1]+(1-2*(d*d+s*s))*b[2];for(let b of[...T].sort((E,A)=>x(E.middle)-x(A.middle)))t.drawArrays(t.TRIANGLES,b.start,b.count)}}};export{S as Space};
