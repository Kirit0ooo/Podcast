// static/js/app.js
/**
 * Brooke & Jeffrey Podcast Player
 * Static hero + player, scrollable episodes only
 */

// Category display names
const CATEGORY_NAMES = {
    'top-10': 'Top 10 Loser Lines',
    'say-yes-to-the-ex': 'Say Yes To The Ex',
    'brooke-breaks-you-up': 'Brooke Breaks You Up',
    'blind-love': 'Blind Love Is?',
    'closure-call': 'Closure Call',
    'textual-healing': 'Textual Healing',
    'awkward-thursday': 'Awkward Thursday',
    'awkward-tuesday': 'Awkward Tuesday',
    'second-date-update': 'Second Date Update UPDATE',
    'second-date-classic': 'Second Date Update Classics',
    'second-date': 'Second Date Update',
    'other': 'Other'
};

// Category icons
const CATEGORY_ICONS = {
    'top-10': 'fa-trophy',
    'say-yes-to-the-ex': 'fa-hand-holding-heart',
    'brooke-breaks-you-up': 'fa-heart-crack',
    'blind-love': 'fa-eye-slash',
    'closure-call': 'fa-phone-slash',
    'textual-healing': 'fa-comment-dots',
    'awkward-thursday': 'fa-face-flushed',
    'awkward-tuesday': 'fa-face-grin-beam-sweat',
    'second-date-update': 'fa-rotate',
    'second-date-classic': 'fa-clock-rotate-left',
    'second-date': 'fa-heart-crack',
    'other': 'fa-music'
};

// State
const state = {
    categories: [],
    currentCategory: 'all',
    episodes: [],
    currentEpisodeIndex: -1,
    currentEpisode: null,
    isPlaying: false,
    isShuffle: false,
    isRepeat: false,
    volume: 0.8,
    sidebarCollapsed: false,
    likedEpisodes: new Set(),
    introSkipped: false,
    isLoading: false
};

