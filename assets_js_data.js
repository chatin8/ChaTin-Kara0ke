/* ChaTin Karaoke — Mock data generator
   Generates SONG_LANGS array and SONGS map with 50+ placeholder songs per language.
   Each song has id, title, artist, language, genre, era, popularity, sampleLyrics (array lines).
*/

(function(global){
  const LANGS = [
    {code:'PH', label:'Filipino (OPM)', emoji:'🇵🇭'},
    {code:'US', label:'English', emoji:'🇺🇸'},
    {code:'KR', label:'Korean', emoji:'🇰🇷'},
    {code:'CN', label:'Chinese', emoji:'🇨🇳'},
    {code:'JP', label:'Japanese', emoji:'🇯🇵'},
    {code:'IN', label:'Indian', emoji:'🇮🇳'},
    {code:'TH', label:'Thai', emoji:'🇹🇭'},
    {code:'ID', label:'Indonesian', emoji:'🇮🇩'},
    {code:'MY', label:'Malay', emoji:'🇲🇾'},
    {code:'OT', label:'Other', emoji:'🌍'}
  ];

  const GENRES = ['Pop','Ballad','Rock','Folk','Classical','Dance'];
  const ERAS = ['Classic','90s','2000s','Modern'];

  // Utility to create simple mock romanization and translation
  function romanize(line, lang) {
    // Basic mock: reverse words or alter characters for demo
    if(!line) return '';
    return line.split('').reverse().join('').slice(0,80);
  }
  function translate(line){
    return "EN: " + line.split(' ').slice(0,6).join(' ') + '...';
  }

  const SONGS = {};
  const SONG_LIST = [];

  let globalId = 1000;
  LANGS.forEach(lang => {
    // create 55 demo songs per language
    for(let i=1;i<=55;i++){
      const id = `${lang.code}-${String(i).padStart(3,'0')}`;
      const title = `${lang.label.split(' ')[0]} Song ${i}`;
      const artist = `Artist ${Math.ceil(i/3)}`;
      const genre = GENRES[i % GENRES.length];
      const era = ERAS[i % ERAS.length];
      const popularity = Math.max(1, 100 - i); // demo popularity
      // sample lyrics: 12 lines
      const lines = [];
      for(let L=1; L<=12; L++){
        const orig = `${title} — lyric line ${L}`;
        lines.push({
          time: (L-1)*8, // mock seconds per line
          original: orig,
          roman: romanize(orig, lang.code),
          translation: translate(orig)
        });
      }
      const song = {
        id, title, artist, language: lang.code, langLabel: lang.label,
        genre, era, popularity, duration: 12*8,
        sampleLyrics: lines,
        createdAt: Date.now() - (i*86400*1000),
      };
      SONGS[id] = song;
      SONG_LIST.push(song);
    }
  });

  // Expose globally
  global.SONGS = SONGS;
  global.SONG_LIST = SONG_LIST;
  global.SONG_LANGS = LANGS;
  global.SONG_GENRES = GENRES;
  global.SONG_ERAS = ERAS;

  // Helper: find song by id
  global.getSongById = function(id){
    return global.SONGS[id] || null;
  };

})(window);