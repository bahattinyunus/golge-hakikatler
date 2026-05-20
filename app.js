document.addEventListener('DOMContentLoaded', async () => {
    // DOM Elements
    const nav = document.getElementById('category-nav');
    const container = document.getElementById('card-container');
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search');
    const randomBtn = document.getElementById('random-btn');
    const viewToggle = document.getElementById('view-toggle');
    const viewIcon = document.getElementById('view-icon');
    const viewText = document.getElementById('view-text');
    const emptyState = document.getElementById('empty-state');
    const audioToggle = document.getElementById('audio-toggle');
    const audioIcon = document.getElementById('audio-icon');
    
    // Modal Elements
    const focusModal = document.getElementById('focus-modal');
    const closeModal = document.getElementById('close-modal');
    const modalQuoteText = document.getElementById('modal-quote-text');
    const modalQuoteSource = document.getElementById('modal-quote-source');
    const modalShadowText = document.getElementById('modal-shadow-text');
    const modalCatFront = document.getElementById('modal-cat-front');
    const modalCatBack = document.getElementById('modal-cat-back');
    const modalInnerCard = document.querySelector('.modal-card-inner');
    const copyQuoteBtn = document.getElementById('copy-quote-btn');
    const shareCardBtn = document.getElementById('share-card-btn');
    const toast = document.getElementById('toast');

    // State Variables
    let data = null;
    let currentFilter = 'Tümü';
    let currentViewMode = 'grid'; // grid or book
    let favorites = JSON.parse(localStorage.getItem('shadow_favorites')) || [];
    let readQuotes = JSON.parse(localStorage.getItem('shadow_read_quotes')) || [];
    let isAudioEnabled = false;
    let audioCtx = null;
    let droneOsc1 = null;
    let droneOsc2 = null;
    let droneGain = null;
    let droneFilter = null;
    let activeModalQuote = null;

    // Load data
    try {
        const response = await fetch('data/quotes.json');
        data = await response.json();
        initApp();
    } catch (err) {
        console.error("Veri yüklenemedi:", err);
        container.innerHTML = '<p style="color:#da2c38; text-align:center; font-family:var(--font-serif); font-size: 1.2rem;">Külliyat yüklenirken bir hata oluştu.</p>';
    }

    function initApp() {
        buildCategoryNav();
        renderCards();
        setupEventListeners();
        updateDashboard();
    }

    // Audio Engine (Web Audio API Synthesized Continuous Ambient Drone & Chime)
    function startContinuousDrone() {
        if (!isAudioEnabled) return;
        try {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            const now = audioCtx.currentTime;

            // Clean previous if any
            if (droneOsc1) { try { droneOsc1.stop(); } catch(e){} }
            if (droneOsc2) { try { droneOsc2.stop(); } catch(e){} }

            // Oscillators
            droneOsc1 = audioCtx.createOscillator();
            droneOsc2 = audioCtx.createOscillator();
            droneGain = audioCtx.createGain();
            droneFilter = audioCtx.createBiquadFilter();

            droneOsc1.type = 'sine';
            droneOsc1.frequency.setValueAtTime(65.41, now); // C2 note
            
            droneOsc2.type = 'sawtooth';
            droneOsc2.frequency.setValueAtTime(65.70, now); // slightly detuned C2

            droneFilter.type = 'lowpass';
            droneFilter.frequency.setValueAtTime(100, now);

            droneGain.gain.setValueAtTime(0.001, now);
            droneGain.gain.linearRampToValueAtTime(0.12, now + 2); // soft fade in

            droneOsc1.connect(droneFilter);
            droneOsc2.connect(droneFilter);
            droneFilter.connect(droneGain);
            droneGain.connect(audioCtx.destination);

            droneOsc1.start(now);
            droneOsc2.start(now);

            // Start slow modulation loop
            slowModulateDrone();
        } catch (e) {
            console.warn("Drone baslatma hatasi:", e);
        }
    }

    function stopContinuousDrone() {
        if (!audioCtx) return;
        const now = audioCtx.currentTime;
        try {
            if (droneGain) {
                droneGain.gain.cancelScheduledValues(now);
                droneGain.gain.setValueAtTime(droneGain.gain.value, now);
                droneGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
            }
            const o1 = droneOsc1;
            const o2 = droneOsc2;
            const f = droneFilter;
            const g = droneGain;
            
            setTimeout(() => {
                try {
                    if (o1) { o1.stop(); o1.disconnect(); }
                    if (o2) { o2.stop(); o2.disconnect(); }
                    if (f) { f.disconnect(); }
                    if (g) { g.disconnect(); }
                } catch(e){}
            }, 1600);
            
            droneOsc1 = null;
            droneOsc2 = null;
            droneGain = null;
            droneFilter = null;
        } catch (e) {
            console.warn("Drone durdurma hatasi:", e);
        }
    }

    function slowModulateDrone() {
        if (!isAudioEnabled || !audioCtx || !droneOsc1 || !droneOsc2 || !droneFilter) return;
        try {
            const now = audioCtx.currentTime;
            
            // Modulation target values
            const targetFreq = 80 + Math.random() * 50; // 80Hz - 130Hz filter cutoff
            droneFilter.frequency.exponentialRampToValueAtTime(targetFreq, now + 4.5);

            const detuneVal = (Math.random() - 0.5) * 0.5; // detune modulation
            droneOsc1.frequency.linearRampToValueAtTime(65.41 + detuneVal, now + 4.5);
            droneOsc2.frequency.linearRampToValueAtTime(65.70 + detuneVal, now + 4.5);

            setTimeout(slowModulateDrone, 5000);
        } catch (e) {}
    }

    function playChime() {
        if (!isAudioEnabled) return;
        try {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            const now = audioCtx.currentTime;
            const chime = audioCtx.createOscillator();
            const chimeGain = audioCtx.createGain();
            
            chime.type = 'triangle';
            chime.frequency.setValueAtTime(523.25, now); // C5
            chime.frequency.exponentialRampToValueAtTime(1046.50, now + 1.2); // slide to C6
            
            chimeGain.gain.setValueAtTime(0.001, now);
            chimeGain.gain.linearRampToValueAtTime(0.06, now + 0.15);
            chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 2.0);

            const delay = audioCtx.createDelay();
            delay.delayTime.value = 0.25;

            const delayGain = audioCtx.createGain();
            delayGain.gain.value = 0.3;

            chime.connect(chimeGain);
            chimeGain.connect(audioCtx.destination);

            chimeGain.connect(delay);
            delay.connect(delayGain);
            delayGain.connect(audioCtx.destination);
            
            chime.start(now);
            chime.stop(now + 2.0);
        } catch (e) {
            console.warn("Chime sentezleme hatasi:", e);
        }
    }

    // Build Navigation
    function buildCategoryNav() {
        nav.innerHTML = '';

        // "Tümü" Button
        const btnAll = document.createElement('button');
        btnAll.className = 'cat-btn active';
        btnAll.innerText = 'Tümü';
        btnAll.onclick = () => selectCategory('Tümü', btnAll);
        nav.appendChild(btnAll);

        // Modules
        data.modules.forEach(mod => {
            const btn = document.createElement('button');
            btn.className = 'cat-btn';
            btn.innerText = mod.name;
            btn.onclick = () => selectCategory(mod.id, btn);
            nav.appendChild(btn);
        });

        // "Sık Kullanılanlar" Button
        const btnFavs = document.createElement('button');
        btnFavs.className = 'cat-btn favorite-tab';
        btnFavs.innerHTML = '✦ Sık Kullanılanlar';
        btnFavs.onclick = () => selectCategory('Favorites', btnFavs);
        nav.appendChild(btnFavs);
    }

    function selectCategory(filterId, activeBtn) {
        currentFilter = filterId;
        document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
        activeBtn.classList.add('active');
        renderCards();
    }

    // Render Cards
    function renderCards() {
        container.innerHTML = '';
        const searchTerms = searchInput.value.toLowerCase().trim();
        let matchCount = 0;

        data.modules.forEach(mod => {
            // Filter by module category or favorites
            if (currentFilter === 'Tümü' || mod.id === currentFilter || currentFilter === 'Favorites') {
                mod.quotes.forEach(item => {
                    const isFavorite = favorites.some(fav => fav.quote === item.quote);
                    
                    // If filtering by favorites, skip non-favorites
                    if (currentFilter === 'Favorites' && !isFavorite) {
                        return;
                    }

                    // Search filtering
                    const matchesSearch = !searchTerms || 
                        item.quote.toLowerCase().includes(searchTerms) ||
                        item.source.toLowerCase().includes(searchTerms) ||
                        item.shadowTruth.toLowerCase().includes(searchTerms) ||
                        mod.name.toLowerCase().includes(searchTerms);

                    if (matchesSearch) {
                        const card = createCard(item, mod.name, isFavorite);
                        container.appendChild(card);
                        matchCount++;
                    }
                });
            }
        });

        // Toggle empty state
        if (matchCount === 0) {
            emptyState.style.display = 'block';
            container.style.display = 'none';
        } else {
            emptyState.style.display = 'none';
            container.style.display = currentViewMode === 'grid' ? 'grid' : 'flex';
        }
    }

    // Create Single Card
    function createCard(item, moduleName, isFavorite) {
        const cardWrapper = document.createElement('div');
        cardWrapper.className = 'flip-card';
        cardWrapper.dataset.quote = item.quote;
        
        cardWrapper.innerHTML = `
            <div class="flip-card-inner">
                <div class="flip-card-front">
                    <button class="fav-toggle ${isFavorite ? 'is-fav' : ''}" title="Sık Kullanılanlara Ekle">
                        ✦
                    </button>
                    <span class="card-category-label">${moduleName}</span>
                    <p class="quote-text">"${item.quote}"</p>
                    <p class="quote-source">— ${item.source}</p>
                    <span class="read-more-hint">Tersine Oku ⤻</span>
                </div>
                <div class="flip-card-back">
                    <span class="shadow-label">Gölge Hakikat</span>
                    <p class="desc-text">${item.shadowTruth}</p>
                    <div class="card-actions">
                        <button class="card-action-btn copy-btn">📋 Kopyala</button>
                        <button class="card-action-btn share-btn">🕊️ Paylaş</button>
                    </div>
                </div>
            </div>
        `;

        // Flip event
        cardWrapper.addEventListener('click', (e) => {
            // Prevent flipping if clicked on action buttons or star
            if (e.target.closest('.fav-toggle') || e.target.closest('.card-actions') || e.target.closest('.card-action-btn')) {
                return;
            }
            cardWrapper.classList.toggle('flipped');
            if (cardWrapper.classList.contains('flipped')) {
                markAsRead(item.quote);
                playChime();
            }
        });

        // Favorite Toggle handler
        const favBtn = cardWrapper.querySelector('.fav-toggle');
        favBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleFavorite(item, moduleName);
            favBtn.classList.toggle('is-fav');
            if (currentFilter === 'Favorites') {
                renderCards();
            }
        });

        // Actions: Copy
        cardWrapper.querySelector('.copy-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            copyText(`"${item.quote}" — ${item.source}\n\nGölge Hakikat: ${item.shadowTruth}`);
        });

        // Actions: Share
        cardWrapper.querySelector('.share-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            shareQuote(item);
        });

        return cardWrapper;
    }

    // Toggle Favorite Logic
    function toggleFavorite(item, moduleName) {
        const index = favorites.findIndex(fav => fav.quote === item.quote);
        if (index === -1) {
            favorites.push({ ...item, moduleName });
            showToast('Külliyata eklendi ✦');
        } else {
            favorites.splice(index, 1);
            showToast('Külliyattan çıkarıldı ✧');
        }
        localStorage.setItem('shadow_favorites', JSON.stringify(favorites));
        updateDashboard();
    }

    // Copy To Clipboard
    function copyText(text) {
        navigator.clipboard.writeText(text).then(() => {
            showToast('Hakikat panoya fısıldandı 📋');
        }).catch(err => {
            console.error('Kopyalama hatası:', err);
        });
    }

    // Twitter Share format
    function shareQuote(item) {
        const text = `"${item.quote}" — ${item.source}\n\nGölge Hakikat: ${item.shadowTruth}\n#GölgeHakikatler`;
        const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(shareUrl, '_blank');
    }

    // Show Toast Notification
    function showToast(message) {
        toast.innerText = message;
        toast.classList.add('active');
        setTimeout(() => {
            toast.classList.remove('active');
        }, 2200);
    }

    // Event Listeners Setup
    function setupEventListeners() {
        // Search Input
        searchInput.addEventListener('input', () => {
            if (searchInput.value.trim().length > 0) {
                clearSearchBtn.style.display = 'block';
            } else {
                clearSearchBtn.style.display = 'none';
            }
            renderCards();
        });

        // Clear Search
        clearSearchBtn.addEventListener('click', () => {
            searchInput.value = '';
            clearSearchBtn.style.display = 'none';
            renderCards();
            searchInput.focus();
        });

        // Layout Toggle (Grid vs Book View)
        viewToggle.addEventListener('click', () => {
            if (currentViewMode === 'grid') {
                currentViewMode = 'book';
                container.classList.remove('grid-mode');
                container.classList.add('book-mode');
                viewText.innerText = 'Izgara Görünümü';
                viewIcon.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M2,5H10V19H2V5M14,5H22V19H14V5M4,7V17H8V7H4M16,7V17H20V7H16Z"/></svg>`;
            } else {
                currentViewMode = 'grid';
                container.classList.remove('book-mode');
                container.classList.add('grid-mode');
                viewText.innerText = 'Kitap Görünümü';
                viewIcon.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M4,5H10V11H4V5M14,5H20V11H14V5M4,13H10V19H4V13M14,13H20V19H14V13Z"/></svg>`;
            }
            renderCards();
        });

        // Audio Toggle
        audioToggle.addEventListener('click', () => {
            isAudioEnabled = !isAudioEnabled;
            if (isAudioEnabled) {
                audioIcon.innerHTML = `<path fill="currentColor" d="M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.85 14,18.71V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.77 16.5,12M3,9H7L12,4V20L7,15H3V9Z" />`;
                audioIcon.classList.remove('sound-off');
                audioIcon.classList.add('sound-on');
                audioToggle.classList.add('playing');
                showToast('Ambiyans Sesi Açıldı 🔊');
                startContinuousDrone();
                playChime();
            } else {
                audioIcon.innerHTML = `<path fill="currentColor" d="M3,9H7L12,4V20L7,15H3V9M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.77 16.5,12M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.85 14,18.71V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23Z" />`;
                audioIcon.classList.remove('sound-on');
                audioIcon.classList.add('sound-off');
                audioToggle.classList.remove('playing');
                showToast('Ambiyans Sessize Alındı 🔇');
                stopContinuousDrone();
            }
        });

        // Random Quote Fısılda Button
        randomBtn.addEventListener('click', triggerRandomQuote);

        // Modal close
        closeModal.addEventListener('click', () => {
            focusModal.classList.remove('active');
        });

        focusModal.addEventListener('click', (e) => {
            if (e.target === focusModal || e.target === document.querySelector('.modal-backdrop')) {
                focusModal.classList.remove('active');
            }
        });

        modalInnerCard.addEventListener('click', (e) => {
            if (e.target.closest('.modal-actions-panel') || e.target.closest('.modal-action-btn')) {
                return;
            }
            modalInnerCard.classList.toggle('flipped');
            if (modalInnerCard.classList.contains('flipped') && activeModalQuote) {
                markAsRead(activeModalQuote);
                playChime();
            }
        });
    }

    // Trigger Random Quote (Cinematic Modal flow)
    function triggerRandomQuote() {
        const visibleQuotes = [];
        data.modules.forEach(mod => {
            if (currentFilter === 'Tümü' || mod.id === currentFilter || currentFilter === 'Favorites') {
                mod.quotes.forEach(item => {
                    const isFavorite = favorites.some(fav => fav.quote === item.quote);
                    if (currentFilter === 'Favorites' && !isFavorite) return;
                    
                    const searchTerms = searchInput.value.toLowerCase().trim();
                    const matchesSearch = !searchTerms || 
                        item.quote.toLowerCase().includes(searchTerms) ||
                        item.source.toLowerCase().includes(searchTerms) ||
                        item.shadowTruth.toLowerCase().includes(searchTerms);

                    if (matchesSearch) {
                        visibleQuotes.push({ quoteItem: item, moduleName: mod.name });
                    }
                });
            }
        });

        if (visibleQuotes.length === 0) {
            showToast('Fısıldanacak uygun bir söz bulunamadı.');
            return;
        }

        // Pick random quote
        const randomChoice = visibleQuotes[Math.floor(Math.random() * visibleQuotes.length)];
        const item = randomChoice.quoteItem;
        
        // Populate modal data
        modalCatFront.innerText = randomChoice.moduleName;
        modalQuoteText.innerText = `"${item.quote}"`;
        modalQuoteSource.innerText = `— ${item.source}`;
        
        modalCatBack.innerText = "Gölge Hakikat";
        modalShadowText.innerText = item.shadowTruth;
        
        // Reset modal card flip state
        modalInnerCard.classList.remove('flipped');
        
        // Set active modal quote to track
        activeModalQuote = item.quote;
        
        // Play chime sound
        playChime();

        // Open Modal
        focusModal.classList.add('active');

        // Copy button in modal
        copyQuoteBtn.onclick = () => {
            copyText(`"${item.quote}" — ${item.source}\n\nGölge Hakikat: ${item.shadowTruth}`);
        };

        // Share button in modal
        shareCardBtn.onclick = () => {
            shareQuote(item);
        };
    }

    // Mark as read helper
    function markAsRead(quoteText) {
        if (!readQuotes.includes(quoteText)) {
            readQuotes.push(quoteText);
            localStorage.setItem('shadow_read_quotes', JSON.stringify(readQuotes));
            updateDashboard();
        }
    }

    // Update Felsefi Pusula and reading progress
    function updateDashboard() {
        if (!data) return;

        let totalQuotes = 0;
        data.modules.forEach(mod => {
            totalQuotes += mod.quotes.length;
        });

        // Filter out read quotes that might not exist in current data anymore
        const validReadQuotes = readQuotes.filter(quoteText => {
            return data.modules.some(mod => mod.quotes.some(q => q.quote === quoteText));
        });

        const progressPercent = totalQuotes > 0 ? Math.round((validReadQuotes.length / totalQuotes) * 100) : 0;
        const progressFill = document.getElementById('reading-progress-fill');
        const progressText = document.getElementById('reading-progress-text');
        
        if (progressFill) progressFill.style.width = `${progressPercent}%`;
        if (progressText) progressText.innerText = `${validReadQuotes.length} / ${totalQuotes} (%${progressPercent})`;

        // Calculate weights per module
        const moduleWeights = {};
        data.modules.forEach(mod => {
            let favsCount = 0;
            let readsCount = 0;

            mod.quotes.forEach(q => {
                if (favorites.some(fav => fav.quote === q.quote)) {
                    favsCount++;
                }
                if (validReadQuotes.includes(q.quote)) {
                    readsCount++;
                }
            });

            moduleWeights[mod.id] = (favsCount * 2) + (readsCount * 1);
        });

        let maxWeight = 0;
        let dominantModId = null;
        let totalWeight = 0;

        Object.keys(moduleWeights).forEach(id => {
            const weight = moduleWeights[id];
            totalWeight += weight;
            if (weight > maxWeight) {
                maxWeight = weight;
                dominantModId = id;
            }
        });

        const archetypes = {
            "01": {
                name: "Derinlik Kâşifi",
                desc: "Carl Gustav Jung ve psikanalizin gölgesini takip ediyorsunuz. Zihninizdeki bastırılmış karanlıkları arıyor ve ruhun bütünlüğünün sadece aydınlığa değil, karanlığı kucaklamaya da bağlı olduğuna inanıyorsunuz.",
                color: "rgba(218, 44, 56, 0.45)",
                border: "rgba(218, 44, 56, 0.4)"
            },
            "02": {
                name: "Stoa Savaşçısı",
                desc: "Marcus Aurelius ve antikırılganlığın izindesiniz. Engelleri birer yol olarak görüyor, acı ve krizlerden kaçınmak yerine onlardan beslenerek daha güçlü bir versiyonunuzu inşa ediyorsunuz.",
                color: "rgba(197, 168, 128, 0.45)",
                border: "rgba(197, 168, 128, 0.4)"
            },
            "03": {
                name: "Taoist Bilge",
                desc: "Laozi ve Mevlana'nın bilgeliğini taşıyorsunuz. Zıtlıkların dansına inanıyor, eylemsizlikteki eylemi (Wu-Wei) ve egosal sıfırlanmayı gerçek gücün kaynağı olarak görüyorsunuz.",
                color: "rgba(46, 196, 182, 0.45)",
                border: "rgba(46, 196, 182, 0.4)"
            },
            "04": {
                name: "Sürü Karşıtı Entelektüel",
                desc: "Nietzsche ve modern sosyologların gözüyle bakıyorsunuz. Toplumsal sürü ahlakının kurallarını reddediyor, modern tüketim toplumunun haz yanılsamalarını deşifre ediyorsunuz.",
                color: "rgba(58, 134, 200, 0.45)",
                border: "rgba(58, 134, 200, 0.4)"
            },
            "05": {
                name: "Pragmatik Realist",
                desc: "Halk irfanının keskin gerçekliğine yakınsınız. İnsan ilişkilerindeki gizli tahakküm ve çıkar ilişkilerini net görüyor, dünyadaki eylemlerinizi pratik bir zemin üzerinde şekillendiriyorsunuz.",
                color: "rgba(255, 183, 3, 0.45)",
                border: "rgba(255, 183, 3, 0.4)"
            },
            "06": {
                name: "Mitolojik Simyacı",
                desc: "Picasso ve İkarus'un efsanelerindesiniz. Maddi dünyanın yanılsamalarını aşmak için sanatın ve mitolojinin dönüştürücü gücünü kullanıyor, kurgularda saklı hakikati arıyorsunuz.",
                color: "rgba(155, 93, 229, 0.45)",
                border: "rgba(155, 93, 229, 0.4)"
            },
            "07": {
                name: "Absürdist Başkaldıran",
                desc: "Jean-Paul Sartre ve Albert Camus'nün sesisiniz. Hayatın önceden tanımlanmış hiçbir anlamı olmadığını kabul ediyor, bu anlamsızlığa karşı başkaldırarak kendi kaderinizi kendiniz çiziyorsunuz.",
                color: "rgba(230, 57, 70, 0.45)",
                border: "rgba(230, 57, 70, 0.4)"
            },
            "08": {
                name: "Makyavelist Stratejist",
                desc: "Machiavelli ve güç yasalarının dilini konuşuyorsunuz. İnsan doğasının zayıflıklarını ve güç ilişkilerinin rasyonel yapısını kavrayarak, dünyadaki dengeleri stratejik adımlarla okuyorsunuz.",
                color: "rgba(69, 123, 157, 0.45)",
                border: "rgba(69, 123, 157, 0.4)"
            }
        };

        const archetypeCard = document.getElementById('archetype-card');
        const archetypeGlow = document.getElementById('archetype-glow');
        const archetypeTitle = document.getElementById('archetype-name');
        const archetypeDesc = document.getElementById('archetype-description');

        if (maxWeight > 0 && dominantModId && archetypes[dominantModId]) {
            const arch = archetypes[dominantModId];
            if (archetypeTitle) archetypeTitle.innerText = arch.name;
            if (archetypeDesc) archetypeDesc.innerText = arch.desc;
            if (archetypeCard) archetypeCard.style.borderColor = arch.border;
            if (archetypeGlow) archetypeGlow.style.background = `radial-gradient(circle, ${arch.color} 0%, transparent 65%)`;
        } else {
            if (archetypeTitle) archetypeTitle.innerText = "Bilinmeyen Öz";
            if (archetypeDesc) archetypeDesc.innerText = "Zihninizin gölgeleri henüz aydınlanmadı. Hakikatin derinliklerine inmek, felsefi pusulanızın yönünü tayin edecektir. Kartları tersine çevirerek gölge hakikatleri keşfedin ve beğendiklerinizi favorileyin.";
            if (archetypeCard) archetypeCard.style.borderColor = "rgba(197, 168, 128, 0.15)";
            if (archetypeGlow) archetypeGlow.style.background = "radial-gradient(circle, rgba(197, 168, 128, 0.15) 0%, transparent 60%)";
        }

        const alignmentList = document.getElementById('alignment-list');
        if (alignmentList) {
            alignmentList.innerHTML = '';
            data.modules.forEach(mod => {
                const weight = moduleWeights[mod.id] || 0;
                const percent = totalWeight > 0 ? Math.round((weight / totalWeight) * 100) : 0;
                
                let color = "var(--color-surface-gold)";
                if (archetypes[mod.id]) {
                    color = archetypes[mod.id].border;
                }

                const item = document.createElement('div');
                item.className = 'alignment-item';
                item.innerHTML = `
                    <div class="alignment-info">
                        <span class="alignment-name">${mod.id}. ${mod.name}</span>
                        <span class="alignment-percentage">${percent}%</span>
                    </div>
                    <div class="alignment-track">
                        <div class="alignment-fill" style="width: ${percent}%; background: ${color}; box-shadow: 0 0 6px ${color};"></div>
                    </div>
                `;
                alignmentList.appendChild(item);
            });
        }
    }
});
