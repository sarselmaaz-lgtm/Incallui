/* iCall Web UI JS with animated WebGL background */

(function(){
  // WebGL background
  const canvas = document.getElementById('bg');
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if(gl){
    function resize(){ const dpr = window.devicePixelRatio || 1; canvas.width = Math.floor(innerWidth * dpr); canvas.height = Math.floor(innerHeight * dpr); gl.viewport(0,0,canvas.width,canvas.height); }
    window.addEventListener('resize', resize); resize();
    const vs = 'attribute vec2 a; void main(){ gl_Position = vec4(a,0.0,1.0); }';
    const fs = 'precision mediump float; uniform vec2 u; uniform float t; void main(){ vec2 p = (gl_FragCoord.xy - 0.5*u)/u.y; float r = length(p); float v = 0.5 + 0.5*sin(4.0*r - t) * exp(-r*1.6); vec3 c1 = vec3(7.0/255.0,18.0/255.0,36.0/255.0); vec3 c2 = vec3(10.0/255.0,132.0/255.0,255.0/255.0); vec3 col = mix(c1, c2, v); float grain = fract(sin(dot(p.xy ,vec2(12.9898,78.233))) * 43758.5453); col += (grain-0.5)*0.02; gl_FragColor = vec4(col, 1.0); }';
    function compile(src,type){ const s = gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); return s; }
    const prog = gl.createProgram(); gl.attachShader(prog, compile(vs, gl.VERTEX_SHADER)); gl.attachShader(prog, compile(fs, gl.FRAGMENT_SHADER)); gl.linkProgram(prog); gl.useProgram(prog);
    const aLoc = gl.getAttribLocation(prog,'a'); const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(aLoc); gl.vertexAttribPointer(aLoc,2,gl.FLOAT,false,0,0);
    const uLoc = gl.getUniformLocation(prog,'u'); const tLoc = gl.getUniformLocation(prog,'t');
    let start = performance.now();
    function frame(now){ const t = (now - start) / 1000; gl.uniform2f(uLoc, canvas.width, canvas.height); gl.uniform1f(tLoc, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); requestAnimationFrame(frame); }
    requestAnimationFrame(frame);
  }
})();

