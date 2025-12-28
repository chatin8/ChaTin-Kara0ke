/* ChaTin Karaoke — App UI (search, filters, queue, favorites, playlists, auth demo) */

(function(){
  // Local storage keys
  const LS = {
    FAVS: 'chatin8_favs',
    PLAYLISTS: 'chatin8_playlists',
    QUEUE: 'chatin8_queue',
    JWT: 'chatin8_jwt',
    THEME: 'chatin8_theme',
    PREFS: 'chatin8_prefs'
  };

  // Simple helpers
  function $(s,root=document){return root.querySelector(s)}
  function $all(s,root=document){return Array.from(root.querySelectorAll(s))}
  function save(key,val){localStorage.setItem(key, JSON.stringify(val))}
  function load(key,def){try{return JSON.parse(localStorage.getItem(key))||def}catch(e){return def}}

  // Globals
  const favs = load(LS.FAVS, []);
  let queue = load(LS.QUEUE, []);
  const playlists = load(LS.PLAYLISTS, {});
  let jwt = load(LS.JWT, null);

  // Theme toggle
  const themeToggle = $('#toggle-theme');
  if(themeToggle){
    themeToggle.addEventListener('click', () => {
      document.body.classList.toggle('theme-dark');
      document.body.classList.toggle('theme-light');
      save(LS.THEME, document.body.classList.contains('theme-light') ? 'light' : 'dark');
    });
  }

  // Initialize UI on pages that have lists
  document.addEventListener('DOMContentLoaded', () => {
    // populate language filters
    const langSelect = $('#filter-language');
    const reqLang = $('#req-lang');
    const langShort = $('#lang-shortcuts');
    if(langSelect){
      const optAll = document.createElement('option'); optAll.value=''; optAll.textContent='All'; langSelect.appendChild(optAll);
      window.SONG_LANGS.forEach(l=>{
        const opt = document.createElement('option'); opt.value = l.code; opt.textContent = l.label; langSelect.appendChild(opt);
      });
    }
    if(reqLang){
      window.SONG_LANGS.forEach(l=>{
        const opt = document.createElement('option'); opt.value = l.code; opt.textContent = l.label; reqLang.appendChild(opt);
      });
    }
    if(langShort){
      window.SONG_LANGS.forEach(l=>{
        const a = document.createElement('a'); a.href='#lang-'+l.code; a.textContent=l.emoji + ' ' + l.code; a.addEventListener('click', (e)=>{e.preventDefault(); filterByLang(l.code)});
        langShort.appendChild(a);
      });
    }

    // render trending sample
    const trendingList = $('#trending-list');
    if(trendingList){
      const top = window.SONG_LIST.slice(0,6);
      top.forEach(s=>{
        const li = document.createElement('li');
        li.innerHTML = `<a href="player.html?id=${s.id}">${s.title}</a> <span class="muted">by ${s.artist}</span>`;
        trendingList.appendChild(li);
      });
    }

    // Render library list if present
    if($('#library-list')) renderLibrary();

    // Favorites page
    if($('#favorites-list')) renderFavorites();

    // Playlists load
    if($('#playlists-list')){
      renderPlaylists();
      $('#create-playlist').addEventListener('click', ()=>{
        const name = $('#playlist-name').value.trim();
        if(!name) return alert('Enter a playlist name');
        playlists[name] = playlists[name] || [];
        save(LS.PLAYLISTS, playlists);
        renderPlaylists();
      });
    }

    // Queue panel
    const queueBtn = $('#btn-open-queue') || $('#btn-open-queue-header');
    if(queueBtn){
      queueBtn.addEventListener('click', toggleQueuePanel);
      updateQueueCount();
    }

    // Random song button
    const btnRand = $('#btn-random');
    if(btnRand) btnRand.addEventListener('click', ()=>{ const s = window.SONG_LIST[Math.floor(Math.random()*window.SONG_LIST.length)]; location.href='player.html?id='+s.id});

    // Search debounce
    const search = $('#search');
    if(search){
      let t;
      search.addEventListener('input', ()=>{ clearTimeout(t); t=setTimeout(()=>renderLibrary(),250) });
    }

    // Reset filters
    const btnReset = $('#btn-reset-filters');
    if(btnReset) btnReset.addEventListener('click', ()=>{ $('#search').value=''; $('#filter-language').value=''; $('#filter-genre').value=''; renderLibrary() });

    // Open favorites from header
    const btnFavs = $('#btn-open-favs');
    if(btnFavs) btnFavs.addEventListener('click', ()=>location.href='favorites.html');

    // login mock
    const btnLogin = $('#btn-login');
    if(btnLogin){
      btnLogin.addEventListener('click', ()=>mockLogin());
    }

    // handle song cards click via event delegation
    document.body.addEventListener('click', (e)=>{
      const el = e.target.closest && e.target.closest('.btn-add-queue');
      if(el){
        const id = el.dataset.id; addToQueue(id);
      }
      const fav = e.target.closest && e.target.closest('.btn-fav');
      if(fav){
        const id = fav.dataset.id; toggleFav(id); renderLibrary(); updateQueueCount();
      }
      const play = e.target.closest && e.target.closest('.btn-play-song');
      if(play){
        const id = play.dataset.id; location.href = 'player.html?id='+id;
      }
    });

    // Queue actions
    const clearQ = $('#clear-queue'); if(clearQ) clearQ.addEventListener('click', ()=>{queue=[]; save(LS.QUEUE, queue); renderQueue(); updateQueueCount()});
    const playNext = $('#play-next'); if(playNext) playNext.addEventListener('click', ()=>{ if(queue.length){ location.href='player.html?id='+queue.shift(); save(LS.QUEUE, queue); renderQueue(); updateQueueCount(); } else alert('Queue empty')})

    // Page-specific: if player page present, init player controls are in player.js
    // Hash deep linking for language shortcuts
    if(location.hash && location.hash.startsWith('#lang-')) {
      const code = location.hash.split('-')[1];
      if($('#filter-language')) { $('#filter-language').value = code; renderLibrary(); }
    }
  });

  // Render library list according to filters
  function renderLibrary(){
    const listEl = $('#library-list');
    if(!listEl) return;
    listEl.innerHTML = '';
    const q = ($('#search') ? $('#search').value.trim().toLowerCase() : '');
    const lang = ($('#filter-language') ? $('#filter-language').value : '');
    const genre = ($('#filter-genre') ? $('#filter-genre').value : '');
    const era = ($('#filter-era') ? $('#filter-era').value : '');
    let results = window.SONG_LIST.slice();
    if(q) results = results.filter(s => (s.title + ' ' + s.artist).toLowerCase().includes(q));
    if(lang) results = results.filter(s => s.language === lang);
    if(genre) results = results.filter(s => s.genre === genre);
    if(era) results = results.filter(s => s.era === era);
    // sort by title
    results.sort((a,b)=>a.title.localeCompare(b.title));

    // pagination simple: show up to 60 items
    results.slice(0,200).forEach(s => {
      const card = document.createElement('div'); card.className='song-card';
      card.innerHTML = `<h4>${s.title}</h4>
        <div class="song-meta">${s.artist} • ${s.langLabel} • ${s.genre}</div>
        <div class="song-actions">
          <button class="btn tiny btn-play-song" data-id="${s.id}">Play</button>
          <button class="btn tiny btn-add-queue" data-id="${s.id}">+ Queue</button>
          <button class="btn tiny btn-fav" data-id="${s.id}">${favs.includes(s.id)?'♥':'♡'}</button>
        </div>`;
      listEl.appendChild(card);
    });
  }

  // Favorites
  function toggleFav(id){
    const idx = favs.indexOf(id);
    if(idx>=0) favs.splice(idx,1); else favs.push(id);
    save(LS.FAVS, favs);
    renderFavorites();
  }
  function renderFavorites(){
    const el = $('#favorites-list');
    if(!el) return;
    el.innerHTML = '';
    if(!favs.length){ el.innerHTML='<p class="muted">No favorites yet. Click the ♡ on any song.</p>'; return; }
    favs.forEach(id => {
      const s = window.getSongById(id);
      if(!s) return;
      const card = document.createElement('div'); card.className='song-card';
      card.innerHTML = `<h4>${s.title}</h4><div class="song-meta">${s.artist} • ${s.langLabel}</div>
        <div class="song-actions"><button class="btn tiny btn-play-song" data-id="${s.id}">Play</button><button class="btn tiny btn-add-queue" data-id="${s.id}">+ Queue</button></div>`;
      el.appendChild(card);
    });
  }

  // Queue management
  function addToQueue(id){
    queue.push(id); save(LS.QUEUE, queue); renderQueue(); updateQueueCount();
  }
  function renderQueue(){
    const qlist = $('#queue-list');
    const mini = $('#mini-queue');
    if(qlist) {
      qlist.innerHTML = '';
      queue.forEach((id,idx) => {
        const s = window.getSongById(id);
        if(!s) return;
        const li = document.createElement('li');
        li.innerHTML = `<strong>${s.title}</strong> <span class="muted">${s.artist}</span> <button class="btn tiny" data-idx="${idx}">Remove</button>`;
        qlist.appendChild(li);
      });
    }
    if(mini){
      mini.innerHTML = '';
      queue.slice(0,5).forEach(id => {
        const s = window.getSongById(id);
        const li = document.createElement('li');
        li.innerHTML = `${s.title} <span class="muted">by ${s.artist}</span>`;
        mini.appendChild(li);
      });
    }
  }
  function updateQueueCount(){
    const btn = $('#btn-open-queue') || $('#btn-open-queue-header');
    if(btn) btn.textContent = `Queue (${queue.length})`;
  }
  function toggleQueuePanel(){
    const panel = document.getElementById('queue-panel');
    if(!panel) return;
    panel.classList.toggle('hidden');
    renderQueue();
  }

  // Playlists
  function renderPlaylists(){
    const container = $('#playlists-list');
    if(!container) return;
    container.innerHTML = '';
    for(const [name, ids] of Object.entries(playlists)){
      const div = document.createElement('div'); div.className='panel';
      div.innerHTML = `<h4>${name} <small class="muted">(${ids.length})</small></h4><div id="pl-${name}"></div>
        <div class="panel-actions"><button class="btn tiny" data-name="${name}" data-action="play">Play</button> <button class="btn tiny" data-name="${name}" data-action="delete">Delete</button></div>`;
      container.appendChild(div);
    }
    container.addEventListener('click', (e)=>{
      const btn = e.target.closest('button');
      if(!btn) return;
      const name = btn.dataset.name;
      const action = btn.dataset.action;
      if(action === 'delete'){ delete playlists[name]; save(LS.PLAYLISTS, playlists); renderPlaylists(); return; }
      if(action === 'play'){ const ids = playlists[name]; if(ids && ids.length) { location.href = 'player.html?id='+ids[0]; } else alert('Empty playlist'); }
    });
  }

  // Mock login: creates a fake JWT token and stores in localStorage
  function mockLogin(){
    const email = prompt('Enter mock email (demo):');
    if(!email) return;
    jwt = { token: 'demo-jwt-'+btoa(email), email, preferences:{pronunciation:true} };
    save(LS.JWT, jwt);
    alert('Logged in (demo) as ' + email);
  }

  // Expose some functions globally for player page or dev
  window.ChaTinApp = {
    addToQueue, toggleFav, getQueue: ()=>queue, saveState: ()=>{save(LS.QUEUE, queue); save(LS.FAVS,favs); save(LS.PLAYLISTS,playlists);}
  };

})();