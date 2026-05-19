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
    let isAudioEnabled = false;
    let audioCtx = null;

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
    }

    // Audio Engine (Pure Synthesized Ambient Drone & Chime)
    function playAmbientSound() {
        if (!isAudioEnabled) return;
        try {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            const now = audioCtx.currentTime;

            // Low Ambient Drone (Representing the deep abyss)
            const osc1 = audioCtx.createOscillator();
            const osc2 = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(82.41, now); // E2 note
            osc1.frequency.exponentialRampToValueAtTime(41.20, now + 4); // drop to E1
            
            osc2.type = 'sawtooth'; // soft buzz
            osc2.frequency.setValueAtTime(82.8, now); // slightly detuned
            osc2.frequency.exponentialRampToValueAtTime(41.4, now + 4);

            // Filter to make it warm and dark
            const filter = audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(150, now);
            filter.frequency.exponentialRampToValueAtTime(80, now + 4);

            gainNode.gain.setValueAtTime(0.001, now);
            gainNode.gain.linearRampToValueAtTime(0.2, now + 0.8);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 4.5);

            osc1.connect(filter);
            osc2.connect(filter);
            filter.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            osc1.start(now);
            osc2.start(now);
            osc1.stop(now + 4.5);
            osc2.stop(now + 4.5);

            // High Crystal Chime (Representing the sudden flash of light)
            setTimeout(() => {
                const chime = audioCtx.createOscillator();
                const chimeGain = audioCtx.createGain();
                
                chime.type = 'triangle';
                chime.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
                chime.frequency.exponentialRampToValueAtTime(1046.50, audioCtx.currentTime + 1.2); // slide to C6
                
                chimeGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
                chimeGain.gain.linearRampToValueAtTime(0.08, audioCtx.currentTime + 0.15);
                chimeGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 2.0);

                const delay = audioCtx.createDelay();
                delay.delayTime.value = 0.25;

                const delayGain = audioCtx.createGain();
                delayGain.gain.value = 0.4;

                chime.connect(chimeGain);
                chimeGain.connect(audioCtx.destination);

                // Simple echo loop
                chimeGain.connect(delay);
                delay.connect(delayGain);
                delayGain.connect(audioCtx.destination);
                
                chime.start();
                chime.stop(audioCtx.currentTime + 2.0);
            }, 250);

        } catch (e) {
            console.warn("Ses sentezleme hatası:", e);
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
                showToast('Ambiyans Sesi Açıldı 🔊');
                // Play dummy tone to initialize audio context on user interaction
                playAmbientSound();
            } else {
                audioIcon.innerHTML = `<path fill="currentColor" d="M3,9H7L12,4V20L7,15H3V9M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.77 16.5,12M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.85 14,18.71V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23Z" />`;
                audioIcon.classList.remove('sound-on');
                audioIcon.classList.add('sound-off');
                showToast('Ambiyans Sessize Alındı 🔇');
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
        
        // Play mystic drone audio synth
        playAmbientSound();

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
});