// UI logic
const keys = [['1',''],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ'],['*',''],['0','+'],['#','']];
const keypad = document.getElementById('keypad');
const numberEl = document.getElementById('number');
const statusEl = document.getElementById('status');
const callBtn = document.getElementById('callBtn');
const recBtn = document.getElementById('recBtn');
const downloadLink = document.getElementById('downloadLink');

let number = '';
let mediaRecorder = null;
let chunks = [];
let recording = false;

function createKey(k){
  const btn = document.createElement('button');
  btn.className = 'key';
  btn.innerHTML = `<div>${k[0]}</div><div class="sub">${k[1]||''}</div>`;
  btn.addEventListener('click', ()=> {
    number += k[0];
    update();
    btn.style.transform = 'scale(.96)';
    setTimeout(()=> btn.style.transform = '', 90);
    const tone = document.getElementById('toneToggle') && document.getElementById('toneToggle').checked;
    const vib = document.getElementById('vibToggle') && document.getElementById('vibToggle').checked;
    if(tone) playTone();
    if(vib) navigator.vibrate && navigator.vibrate(20);
  });
  return btn;
}
keys.forEach(k=> keypad.appendChild(createKey(k)));
function update(){ numberEl.textContent = number || ''; statusEl.textContent = number ? 'Ready to call' : 'Enter number'; }
update();

// demo recents & contacts
const recentsList = document.getElementById('recentsList');
const contactsList = document.getElementById('contactsList');
for(let i=0;i<6;i++){
  const c = document.createElement('div'); c.className='card'; c.innerHTML = `<div class="left"><div class="avatar">${String.fromCharCode(65+i)}</div><div><div class="name">Contact ${i+1}</div><div class="small">Mobile</div></div></div><div class="small">2:1${i} PM</div>`;
  recentsList.appendChild(c);
  const cc = c.cloneNode(true); contactsList.appendChild(cc);
}

// call action
callBtn.addEventListener('click', ()=> {
  if(!number){ statusEl.textContent = 'Enter number'; return; }
  window.location.href = 'tel:' + number;
  statusEl.textContent = 'Dialing ' + number;
});

// recording (mic) visible
recBtn.addEventListener('click', async ()=>{
  if(recording){
    mediaRecorder.stop();
    return;
  }
  try{
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    chunks = [];
    mediaRecorder.ondataavailable = e=> { if(e.data && e.data.size) chunks.push(e.data); };
    mediaRecorder.onstop = ()=> {
      const blob = new Blob(chunks, { type: 'audio/webm' });
      const url = URL.createObjectURL(blob);
      downloadLink.href = url;
      downloadLink.style.display = 'inline-block';
      downloadLink.textContent = 'Download recording';
      stream.getTracks().forEach(t=>t.stop());
    };
    mediaRecorder.start();
    recording = true;
    recBtn.classList.add('recording');
    document.getElementById('recText').textContent = 'Recording';
    statusEl.textContent = 'Recording (mic) — visible';
  }catch(err){
    alert('Microphone access denied or not available.');
    console.error(err);
  }
});

// settings logic
const autoRecord = document.getElementById('autoRecord');
const themeSelect = document.getElementById('themeSelect');
const toneToggle = document.getElementById('toneToggle');
const vibToggle = document.getElementById('vibToggle');

function applySettings(){
  if(autoRecord) autoRecord.checked = localStorage.getItem('icall_auto') === '1';
  const theme = localStorage.getItem('icall_theme') || 'dark';
  themeSelect.value = theme;
  document.documentElement.classList.toggle('light', theme === 'light');
  if(toneToggle) toneToggle.checked = localStorage.getItem('icall_tone') === '1';
  if(vibToggle) vibToggle.checked = localStorage.getItem('icall_vib') === '1';
}
applySettings();

themeSelect.addEventListener('change', ()=> { localStorage.setItem('icall_theme', themeSelect.value); applySettings(); });
if(autoRecord) autoRecord.addEventListener('change', ()=> { localStorage.setItem('icall_auto', autoRecord.checked ? '1' : '0'); });

// tabs
document.querySelectorAll('.tab').forEach(b=> b.addEventListener('click', ()=> {
  document.querySelectorAll('.tab').forEach(x=> x.classList.remove('active'));
  document.querySelectorAll('.tabpane').forEach(p=> p.classList.remove('active'));
  b.classList.add('active');
  document.getElementById(b.dataset.tab).classList.add('active');
}));

// modal
const settingsModal = document.getElementById('settingsModal');
document.getElementById('openSettings').addEventListener('click', ()=> settingsModal.setAttribute('aria-hidden','false'));
document.getElementById('m_close').addEventListener('click', ()=> settingsModal.setAttribute('aria-hidden','true'));
document.getElementById('m_save').addEventListener('click', ()=> {
  localStorage.setItem('icall_auto', document.getElementById('m_autoRecord').checked ? '1' : '0');
  localStorage.setItem('icall_theme', document.getElementById('m_theme').value);
  applySettings();
  settingsModal.setAttribute('aria-hidden','true');
});

// tone beep
function playTone(){ try{ const ctx = new (window.AudioContext||window.webkitAudioContext)(); const o = ctx.createOscillator(); const g = ctx.createGain(); o.connect(g); g.connect(ctx.destination); o.frequency.value = 600; g.gain.value = 0.05; o.start(); setTimeout(()=>{ o.stop(); ctx.close(); },80); }catch(e){} }

// backspace support
document.addEventListener('keydown',(e)=> { if(e.key === 'Backspace'){ number = number.slice(0,-1); update(); } });

