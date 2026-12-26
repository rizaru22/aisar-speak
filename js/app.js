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
        &lt;div class="install-banner" id="install-banner">
          &lt;i class="bi bi-download me-2">&lt;/i>
          &lt;div class="flex-grow-1">
            &lt;strong>Instal AISAR Speak&lt;/strong>
            &lt;small class="d-block">Akses lebih cepat, gunakan offline&lt;/small>
          &lt;/div>
          &lt;button class="btn btn-sm" id="install-btn">Instal&lt;/button>
        &lt;/div>`;
    }
    return `
      &lt;div class="alert alert-info mb-3" role="alert">
        &lt;i class="bi bi-info-circle me-2">&lt;/i>
        &lt;small>&lt;strong>Tip Instalasi:&lt;/strong> Klik ikon install di address bar browser untuk menginstal aplikasi ini sebagai PWA di perangkat Anda.&lt;/small>
      &lt;/div>`;
  },

  getStreakCard(streak){
    return `
      &lt;div class="card mb-3">
        &lt;div class="card-body d-flex align-items-center">
          &lt;span class="streak-flame me-3">${streak > 0 ? '🔥' : '💤'}&lt;/span>
          &lt;div>
            &lt;h6 class="mb-0">Streak Belajar&lt;/h6>
            &lt;small class="text-muted">${streak > 0 ? streak + ' hari berturut-turut!' : 'Mulai hari ini dan bangun streak!'}&lt;/small>
          &lt;/div>
        &lt;/div>
      &lt;/div>`;
  },

  getDashboardStats(completed, total, vocab){
    return `
      &lt;div class="row g-3 mb-3">
        &lt;div class="col-4">
          &lt;div class="card stat-card">
            &lt;div class="stat-value">${completed}&lt;/div>
            &lt;div class="stat-label">Pelajaran&lt;/div>
          &lt;/div>
        &lt;/div>
        &lt;div class="col-4">
          &lt;div class="card stat-card">
            &lt;div class="stat-value">${vocab}&lt;/div>
            &lt;div class="stat-label">Kata Disimpan&lt;/div>
          &lt;/div>
        &lt;/div>
        &lt;div class="col-4">
          &lt;div class="card stat-card">
            &lt;div class="stat-value">${total}&lt;/div>
            &lt;div class="stat-label">Total Materi&lt;/div>
          &lt;/div>
        &lt;/div>
      &lt;/div>`;
  },

  getQuickActions(){
    return `
      &lt;div class="d-grid gap-2 mb-3">
        &lt;button class="btn btn-primary" onclick="APP.navigateTo('speak')">
          &lt;i class="bi bi-mic me-2">&lt;/i>Mulai Latihan Berbicara
        &lt;/button>
        &lt;button class="btn btn-outline-primary" onclick="APP.navigateTo('learn')">
          &lt;i class="bi bi-book me-2">&lt;/i>Lihat Semua Pelajaran
        &lt;/button>
      &lt;/div>`;
  },

  getRecentLessons(){
    const progress = this.getProgress();
    const recent = this.LESSONS.slice(0,3);
    let html = '&lt;h6 class="mb-3">Pelajaran Populer&lt;/h6>';
    recent.forEach(l=>{
      const done = progress.completedLessons && progress.completedLessons.includes(l.id);
      html += `
        &lt;div class="card lesson-card" onclick="APP.openLesson(${l.id})">
          &lt;div class="card-body py-3">
            &lt;div class="d-flex align-items-center">
              &lt;span class="me-3" style="font-size:1.5rem">${l.emoji}&lt;/span>
              &lt;div class="flex-grow-1">
                &lt;h6 class="mb-1">${l.title}&lt;/h6>
                &lt;small class="text-muted">${l.desc}&lt;/small>
              &lt;/div>
              ${done ? '&lt;span class="badge bg-success">✓&lt;/span>' : '&lt;span class="badge bg-secondary">Baru&lt;/span>'}
            &lt;/div>
          &lt;/div>
        &lt;/div>`;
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
    let html = '&lt;h5 class="mb-3">📚 Daftar Pelajaran&lt;/h5>';
    
    const levels = ['Pemula','Menengah','Mahir'];
    levels.forEach(level=>{
      const lessons = this.LESSONS.filter(l=>l.level===level);
      html += `&lt;h6 class="mt-3 mb-2 text-muted">${level === 'Pemula' ? '🟢' : level === 'Menengah' ? '🟡' : '🔴'} ${level}&lt;/h6>`;
      lessons.forEach(l=>{
        const done = progress.completedLessons && progress.completedLessons.includes(l.id);
        html += `
          &lt;div class="card lesson-card" onclick="APP.openLesson(${l.id})">
            &lt;div class="card-body py-3">
              &lt;div class="d-flex align-items-center">
                &lt;span class="me-3" style="font-size:1.5rem">${l.emoji}&lt;/span>
                &lt;div class="flex-grow-1">
                  &lt;h6 class="mb-1">${l.title}&lt;/h6>
                  &lt;small class="text-muted">${l.desc}&lt;/small>
                &lt;/div>
                ${done ? '&lt;i class="bi bi-check-circle-fill text-success">&lt;/i>' : '&lt;i class="bi bi-circle text-muted">&lt;/i>'}
              &lt;/div>
            &lt;/div>
          &lt;/div>`;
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
      &lt;div class="speak-area">
        &lt;h5 class="mb-1">${lesson.emoji} ${lesson.title}&lt;/h5>
        &lt;small>${lesson.desc}&lt;/small>
        &lt;div class="mt-3">
          &lt;button class="mic-btn ${this.isRecording ? 'recording' : ''}" id="mic-btn" onclick="APP.toggleRecording()">
            &lt;i class="bi bi-mic-fill">&lt;/i>
          &lt;/button>
          &lt;p class="mt-2 mb-0" style="font-size:.85rem">
            ${this.isRecording ? '🔴 Merekam... Klik untuk berhenti' : 'Klik mikrofon untuk mulai berbicara'}
          &lt;/p>
        &lt;/div>
      &lt;/div>
      &lt;div class="card mb-3">
        &lt;div class="card-body">
          &lt;h6>💡 Frasa Kunci:&lt;/h6>
          &lt;div class="mt-2">
            ${lesson.phrases.map(p=>`
              &lt;div class="d-flex align-items-center justify-content-between mb-2">
                &lt;span>&ldquo;${p}&rdquo;&lt;/span>
                &lt;button class="speaker-btn" onclick="APP.speak('&lt;/span>${p.replace(/'/g,"\\'")}&lt;/span>')" title="Dengar">
                  &lt;i class="bi bi-volume-up-fill">&lt;/i>
                &lt;/button>
              &lt;/div>
            `).join('')}
          &lt;/div>
        &lt;/div>
      &lt;/div>`;

    if(!speechSupported){
      html += `
        &lt;div class="alert alert-warning">
          &lt;i class="bi bi-exclamation-triangle me-2">&lt;/i>
          &lt;small>Browser Anda tidak mendukung Speech Recognition. Gunakan Chrome, Edge, atau Safari untuk fitur terbaik.&lt;/small>
        &lt;/div>`;
    }

    html += `
      &lt;div id="transcript-area" class="transcript-box" style="display:none">
        &lt;strong>📝 Teks yang Anda ucapkan:&lt;/strong>
        &lt;div id="transcript-text" class="mt-1">&lt;/div>
      &lt;/div>
      &lt;div id="feedback-area" class="mt-3">&lt;/div>
      &lt;div class="card mt-3">
        &lt;div class="card-body">
          &lt;div class="d-flex gap-2">
            &lt;button class="btn btn-success flex-fill" onclick="APP.completeLesson(${lesson.id})">
              &lt;i class="bi bi-check-lg me-1">&lt;/i>Selesai
            &lt;/button>
            &lt;button class="btn btn-outline-secondary" onclick="APP.speak('Hello! This is AISAR Speak. Let us practice English together!')">
              &lt;i class="bi bi-volume-up">&lt;/i> Contoh
            &lt;/button>
          &lt;/div>
        &lt;/div>
      &lt;/div>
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
        for(let i=e.resultIndex; i&lt;e.results.length; i++){
          if(e.results[i].isFinal) final += e.results[i][0].transcript;
          else interim += e.results[i][0].transcript;
        }
        const area = document.getElementById('transcript-area');
        const text = document.getElementById('transcript-text');
        if(area) area.style.display = 'block';
        if(text) text.innerHTML = final + '&lt;span class="interim">' + interim + '&lt;/span>';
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
    if(words.length &lt; 3){
      feedback.push({type:'warning', message:'⚠️ Coba ucapkan kalimat yang lebih panjang.', explanation:'Latihan mengucapkan kalimat lengkap membantu meningkatkan kelancaran.'});
    }
    
    // Check if English
    const englishWords = words.filter(w=>/^[a-z]+$/.test(w));
    if(englishWords.length / words.length &lt; 0.5 && words.length > 2){
      feedback.push({type:'warning', message:'⚠️似乎是 Indonesian words detected.', explanation:'Coba gunakan bahasa Inggris untuk latihan terbaik.'});
    }
    
    if(feedback.length === 0){
      feedback.push({type:'success', message:'✅ Luar biasa! ucapkan dengan percaya diri!', explanation:'Pengucapan Anda terlihat baik. Terus berlatih!'});
    }
    
    const area = document.getElementById('feedback-area');
    if(area){
      area.innerHTML = feedback.map(f=>`
        &lt;div class="card feedback-card ${f.type} mb-2">
          &lt;div class="card-body py-2">
            &lt;strong>${f.message}&lt;/strong>
            &lt;br>&lt;small class="text-muted">${f.explanation}&lt;/small>
          &lt;/div>
        &lt;/div>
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
      &lt;h5 class="mb-3">📊 Progress Belajar&lt;/h5>
      &lt;div class="card mb-3">
        &lt;div class="card-body text-center">
          &lt;div class="progress-ring mb-3">
            &lt;svg width="120" height="120">
              &lt;circle class="circle-bg" cx="60" cy="60" r="52"/>
              &lt;circle class="circle-fill" cx="60" cy="60" r="52" 
                stroke-dasharray="${circumference}" 
                stroke-dashoffset="${offset}"/>
            &lt;/svg>
            &lt;div class="progress-text">${pct}%&lt;/div>
          &lt;/div>
          &lt;h6>Pelajaran Selesai&lt;/h6>
          &lt;small class="text-muted">${completed} dari ${total} pelajaran&lt;/small>
        &lt;/div>
      &lt;/div>
      &lt;div class="row g-3 mb-3">
        &lt;div class="col-6">
          &lt;div class="card stat-card">
            &lt;div class="stat-value">${sessions}&lt;/div>
            &lt;div class="stat-label">Sesi Latihan&lt;/div>
          &lt;/div>
        &lt;/div>
        &lt;div class="col-6">
          &lt;div class="card stat-card">
            &lt;div class="stat-value">${vocabCount}&lt;/div>
            &lt;div class="stat-label">Kosakata&lt;/div>
          &lt;/div>
        &lt;/div>
      &lt;/div>
      &lt;h6 class="mb-2">📖 Kosakata Saya&lt;/h6>
      &lt;div class="vocab-grid">
        ${Object.entries(vocab).length === 0 ? 
          '&lt;div class="empty-state col-12">&lt;i class="bi bi-journal-x">&lt;/i>&lt;small>Belum ada kata disimpan. Klik kata di pelajaran untuk menyimpan.&lt;/small>&lt;/div>' :
          Object.entries(vocab).map(([word,data])=>`
            &lt;div class="vocab-item">
              &lt;div class="word">${word}&lt;/div>
              &lt;div class="meaning">${data.meaning || ''}&lt;/div>
              &lt;button class="btn btn-sm btn-outline-danger mt-1" onclick="APP.removeWord('${word}')">
                &lt;i class="bi bi-trash">&lt;/i>
              &lt;/button>
            &lt;/div>
          `).join('')
        }
      &lt;/div>`;
  },

  // Profile Page
  renderProfile(){
    const container = document.getElementById('profile-content');
    if(!container) return;
    const progress = this.getProgress();
    const streak = progress.streak || 0;
    
    container.innerHTML = `
      &lt;h5 class="mb-3">👤 Profil&lt;/h5>
      &lt;div class="card mb-3">
        &lt;div class="card-body text-center">
          &lt;div class="profile-avatar">A&lt;/div>
          &lt;h5>Pembelajar AISAR&lt;/h5>
          &lt;small class="text-muted">Streak: ${streak} hari 🔥&lt;/small>
        &lt;/div>
      &lt;/div>
      &lt;div class="card mb-3">
        &lt;div class="card-body">
          &lt;h6>⚙️ Pengaturan&lt;/h6>
          &lt;div class="d-flex justify-content-between align-items-center py-2">
            &lt;span>Kecepatan bicara&lt;/span>
            &lt;select class="form-select form-select-sm" style="width:auto" onchange="APP.setRate(this.value)">
              &lt;option value="0.7" ${(progress.rate||0.9)===0.7?'selected':''}>Pelan&lt;/option>
              &lt;option value="0.9" ${(progress.rate||0.9)===0.9?'selected':''}>Normal&lt;/option>
              &lt;option value="1.1" ${(progress.rate||0.9)===1.1?'selected':''}>Cepat&lt;/option>
            &lt;/select>
          &lt;/div>
          &lt;div class="d-flex justify-content-between align-items-center py-2">
            &lt;span>Notifikasi&lt;/span>
            &lt;div class="form-check form-switch">
              &lt;input class="form-check-input" type="checkbox" ${progress.notifications?'checked':''} onchange="APP.toggleNotif(this.checked)">
            &lt;/div>
          &lt;/div>
        &lt;/div>
      &lt;/div>
      &lt;div class="card">
        &lt;div class="card-body">
          &lt;h6>🗑️ Reset Data&lt;/h6>
          &lt;p class="small text-muted">Hapus semua progress dan kosakata yang tersimpan.&lt;/p>
          &lt;button class="btn btn-outline-danger btn-sm" onclick="APP.resetData()">Reset Semua Data&lt;/button>
        &lt;/div>
      &lt;/div>`;
  },

  // Tutor Handoff
  getTutorHandoff(){
    return `
      &lt;div class="card mt-3">
        &lt;div class="card-body">
          &lt;h6>🤖 Tutor Lanjutan dengan ChatGPT&lt;/h6>
          &lt;p class="small text-muted">Salin prompt di bawah dan buka ChatGPT untuk latihan lebih mendalam dengan AI tutor.&lt;/p>
          &lt;div class="prompt-box position-relative" id="chatgpt-prompt">
            &lt;button class="btn btn-sm btn-outline-primary copy-btn" onclick="APP.copyPrompt()">
              &lt;i class="bi bi-clipboard">&lt;/i> Salin
            &lt;/button>
            Kamu adalah tutor bahasa Inggris yang sabar dan suportif. Bantu saya berlatih berbicara bahasa Inggris. Berikan koreksi ramah dalam bahasa Indonesia, saran perbaikan, dan latihan tambahan. Mulai dengan percakapan santai tentang hobi saya.
          &lt;/div>
          &lt;a href="https://chat.openai.com" target="_blank" class="btn btn-primary w-100 mt-2">
            &lt;i class="bi bi-box-arrow-up-right me-1">&lt;/i>Buka ChatGPT
          &lt;/a>
          &lt;small class="text-muted d-block mt-2 text-center">Tidak memerlukan API key atau backend.&lt;/small>
        &lt;/div>
      &lt;/div>`;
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
