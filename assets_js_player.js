/* Videoke Player Demo
   - loads song by ?id=...
   - simulates countdown, plays a generated audio tone (via WebAudio) as instrument placeholder,
   - highlights lines in sync using time offsets in song.sampleLyrics
   - pronunciation toggle: show/hide romanization & translation
   - scoring demo: random score when song ends
*/
(function(){
  function $(s){return document.querySelector(s)}
  function getParam(k){const p=new URLSearchParams(location.search);return p.get(k)}

  let song = null;
  let audioCtx, oscillator, gainNode;
  let playTimer = null;
  let startTime = 0;
  let currentLineIndex = -1;

  function init(){
    const id = getParam('id') || location.hash.replace('#','') || null;
    if(id){
      song = window.getSongById(id);
    } else {
      // pick sample
      song = window.SONG_LIST[0];
    }
    if(!song) {
      $('#song-title').textContent = 'Song not found';
      return;
    }
    renderMeta();
    renderLyrics();
    attachControls();
  }

  function renderMeta(){
    $('#song-title').textContent = song.title;
    $('#song-artist').textContent = song.artist;
    $('#song-language').textContent = song.langLabel;
  }

  function renderLyrics(){
    const cont = $('#lyrics-content');
    cont.innerHTML = '';
    song.sampleLyrics.forEach((ln, idx) => {
      const p = document.createElement('p');
      p.dataset.idx = idx;
      p.dataset.time = ln.time;
      p.innerHTML = `<span class="orig">${escapeHtml(ln.original)}</span>
        <br/><span class="roman muted small" data-roman>${escapeHtml(ln.roman)}</span>
        <br/><span class="trans muted small" data-trans>${escapeHtml(ln.translation)}</span>`;
      cont.appendChild(p);
    });
    // apply toggles
    updatePronToggles();
  }

  function attachControls(){
    $('#btn-load-sample').addEventListener('click', ()=>location.reload());
    $('#btn-countdown').addEventListener('click', startCountdown);
    $('#btn-play').addEventListener('click', startPlayback);
    $('#btn-pause').addEventListener('click', stopPlayback);
    $('#toggle-roman').addEventListener('change', updatePronToggles);
    $('#toggle-translation').addEventListener('change', updatePronToggles);
    $('#toggle-pinyin').addEventListener('change', updatePronToggles);
    $('#btn-generate-score').addEventListener('click', generateScore);
    // Add to queue button behavior is handled by app.js when clicking + Queue on songs
  }

  function updatePronToggles(){
    const showRoman = $('#toggle-roman').checked;
    const showTrans = $('#toggle-translation').checked;
    const showPinyin = $('#toggle-pinyin').checked;
    document.querySelectorAll('[data-roman]').forEach(el=>el.style.display = showRoman ? 'inline' : 'none');
    document.querySelectorAll('[data-trans]').forEach(el=>el.style.display = showTrans ? 'inline' : 'none');
    // pinyin mock: if enabled, we append a small "pinyin" marker to roman lines for CN songs
    if(showPinyin){
      document.querySelectorAll('[data-roman]').forEach(el=>{
        if(el.dataset._padded) return;
        el.dataset._padded = true;
        el.innerHTML = el.innerHTML + ' <span class="muted">[pinyin]</span>';
      });
    } else {
      document.querySelectorAll('[data-roman]').forEach(el=>{
        if(el.dataset._padded) { el.innerHTML = el.innerHTML.replace(/\s*<span class="muted">\[pinyin\]<\/span>/,''); delete el.dataset._padded; }
      });
    }
  }

  function startCountdown(){
    const panel = document.createElement('div'); panel.className='panel countdown'; panel.innerHTML='<h3>Get ready</h3><div id="cd-number" style="font-size:48px">3</div>';
    document.body.appendChild(panel);
    let n=3;
    const iv = setInterval(()=>{ n--; const num = document.getElementById('cd-number'); if(num) num.textContent = n; if(n<=0){ clearInterval(iv); panel.remove(); startPlayback(); } }, 1000);
  }

  function startPlayback(){
    if(playTimer) return;
    // Use WebAudio to generate a backing tone sequence (placeholder instrumental)
    if(!audioCtx){
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      gainNode = audioCtx.createGain(); gainNode.gain.value = 0.08; gainNode.connect(audioCtx.destination);
    }
    playToneSequence();
    startTime = audioCtx.currentTime;
    currentLineIndex = -1;
    playTimer = setInterval(syncLyrics, 200);
  }

  function stopPlayback(){
    if(playTimer){ clearInterval(playTimer); playTimer=null; }
    if(oscillator){ try{ oscillator.stop(); }catch(e){} oscillator=null; }
    if(audioCtx) { /* keep context for next play */ }
  }

  function playToneSequence(){
    // schedule a simple chord/arpeggio for the song.duration
    const total = song.duration || 60;
    const now = audioCtx.currentTime;
    for(let i=0;i<Math.ceil(total/2);i++){
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      g.gain.value = 0.04;
      osc.connect(g); g.connect(audioCtx.destination);
      osc.type = i%2===0 ? 'sine' : 'triangle';
      const freq = 220 + ((i%7)*30);
      osc.frequency.setValueAtTime(freq, now + i*2);
      osc.start(now + i*2);
      osc.stop(now + i*2 + 1.6);
    }
  }

  function syncLyrics(){
    const elapsed = audioCtx.currentTime - startTime;
    // find current line
    const lines = song.sampleLyrics;
    let idx = lines.length - 1;
    for(let i=0;i<lines.length;i++){
      if(elapsed < lines[i].time + 4) { idx = i; break; }
    }
    if(idx !== currentLineIndex){
      highlightLine(idx);
      currentLineIndex = idx;
    }
    // end
    if(elapsed > song.duration + 1){
      stopPlayback();
      generateScore();
    }
  }

  function highlightLine(idx){
    document.querySelectorAll('#lyrics-content p').forEach(p => p.classList.remove('current'));
    const p = document.querySelector(`#lyrics-content p[data-idx="${idx}"]`);
    if(p){
      p.classList.add('current');
      // scroll into view
      p.scrollIntoView({behavior:'smooth',block:'center'});
    }
  }

  function generateScore(){
    const base = Math.floor(Math.random()*40) + 60;
    const combo = Math.floor(Math.random()*100);
    const score = base + Math.floor(combo/5);
    $('#score-box').textContent = score + ' pts';
    // show confetti-like flash (demo)
    const flash = document.createElement('div'); flash.style.position='fixed'; flash.style.left='0';flash.style.top='0';flash.style.width='100%';flash.style.height='100%';flash.style.pointerEvents='none';flash.style.background='radial-gradient(circle at 30% 20%, rgba(155,89,255,0.08), transparent 15%), radial-gradient(circle at 70% 80%, rgba(255,73,179,0.06), transparent 20%)'; document.body.appendChild(flash);
    setTimeout(()=>flash.remove(),800);
  }

  function escapeHtml(s){ return (s+'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') }

  document.addEventListener('DOMContentLoaded', init);
})();