// DOM Elements
const elements = {
    app: document.getElementById('app'),
    sidebar: document.getElementById('sidebar'),
    collapseBtn: document.getElementById('collapseBtn'),
    libraryList: document.getElementById('libraryList'),
    episodeCount: document.getElementById('episodeCount'),
    episodesContainer: document.getElementById('episodesContainer'),
    episodesList: document.getElementById('episodesList'),
    heroPlayBtn: document.getElementById('heroPlayBtn'),
    heroLikeBtn: document.getElementById('heroLikeBtn'),
    audio: document.getElementById('audioPlayer'),
    playBtn: document.getElementById('playBtn'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    seekBackBtn: document.getElementById('seekBackBtn'),
    seekForwardBtn: document.getElementById('seekForwardBtn'),
    shuffleBtn: document.getElementById('shuffleBtn'),
    repeatBtn: document.getElementById('repeatBtn'),
    skipIntroBtn: document.getElementById('skipIntroBtn'),
    progressBar: document.getElementById('progressBar'),
    progressFill: document.getElementById('progressFill'),
    currentTime: document.getElementById('currentTime'),
    totalTime: document.getElementById('totalTime'),
    volumeBar: document.getElementById('volumeBar'),
    volumeFill: document.getElementById('volumeFill'),
    muteBtn: document.getElementById('muteBtn'),
    trackName: document.getElementById('trackName'),
    trackArtist: document.getElementById('trackArtist'),
    trackLike: document.getElementById('trackLike')
};

// API
const api = {
    async fetchCategories() {
        const res = await fetch('/api/categories');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    },

    async fetchEpisodes(category = 'all', limit = 100) {
        const url = `/api/episodes?category=${encodeURIComponent(category)}&limit=${limit}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    }
};

// Utilities
const utils = {
    formatTime(seconds) {
        if (!seconds || isNaN(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    },

    truncateText(text, maxLength = 100) {
        if (!text || text.length <= maxLength) return text || '';
        return text.substring(0, maxLength).replace(/\s+\S*$/, '') + '...';
    },

    showToast(message) {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }
};

// UI
const ui = {
    toggleSidebar() {
        state.sidebarCollapsed = !state.sidebarCollapsed;
        elements.app.classList.toggle('sidebar-collapsed', state.sidebarCollapsed);
    },

    showLoading() {
        elements.episodesList.innerHTML = `
            <div class="loading-state">
                <div class="spinner"></div>
                <p>Loading episodes...</p>
            </div>
        `;
    },

    showError(message) {
        elements.episodesList.innerHTML = `
            <div class="error-state">
                <i class="fas fa-circle-exclamation"></i>
                <p>${message}</p>
                <button onclick="window.location.reload()">Retry</button>
            </div>
        `;
    },

    renderCategories(categories) {
        const order = [
            'top-10', 'say-yes-to-the-ex', 'brooke-breaks-you-up', 'blind-love',
            'closure-call', 'textual-healing', 'awkward-thursday', 'awkward-tuesday',
            'second-date-update', 'second-date-classic', 'second-date', 'other'
        ];

        const sorted = categories.sort((a, b) => {
            const idxA = order.indexOf(a.id);
            const idxB = order.indexOf(b.id);
            if (idxA === -1) return 1;
            if (idxB === -1) return -1;
            return idxA - idxB;
        });

        const totalCount = categories.reduce((sum, cat) => sum + cat.count, 0);
        elements.episodeCount.textContent = `${totalCount} episodes`;

        let html = '';
        sorted.forEach(cat => {
            const displayName = CATEGORY_NAMES[cat.id] || cat.name;
            const icon = CATEGORY_ICONS[cat.id] || 'fa-music';
            const isActive = state.currentCategory === cat.id;
            
            html += `
                <li class="library-item ${isActive ? 'active' : ''}" data-category="${cat.id}">
                    <div class="library-img">
                        <i class="fas ${icon}"></i>
                    </div>
                    <div class="library-info">
                        <div class="library-name">${displayName}</div>
                        <div class="library-type">Podcast • ${cat.count} episodes</div>
                    </div>
                </li>
            `;
        });

        elements.libraryList.innerHTML = html;

        elements.libraryList.querySelectorAll('.library-item').forEach(item => {
            item.addEventListener('click', () => {
                const category = item.dataset.category;
                handlers.selectCategory(category);
            });
        });
    },

    renderEpisodes(episodes) {
        if (!episodes || episodes.length === 0) {
            elements.episodesList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-music"></i>
                    <p>No episodes found</p>
                </div>
            `;
            return;
        }

        const html = episodes.map((ep, index) => {
            const isPlaying = state.currentEpisode?.id === ep.id;
            
            return `
                <div class="episode-row ${isPlaying ? 'playing' : ''}" data-index="${index}" data-id="${ep.id}">
                    <div class="episode-number">${isPlaying ? '<i class="fas fa-volume-high"></i>' : index + 1}</div>
                    <div class="episode-info">
                        <div class="episode-title">${ep.title || 'Untitled Episode'}</div>
                        <div class="episode-desc">${utils.truncateText(ep.clean_description || ep.description, 80)}</div>
                    </div>
                    <div class="episode-date">${ep.formatted_date || 'Unknown'}</div>
                </div>
            `;
        }).join('');

        elements.episodesList.innerHTML = html;

        elements.episodesList.querySelectorAll('.episode-row').forEach(row => {
            row.addEventListener('click', () => {
                const index = parseInt(row.dataset.index);
                handlers.playEpisode(index);
            });
        });
    },

    updatePlayer() {
        if (!state.currentEpisode) {
            elements.trackName.textContent = 'Select an episode';
            elements.trackArtist.textContent = 'Brooke & Jeffrey';
            elements.playBtn.innerHTML = '<i class="fas fa-play"></i>';
            return;
        }

        const ep = state.currentEpisode;
        elements.trackName.textContent = utils.truncateText(ep.title, 40) || 'Unknown Episode';
        elements.trackArtist.textContent = CATEGORY_NAMES[ep.category] || ep.category || 'Brooke & Jeffrey';
        elements.playBtn.innerHTML = state.isPlaying ? 
            '<i class="fas fa-pause"></i>' : 
            '<i class="fas fa-play"></i>';
        
        const isLiked = state.likedEpisodes.has(ep.id);
        elements.trackLike.innerHTML = `<i class="${isLiked ? 'fas' : 'far'} fa-heart"></i>`;
        elements.trackLike.classList.toggle('active', isLiked);
        elements.heroLikeBtn.innerHTML = `<i class="${isLiked ? 'fas' : 'far'} fa-heart"></i>`;
        elements.heroLikeBtn.classList.toggle('active', isLiked);
    },

    updateProgress() {
        const audio = elements.audio;
        if (!audio.duration) return;

        const percent = (audio.currentTime / audio.duration) * 100;
        elements.progressFill.style.width = `${percent}%`;
        elements.currentTime.textContent = utils.formatTime(audio.currentTime);
        elements.totalTime.textContent = utils.formatTime(audio.duration);
    },

    updateShuffle() {
        elements.shuffleBtn.classList.toggle('active', state.isShuffle);
    },

    updateRepeat() {
        elements.repeatBtn.classList.toggle('active', state.isRepeat);
    },

    resetSkipIntroButton() {
        elements.skipIntroBtn.classList.remove('skip-used');
        elements.skipIntroBtn.innerHTML = '<span class="btn-text">Skip</span>';
    },

    markSkipIntroUsed() {
        elements.skipIntroBtn.classList.add('skip-used');
        elements.skipIntroBtn.innerHTML = '<i class="fas fa-check"></i><span class="btn-text">Skipped</span>';
        setTimeout(() => ui.resetSkipIntroButton(), 3000);
    }
};

