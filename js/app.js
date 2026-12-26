/* AISAR Speak - Main Application */
const APP = {
  version: '1.0.0',
  currentPage: 'home',
  recognition: null,
  synth: window.speechSynthesis,
  mediaRecorder: null,
  audioChunks: [],
  currentPage: 'home',
  
  // Storage keys
  KEYS: {
    PROGRESS: 'aisar_progress',
    VOCAB: 'aisar_vocab',
    SETTINGS: 'aisar_settings',
    STREAK: 'aisar_streak',
    LAST_VISIT: 'aisar_last_visit'
  },

  // Lessons data
  LESSONS: [
    {id:1,title:'Greetings & Introductions',level:'Pemula',desc:'Belajar menyapa dan memperkenalkan diri',emoji:'👋',phrases:['Hello, my name is...','Nice to meet you!','How are you?','Good morning!','What is your name?']},
    {id:2,title:'Daily Activities',level:'Pemula',desc:'Menceritakan kegiatan sehari-hari',emoji:'🌅',phrases:['I wake up at...','I eat breakfast...','I go to work...','I study English...','I sleep at...']},
    {id:3,title:'Shopping & Ordering',level:'Pemula',desc:'Berbelanja dan memesan makanan',emoji:'🛒',phrases:['How much is this?','I would like to order...','Can I have the menu?','Do you accept cards?','Thank you, that is all.']},
    {id:4,title:'Travel & Directions',level:'Menengah',desc:'Bertanya arah dan perjalanan',emoji:'✈️',phrases:['Excuse me, where is the station?','How do I get to...?','Is it far from here?','Can you show me on the map?','Turn left at the corner.']},
    {id:5,title:'Work & Office',level:'Menengah',desc:'Bahasa Inggris di tempat kerja',emoji:'💼',phrases:['I have a meeting at...','Could you send me the report?','Let us schedule a call.','I will handle that task.','Good job on the presentation!']},
    {id:6,title:'Opinions & Discussions',level:'Mahir',desc:'Menyampaikan pendapat dan berdiskusi',emoji:'💬',phrases:['In my opinion...','I agree with you because...','On the other hand...','That is an interesting point.','I would argue that...']},
    {id:7,title:'Story Telling',level:'Mahir',desc:'Bercerita pengalamannya',emoji:'📖',phrases:['Let me tell you about...','One day, I was...','Suddenly...','After that...','In the end...']},
    {id:8,title:'Debate & Persuasion',level:'Mahir',desc:'Berdebat dan meyakinkan orang lain',emoji:'⚡',phrases:['I firmly believe that...','The evidence shows that...','Consider this perspective...','It is clear that...','Therefore, I suggest...']}
  ],

  // Common mistakes with Indonesian explanations
  MISTAKES: [
    {pattern:/i is\b/gi,correct:'I am',explanation:'Gunakan "I am" bukan "I is". "Is" digunakan untuk he/she/it.'},
    {pattern:/he are\b/gi,correct:'he is',explanation:'Gunakan "he is" bukan "he are". "Are" digunakan untuk you/we/they.'},
    {pattern:/she are\b/gi,correct:'she is',explanation:'Gunakan "she is" bukan "she are".'},
    {pattern:/they was\b/gi,correct:'they were',explanation:'Gunakan "they were" untuk past tense jamak.'},
    {pattern:/i am agree\b/gi,correct:'I agree',explanation:'"Agree" sudah berupa verb, tidak perlu "am".'},
    {pattern:/very much like\b/gi,correct:'like very much',explanation:'Urutan kata: "I like it very much" bukan "very much like".'},
    {pattern:/don t have\b/gi,correct:"don't have",explanation:'Gunakan apostrof: "don\'t" bukan "do not" (informal).'},
    {pattern:/can to\b/gi,correct:'can',explanation:'Setelah "can" tidak perlu "to". Contoh: "I can swim" bukan "I can to swim".'},
    {pattern:/peoples\b/gi,correct:'people',explanation:'"People" sudah jamak. "Peoples" hanya untuk berbagai kelompok etnis.'},
    {pattern:/informations\b/gi,correct:'information',explanation:'"Information" adalah uncountable noun, tidak ada bentuk jamak.'}
  ],

  // Fill in the JSONP data
  init(){
    this.loadProgress();
    this.loadVocab();
    this.checkStreak();
    this.registerSW();
    this.setupNav();
    this.setupSpeech();
    this.setupInstall();
    this.renderPage('home');
    this.updateStats();
  },

  // Navigation
  setupNav(){
    document.querySelectorAll('.nav-item').forEach(item=>{
      item.addEventListener('click',e=>{
        e.preventDefault();
        const page = item.dataset.page;
        this.navigateTo(page);
      });
    });
  },

  navigateTo(page){
    document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
    const target = document.getElementById('page-'+page);
    if(target) target.classList.add('active');
    const navItem = document.querySelector(`.nav-item[data-page="${page}"]`);
    if(navItem) navItem.classList.add('active');
    this.currentPage = page;
    this.renderPage(page);
    window.scrollTo(0,0);
  },

  renderPage(page){
    switch(page){
      case 'home': this.renderHome(); break;
      case 'learn': this.renderLearn(); break;
      case 'speak': this.renderSpeak(); break;
      case 'progress': this.renderProgress(); break;
      case 'profile': this.renderProfile(); break;
    }
  },

  // Home Page
  renderHome(){
    const container = document.getElementById('home-content');
    if(!container) return;
    const progress = this.getProgress();
    const streak = progress.streak || 0;
    const totalLessons = this.LESSONS.length;
    const completed = progress.completedLessons ? progress.completedLessons.length : 0;
    const vocabCount = Object.keys(this.getVocab()).length;
    
    container.innerHTML = `
      ${this.getInstallBanner()}
      ${this.getStreakCard(streak)}
      ${this.getDashboardStats(completed, totalLessons, vocabCount)}
      ${this.getQuickActions()}
      ${this.getRecentLessons()}
    `;
    this.bindHomeEvents();
  },

  getInstallBanner(){
    if(this.deferredPrompt) {
      return `
        <div class="install-banner" id="install-banner">
          <i class="bi bi-download me-2"></i>
          <div class="flex-grow-1">
            <strong>Instal AISAR Speak</strong>
            <small class="d-block">Akses lebih cepat, gunakan offline</small>
          </div>
          <button class="btn btn-sm" id="install-btn">Instal</button>
        </div>`;
    }
    return `
      <div class="alert alert-info mb-3" role="alert">
        <i class="bi bi-info-circle me-2"></i>
        <small><strong>Tip Instalasi:</strong> Klik ikon install di address bar browser untuk menginstal aplikasi ini sebagai PWA di perangkat Anda.</small>
      </div>`;
  },

  getStreakCard(streak){
    return `
      <div class="card mb-3">
        <div class="card-body d-flex align-items-center">
          <span class="streak-flame me-3">${streak > 0 ? '🔥' : '💤'}</span>
          <div>
            <h6 class="mb-0">Streak Belajar</h6>
            <small class="text-muted">${streak > 0 ? streak + ' hari berturut-turut!' : 'Mulai hari ini dan bangun streak!'}</small>
          </div>
        </div>
      </div>`;
  },

  getDashboardStats(completed, total, vocab){
    return `
      <div class="row g-3 mb-3">
        <div class="col-4">
          <div class="card stat-card">
            <div class="stat-value">${completed}</div>
            <div class="stat-label">Pelajaran</div>
          </div>
        </div>
        <div class="col-4">
          <div class="card stat-card">
            <div class="stat-value">${vocab}</div>
            <div class="stat-label">Kata Disimpan</div>
          </div>
        </div>
        <div class="col-4">
          <div class="card stat-card">
            <div class="stat-value">${total}</div>
            <div class="stat-label">Total Materi</div>
          </div>
        </div>
      </div>`;
  },

  getQuickActions(){
    return `
      <div class="d-grid gap-2 mb-3">
        <button class="btn btn-primary" onclick="APP.navigateTo('speak')">
          <i class="bi bi-mic me-2"></i>Mulai Latihan Berbicara
        </button>
        <button class="btn btn-outline-primary" onclick="APP.navigateTo('learn')">
          <i class="bi bi-book me-2"></i>Lihat Semua Pelajaran
        </button>
      </div>`;
  },

  getRecentLessons(){
    const progress = this.getProgress();
    const recent = this.LESSONS.slice(0,3);
    let html = '<h6 class="mb-3">Pelajaran Populer</h6>';
    recent.forEach(l=>{
      const done = progress.completedLessons && progress.completedLessons.includes(l.id);
      html += `
        <div class="card lesson-card" onclick="APP.openLesson(${l.id})">
          <div class="card-body py-3">
            <div class="d-flex align-items-center">
              <span class="me-3" style="font-size:1.5rem">${l.emoji}</span>
              <div class="flex-grow-1">
                <h6 class="mb-1">${l.title}</h6>
                <small class="text-muted">${l.desc}</small>
              </div>
              ${done ? '<span class="badge bg-success">✓</span>' : '<span class="badge bg-secondary">Baru</span>'}
            </div>
          </div>
        </div>`;
    });
    return html;
  },

  bindHomeEvents(){
    const installBtn = document.getElementById('install-btn');
    if(installBtn) installBtn.addEventListener('click',()=>this.promptInstall());
  },

  // Learn Page
  renderLearn(){
    const container = document.getElementById('learn-content');
    if(!container) return;
    const progress = this.getProgress();
    let html = '<h5 class="mb-3">📚 Daftar Pelajaran</h5>';
    
    const levels = ['Pemula','Menengah','Mahir'];
    levels.forEach(level=>{
      const lessons = this.LESSONS.filter(l=>l.level===level);
      html += `<h6 class="mt-3 mb-2 text-muted">${level === 'Pemula' ? '🟢' : level === 'Menengah' ? '🟡' : '🔴'} ${level}</h6>`;
      lessons.forEach(l=>{
        const done = progress.completedLessons && progress.completedLessons.includes(l.id);
        html += `
          <div class="card lesson-card" onclick="APP.openLesson(${l.id})">
            <div class="card-body py-3">
              <div class="d-flex align-items-center">
                <span class="me-3" style="font-size:1.5rem">${l.emoji}</span>
                <div class="flex-grow-1">
                  <h6 class="mb-1">${l.title}</h6>
                  <small class="text-muted">${l.desc}</small>
                </div>
                ${done ? '<i class="bi bi-check-circle-fill text-success"></i>' : '<i class="bi bi-circle text-muted"></i>'}
              </div>
            </div>
          </div>`;
      });
    });
    container.innerHTML = html;
  },

  openLesson(id){
    const lesson = this.LESSONS.find(l=>l.id===id);
    if(!lesson) return;
    this.currentLesson = lesson;
    this.navigateTo('speak');
    setTimeout(()=>this.renderSpeakForLesson(lesson), 100);
  },

  // Speak Page
  renderSpeak(){
    const container = document.getElementById('speak-content');
    if(!container) return;
    const lesson = this.currentLesson || this.LESSONS[0];
    this.renderSpeakForLesson(lesson);
  },

  renderSpeakForLesson(lesson){
    const container = document.getElementById('speak-content');
    if(!container) return;
    const speechSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    const synthSupported = 'speechSynthesis' in window;
    
    let html = `
      <div class="speak-area">
        <h5 class="mb-1">${lesson.emoji} ${lesson.title}</h5>
        <small>${lesson.desc}</small>
        <div class="mt-3">
          <button class="mic-btn ${this.isRecording ? 'recording' : ''}" id="mic-btn" onclick="APP.toggleRecording()">
            <i class="bi bi-mic-fill"></i>
          </button>
          <p class="mt-2 mb-0" style="font-size:.85rem">
            ${this.isRecording ? '🔴 Merekam... Klik untuk berhenti' : 'Klik mikrofon untuk mulai berbicara'}
          </p>
        </div>
      </div>
      <div class="card mb-3">
        <div class="card-body">
          <h6>💡 Frasa Kunci:</h6>
          <div class="mt-2">
            ${lesson.phrases.map(p=>`
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span>&ldquo;${p}&rdquo;</span>
                <button class="speaker-btn" onclick="APP.speak('</span>${p.replace(/'/g,"\\'")}</span>')" title="Dengar">
                  <i class="bi bi-volume-up-fill"></i>
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>`;

    if(!speechSupported){
      html += `
        <div class="alert alert-warning">
          <i class="bi bi-exclamation-triangle me-2"></i>
          <small>Browser Anda tidak mendukung Speech Recognition. Gunakan Chrome, Edge, atau Safari untuk fitur terbaik.</small>
        </div>`;
    }

    html += `
      <div id="transcript-area" class="transcript-box" style="display:none">
        <strong>📝 Teks yang Anda ucapkan:</strong>
        <div id="transcript-text" class="mt-1"></div>
      </div>
      <div id="feedback-area" class="mt-3"></div>
      <div class="card mt-3">
        <div class="card-body">
          <div class="d-flex gap-2">
            <button class="btn btn-success flex-fill" onclick="APP.completeLesson(${lesson.id})">
              <i class="bi bi-check-lg me-1"></i>Selesai
            </button>
            <button class="btn btn-outline-secondary" onclick="APP.speak('Hello! This is AISAR Speak. Let us practice English together!')">
              <i class="bi bi-volume-up"></i> Contoh
            </button>
          </div>
        </div>
      </div>
      ${this.getTutorHandoff()}`;

    container.innerHTML = html;
  },

  // Speech Recognition
  setupSpeech(){
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(SpeechRecognition){
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.lang = 'en-US';
      this.isRecording = false;
      
      this.recognition.onresult = (e)=>{
        let final = '';
        let interim = '';
        for(let i=e.resultIndex; i<e.results.length; i++){
          if(e.results[i].isFinal) final += e.results[i][0].transcript;
          else interim += e.results[i][0].transcript;
        }
        const area = document.getElementById('transcript-area');
        const text = document.getElementById('transcript-text');
        if(area) area.style.display = 'block';
        if(text) text.innerHTML = final + '<span class="interim">' + interim + '</span>';
        if(final) this.analyzeSpeech(final);
      };
      
      this.recognition.onerror = (e)=>{
        console.error('Speech recognition error:', e.error);
        if(e.error === 'not-allowed'){
          this.showToast('Izinkan akses mikrofon untuk latihan berbicara.', 'warning');
        }
      };
      
      this.recognition.onend = ()=>{
        this.isRecording = false;
        const btn = document.getElementById('mic-btn');
        if(btn) btn.classList.remove('recording');
      };
    }
  },

  toggleRecording(){
    if(!this.recognition){
      this.showToast('Speech Recognition tidak tersedia di browser ini.', 'warning');
      return;
    }
    if(this.isRecording){
      this.recognition.stop();
      this.isRecording = false;
    } else {
      this.recognition.start();
      this.isRecording = true;
    }
  },

  analyzeSpeech(text){
    const feedback = [];
    const lower = text.toLowerCase();
    
    // Check for common mistakes
    this.MISTAKES.forEach(m=>{
      if(m.pattern.test(text)){
        feedback.push({type:'error', message:`❌ ${m.pattern.source.replace(/\\\\/g,'')} → ✅ ${m.correct}`, explanation: m.explanation});
      }
    });
    
    // Word count check
    const words = lower.split(/\s+/).filter(w=>w.length>0);
    if(words.length < 3){
      feedback.push({type:'warning', message:'⚠️ Coba ucapkan kalimat yang lebih panjang.', explanation:'Latihan mengucapkan kalimat lengkap membantu meningkatkan kelancaran.'});
    }
    
    // Check if English
    const englishWords = words.filter(w=>/^[a-z]+$/.test(w));
    if(englishWords.length / words.length < 0.5 && words.length > 2){
      feedback.push({type:'warning', message:'⚠️似乎是 Indonesian words detected.', explanation:'Coba gunakan bahasa Inggris untuk latihan terbaik.'});
    }
    
    if(feedback.length === 0){
      feedback.push({type:'success', message:'✅ Luar biasa! ucapkan dengan percaya diri!', explanation:'Pengucapan Anda terlihat baik. Terus berlatih!'});
    }
    
    const area = document.getElementById('feedback-area');
    if(area){
      area.innerHTML = feedback.map(f=>`
        <div class="card feedback-card ${f.type} mb-2">
          <div class="card-body py-2">
            <strong>${f.message}</strong>
            <br><small class="text-muted">${f.explanation}</small>
          </div>
        </div>
      `).join('');
    }
    
    // Save to progress
    const progress = this.getProgress();
    progress.sessions = (progress.sessions || 0) + 1;
    progress.lastPractice = new Date().toISOString();
    this.saveProgress(progress);
  },

  // Text to Speech
  speak(text){
    if(!this.synth) return;
    this.synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    this.synth.speak(utterance);
  },

  // Progress Page
  renderProgress(){
    const container = document.getElementById('progress-content');
    if(!container) return;
    const progress = this.getProgress();
    const vocab = this.getVocab();
    const completed = progress.completedLessons ? progress.completedLessons.length : 0;
    const total = this.LESSONS.length;
    const pct = Math.round((completed/total)*100);
    const sessions = progress.sessions || 0;
    const vocabCount = Object.keys(vocab).length;
    
    const circumference = 2 * Math.PI * 52;
    const offset = circumference - (pct/100)*circumference;
    
    container.innerHTML = `
      <h5 class="mb-3">📊 Progress Belajar</h5>
      <div class="card mb-3">
        <div class="card-body text-center">
          <div class="progress-ring mb-3">
            <svg width="120" height="120">
              <circle class="circle-bg" cx="60" cy="60" r="52"/>
              <circle class="circle-fill" cx="60" cy="60" r="52" 
                stroke-dasharray="${circumference}" 
                stroke-dashoffset="${offset}"/>
            </svg>
            <div class="progress-text">${pct}%</div>
          </div>
          <h6>Pelajaran Selesai</h6>
          <small class="text-muted">${completed} dari ${total} pelajaran</small>
        </div>
      </div>
      <div class="row g-3 mb-3">
        <div class="col-6">
          <div class="card stat-card">
            <div class="stat-value">${sessions}</div>
            <div class="stat-label">Sesi Latihan</div>
          </div>
        </div>
        <div class="col-6">
          <div class="card stat-card">
            <div class="stat-value">${vocabCount}</div>
            <div class="stat-label">Kosakata</div>
          </div>
        </div>
      </div>
      <h6 class="mb-2">📖 Kosakata Saya</h6>
      <div class="vocab-grid">
        ${Object.entries(vocab).length === 0 ? 
          '<div class="empty-state col-12"><i class="bi bi-journal-x"></i><small>Belum ada kata disimpan. Klik kata di pelajaran untuk menyimpan.</small></div>' :
          Object.entries(vocab).map(([word,data])=>`
            <div class="vocab-item">
              <div class="word">${word}</div>
              <div class="meaning">${data.meaning || ''}</div>
              <button class="btn btn-sm btn-outline-danger mt-1" onclick="APP.removeWord('${word}')">
                <i class="bi bi-trash"></i>
              </button>
            </div>
          `).join('')
        }
      </div>`;
  },

  // Profile Page
  renderProfile(){
    const container = document.getElementById('profile-content');
    if(!container) return;
    const progress = this.getProgress();
    const streak = progress.streak || 0;
    
    container.innerHTML = `
      <h5 class="mb-3">👤 Profil</h5>
      <div class="card mb-3">
        <div class="card-body text-center">
          <div class="profile-avatar">A</div>
          <h5>Pembelajar AISAR</h5>
          <small class="text-muted">Streak: ${streak} hari 🔥</small>
        </div>
      </div>
      <div class="card mb-3">
        <div class="card-body">
          <h6>⚙️ Pengaturan</h6>
          <div class="d-flex justify-content-between align-items-center py-2">
            <span>Kecepatan bicara</span>
            <select class="form-select form-select-sm" style="width:auto" onchange="APP.setRate(this.value)">
              <option value="0.7" ${(progress.rate||0.9)===0.7?'selected':''}>Pelan</option>
              <option value="0.9" ${(progress.rate||0.9)===0.9?'selected':''}>Normal</option>
              <option value="1.1" ${(progress.rate||0.9)===1.1?'selected':''}>Cepat</option>
            </select>
          </div>
          <div class="d-flex justify-content-between align-items-center py-2">
            <span>Notifikasi</span>
            <div class="form-check form-switch">
              <input class="form-check-input" type="checkbox" ${progress.notifications?'checked':''} onchange="APP.toggleNotif(this.checked)">
            </div>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <h6>🗑️ Reset Data</h6>
          <p class="small text-muted">Hapus semua progress dan kosakata yang tersimpan.</p>
          <button class="btn btn-outline-danger btn-sm" onclick="APP.resetData()">Reset Semua Data</button>
        </div>
      </div>`;
  },

  // Tutor Handoff
  getTutorHandoff(){
    return `
      <div class="card mt-3">
        <div class="card-body">
          <h6>🤖 Tutor Lanjutan dengan ChatGPT</h6>
          <p class="small text-muted">Salin prompt di bawah dan buka ChatGPT untuk latihan lebih mendalam dengan AI tutor.</p>
          <div class="prompt-box position-relative" id="chatgpt-prompt">
            <button class="btn btn-sm btn-outline-primary copy-btn" onclick="APP.copyPrompt()">
              <i class="bi bi-clipboard"></i> Salin
            </button>
            Kamu adalah tutor bahasa Inggris yang sabar dan suportif. Bantu saya berlatih berbicara bahasa Inggris. Berikan koreksi ramah dalam bahasa Indonesia, saran perbaikan, dan latihan tambahan. Mulai dengan percakapan santai tentang hobi saya.
          </div>
          <a href="https://chat.openai.com" target="_blank" class="btn btn-primary w-100 mt-2">
            <i class="bi bi-box-arrow-up-right me-1"></i>Buka ChatGPT
          </a>
          <small class="text-muted d-block mt-2 text-center">Tidak memerlukan API key atau backend.</small>
        </div>
      </div>`;
  },

  copyPrompt(){
    const prompt = `Kamu adalah tutor bahasa Inggris yang sabar dan suportif. Bantu saya berlatih berbicara bahasa Inggris. Berikan koreksi ramah dalam bahasa Indonesia, saran perbaikan, dan latihan tambahan. Mulai dengan percakapan santai tentang hobi saya.`;
    navigator.clipboard.writeText(prompt).then(()=>{
      this.showToast('Prompt disalin! Buka ChatGPT dan tempel.', 'success');
    }).catch(()=>{
      this.showToast('Gagal menyalin. Salin manual dari kotak teks.', 'warning');
    });
  },

  // Storage
  getProgress(){
    try{ return JSON.parse(localStorage.getItem(this.KEYS.PROGRESS)) || {}; }
    catch{ return {}; }
  },
  saveProgress(p){ localStorage.setItem(this.KEYS.PROGRESS, JSON.stringify(p)); },
  
  getVocab(){
    try{ return JSON.parse(localStorage.getItem(this.KEYS.VOCAB)) || {}; }
    catch{ return {}; }
  },
  saveVocab(v){ localStorage.setItem(this.KEYS.VOCAB, JSON.stringify(v)); },

  completeLesson(id){
    const progress = this.getProgress();
    if(!progress.completedLessons) progress.completedLessons = [];
    if(!progress.completedLessons.includes(id)){
      progress.completedLessons.push(id);
      this.saveProgress(progress);
      this.showToast('🎉 Pelajaran diselesaikan!', 'success');
    }
    this.navigateTo('home');
  },

  removeWord(word){
    const vocab = this.getVocab();
    delete vocab[word];
    this.saveVocab(vocab);
    this.renderPage('progress');
    this.showToast('Kata dihapus.', 'info');
  },

  saveWord(word, meaning){
    const vocab = this.getVocab();
    vocab[word] = {meaning, added: new Date().toISOString()};
    this.saveVocab(vocab);
    this.showToast(`"${word}" disimpan ke kosakata!`, 'success');
  },

  checkStreak(){
    const progress = this.getProgress();
    const today = new Date().toDateString();
    const lastVisit = localStorage.getItem(this.KEYS.LAST_VISIT);
    
    if(lastVisit !== today){
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      if(lastVisit === yesterday){
        progress.streak = (progress.streak || 0) + 1;
      } else if(lastVisit !== today){
        progress.streak = 1;
      }
      localStorage.setItem(this.KEYS.LAST_VISIT, today);
      this.saveProgress(progress);
    }
  },

  loadVocab(){ this.getVocab(); },
  loadProgress(){ this.getProgress(); },

  // Settings
  setRate(rate){
    const progress = this.getProgress();
    progress.rate = parseFloat(rate);
    this.saveProgress(progress);
    this.showToast('Kecepatan bicara diatur.', 'info');
  },

  toggleNotif(val){
    const progress = this.getProgress();
    progress.notifications = val;
    this.saveProgress(progress);
  },

  resetData(){
    if(confirm('Yakin hapus semua data?')){
      Object.values(this.KEYS).forEach(k=>localStorage.removeItem(k));
      this.showToast('Semua data direset.', 'info');
      setTimeout(()=>location.reload(), 1000);
    }
  },

  updateStats(){ this.renderHome(); },

  // PWA
  registerSW(){
    if('serviceWorker' in navigator){
      navigator.serviceWorker.register('sw.js').catch(e=>console.log('SW registration failed:', e));
    }
  },

  setupInstall(){
    window.addEventListener('beforeinstallprompt', (e)=>{
      e.preventDefault();
      this.deferredPrompt = e;
      this.renderPage(this.currentPage);
    });
  },

  promptInstall(){
    if(this.deferredPrompt){
      this.deferredPrompt.prompt();
      this.deferredPrompt.userChoice.then(()=>{
        this.deferredPrompt = null;
        this.renderPage(this.currentPage);
      });
    }
  },

  // Toast
  showToast(msg, type='info'){
    let container = document.querySelector('.toast-container');
    if(!container){
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `alert alert-${type} py-2 px-3 mb-2`;
    toast.style.fontSize = '.85rem';
    toast.innerHTML = msg;
    container.appendChild(toast);
    setTimeout(()=>toast.remove(), 3000);
  }
};

document.addEventListener('DOMContentLoaded', ()=>APP.init());