// Handlers
const handlers = {
    async init() {
        elements.collapseBtn.addEventListener('click', () => ui.toggleSidebar());
        this.setupPlayerEvents();
        await this.loadInitialData();
    },

    async loadInitialData() {
        ui.showLoading();
        
        try {
            const catData = await api.fetchCategories();
            state.categories = catData.categories || [];
            ui.renderCategories(state.categories);
            
            await this.loadEpisodes('all');
            
            elements.audio.volume = state.volume;
            elements.volumeFill.style.width = `${state.volume * 100}%`;
        } catch (err) {
            console.error('Init error:', err);
            ui.showError(`Failed to load: ${err.message}`);
        }
    },

    async loadEpisodes(category) {
        state.isLoading = true;
        state.currentCategory = category;
        
        try {
            const data = await api.fetchEpisodes(category, 100);
            state.episodes = data.episodes || [];
            ui.renderEpisodes(state.episodes);
            ui.renderCategories(state.categories);
        } catch (err) {
            console.error('Load error:', err);
            ui.showError(`Failed to load episodes: ${err.message}`);
        } finally {
            state.isLoading = false;
        }
    },

    selectCategory(category) {
        if (state.isLoading) return;
        this.loadEpisodes(category);
        // Scroll episodes to top
        elements.episodesContainer.scrollTop = 0;
    },

    playEpisode(index) {
        if (index < 0 || index >= state.episodes.length) return;
        
        const episode = state.episodes[index];
        if (!episode || !episode.audio_url) {
            utils.showToast('Episode data incomplete', 'error');
            return;
        }
        
        state.currentEpisodeIndex = index;
        state.currentEpisode = episode;
        state.introSkipped = false;
        
        elements.audio.src = episode.audio_url;
        elements.audio.load();
        
        const onMetadata = () => {
            if (!state.introSkipped && elements.audio.duration > 120) {
                elements.audio.currentTime = 120;
                state.introSkipped = true;
                utils.showToast('Auto-skipped intro (+2:00)');
                ui.markSkipIntroUsed();
            }
            elements.audio.removeEventListener('loadedmetadata', onMetadata);
        };
        elements.audio.addEventListener('loadedmetadata', onMetadata);
        
        const playPromise = elements.audio.play();
        if (playPromise) {
            playPromise.catch(err => {
                utils.showToast('Playback failed. Click play to retry.', 'error');
            });
        }

        ui.updatePlayer();
        ui.renderEpisodes(state.episodes);
        ui.resetSkipIntroButton();
    },

    togglePlay() {
        if (!state.currentEpisode) {
            if (state.episodes.length > 0) {
                this.playEpisode(0);
            } else {
                utils.showToast('No episodes available', 'error');
            }
            return;
        }
        
        if (state.isPlaying) {
            elements.audio.pause();
        } else {
            elements.audio.play().catch(err => {
                utils.showToast('Playback failed', 'error');
            });
        }
    },

    seekBackward() {
        if (!elements.audio.currentTime) return;
        elements.audio.currentTime = Math.max(0, elements.audio.currentTime - 30);
        utils.showToast('-30 seconds');
    },

    seekForward() {
        if (!elements.audio.duration) return;
        elements.audio.currentTime = Math.min(elements.audio.duration, elements.audio.currentTime + 30);
        utils.showToast('+30 seconds');
    },

    skipIntro() {
        if (!elements.audio.duration) return;
        
        if (elements.audio.currentTime >= 120) {
            utils.showToast('Already past intro');
            return;
        }
        
        elements.audio.currentTime = Math.min(120, elements.audio.duration);
        state.introSkipped = true;
        utils.showToast('Skipped intro (+2:00)');
        ui.markSkipIntroUsed();
    },

    playNext() {
        if (!state.currentEpisode) return;
        
        if (state.isRepeat) {
            elements.audio.currentTime = 0;
            elements.audio.play();
            return;
        }

        let nextIndex;
        if (state.isShuffle) {
            nextIndex = Math.floor(Math.random() * state.episodes.length);
        } else {
            nextIndex = (state.currentEpisodeIndex + 1) % state.episodes.length;
        }
        
        this.playEpisode(nextIndex);
    },

    playPrevious() {
        if (!state.currentEpisode) return;
        
        if (elements.audio.currentTime > 3) {
            elements.audio.currentTime = 0;
            return;
        }
        
        const prevIndex = (state.currentEpisodeIndex - 1 + state.episodes.length) % state.episodes.length;
        this.playEpisode(prevIndex);
    },

    toggleShuffle() {
        state.isShuffle = !state.isShuffle;
        ui.updateShuffle();
    },

    toggleRepeat() {
        state.isRepeat = !state.isRepeat;
        ui.updateRepeat();
    },

    toggleLike() {
        if (!state.currentEpisode) return;
        
        const id = state.currentEpisode.id;
        if (state.likedEpisodes.has(id)) {
            state.likedEpisodes.delete(id);
            utils.showToast('Removed from Liked Episodes');
        } else {
            state.likedEpisodes.add(id);
            utils.showToast('Added to Liked Episodes');
        }
        
        ui.updatePlayer();
    },

    setupPlayerEvents() {
        elements.audio.addEventListener('play', () => {
            state.isPlaying = true;
            ui.updatePlayer();
        });

        elements.audio.addEventListener('pause', () => {
            state.isPlaying = false;
            ui.updatePlayer();
        });

        elements.audio.addEventListener('timeupdate', ui.updateProgress);
        elements.audio.addEventListener('ended', () => this.playNext());
        elements.audio.addEventListener('error', () => {
            utils.showToast('Audio failed to load', 'error');
            state.isPlaying = false;
            ui.updatePlayer();
        });

        elements.playBtn.addEventListener('click', () => this.togglePlay());
        elements.prevBtn.addEventListener('click', () => this.playPrevious());
        elements.nextBtn.addEventListener('click', () => this.playNext());
        elements.shuffleBtn.addEventListener('click', () => this.toggleShuffle());
        elements.repeatBtn.addEventListener('click', () => this.toggleRepeat());
        elements.trackLike.addEventListener('click', () => this.toggleLike());
        elements.heroLikeBtn.addEventListener('click', () => this.toggleLike());
        elements.heroPlayBtn.addEventListener('click', () => this.togglePlay());

        elements.seekBackBtn.addEventListener('click', () => this.seekBackward());
        elements.seekForwardBtn.addEventListener('click', () => this.seekForward());
        elements.skipIntroBtn.addEventListener('click', () => this.skipIntro());

        elements.progressBar.addEventListener('click', (e) => {
            const rect = elements.progressBar.getBoundingClientRect();
            const percent = (e.clientX - rect.left) / rect.width;
            elements.audio.currentTime = percent * elements.audio.duration;
        });

        elements.volumeBar.addEventListener('click', (e) => {
            const rect = elements.volumeBar.getBoundingClientRect();
            const percent = (e.clientX - rect.left) / rect.width;
            state.volume = Math.max(0, Math.min(1, percent));
            elements.audio.volume = state.volume;
            elements.volumeFill.style.width = `${state.volume * 100}%`;
        });

        elements.muteBtn.addEventListener('click', () => {
            if (elements.audio.volume > 0) {
                elements.audio.dataset.prevVolume = elements.audio.volume;
                elements.audio.volume = 0;
                elements.volumeFill.style.width = '0%';
                elements.muteBtn.innerHTML = '<i class="fas fa-volume-xmark"></i>';
            } else {
                const prev = parseFloat(elements.audio.dataset.prevVolume) || 0.8;
                elements.audio.volume = prev;
                elements.volumeFill.style.width = `${prev * 100}%`;
                elements.muteBtn.innerHTML = '<i class="fas fa-volume-high"></i>';
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT') return;
            
            switch(e.code) {
                case 'Space':
                    e.preventDefault();
                    this.togglePlay();
                    break;
                case 'ArrowLeft':
                    if (e.ctrlKey || e.metaKey) this.playPrevious();
                    else this.seekBackward();
                    break;
                case 'ArrowRight':
                    if (e.ctrlKey || e.metaKey) this.playNext();
                    else this.seekForward();
                    break;
                case 'KeyJ':
                    this.seekBackward();
                    break;
                case 'KeyL':
                    this.seekForward();
                    break;
            }
        });
    }
};

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => handlers.init());
} else {
    handlers.init();
}

window.podcastApp = { state, handlers, api };
