addEventListener('DOMContentLoaded', () => {

    // Search
    const searchHistory = document.getElementById('searchHistory');
    const searchInput = document.getElementById('searchInput');
    const searchButton = document.getElementById('searchButton');
    const resetButton = document.getElementById('resetButton');
    const responseContainer = document.getElementById('response');
    const loader = document.getElementById('loader');
    const queueContainer = document.querySelector('.queue');

    // Track queued episodes in memory
    let queueItems = [];

    // Episode filter, sort & pagination state
    const episodeControls = document.getElementById('episodeControls');
    const episodeFilter = document.getElementById('episodeFilter');
    const episodeSort = document.getElementById('episodeSort');
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    const EPISODES_PER_PAGE = 25;
    let currentEpisodes = [];
    let visibleEpisodeCount = EPISODES_PER_PAGE;

    // reset Search History 
    function resetHistory() {
        searchHistory.innerText = '';
        const option = document.createElement('option');
        option.value = '';
        option.textContent = "Select a Previous Search";
        searchHistory.appendChild(option);
    }

    // Load the search history 
    function loadSearchHistory() {
        let savedSearches = JSON.parse(localStorage.getItem('searchHistory')) || [];
        resetHistory();
        savedSearches.forEach(searchTerm => {
            const option = document.createElement('option');
            option.value = searchTerm;
            option.textContent = searchTerm;
            searchHistory.appendChild(option);
        });
    }

    // Save search history to local storage
    function saveSearchHistory(searchTerm) {
        let savedSearches = JSON.parse(localStorage.getItem('searchHistory')) || [];
        if (!savedSearches.includes(searchTerm)) {
            savedSearches.push(searchTerm);
            localStorage.setItem('searchHistory', JSON.stringify(savedSearches));
        }
    }

    searchHistory.addEventListener('change', () => {
        const selectedSearches = searchHistory.value;
        if (selectedSearches) {
            searchInput.value = selectedSearches;
            searchPodcast();
        }
    });

    searchButton.addEventListener('click', searchPodcast);
    searchInput.addEventListener('keypress', (event) => {
        if (event.key == 'Enter') {
            searchPodcast();
        }
    });

    searchInput.addEventListener('focus', () => {
        searchInput.value = ('');
    });

    resetButton.addEventListener('click', () => {
        localStorage.removeItem('searchHistory');
        resetHistory();
        searchInput.value = '';
    });

    loadSearchHistory();

    // format Date 
    function formatDate(timestamp) {
        const date = new Date(timestamp * 1000);
        return date.toLocaleDateString();
    }

    // show loader
    function showLoader() {
        loader.style.display = 'flex';
        responseContainer.style.display = 'none';
    }

    // Hide Loader 
    function hideLoader() {
        loader.style.display = 'none';
        responseContainer.style.display = 'flex';
        responseContainer.scrollTo({
            top: 0
        });
    }

    // handle default image 
    function handleDefaultImage(img) {
        const defaultImage = './default-podcast.png';
        img.src = defaultImage;
        return img;
    }

    function handleImageLoad(limit) {
        const images = responseContainer.getElementsByTagName('img');
        let imageLoad = Math.min(images.length, limit);

        if (imageLoad == 0) {
            hideLoader();
            return;
        }

        Array.from(images).slice(0, limit).forEach(img => {
            img.onload = img.onerror = () => {
                imageLoad--;
                if (img.complete && !img.naturalWidth) {
                    img = handleDefaultImage(img);
                }
                if (imageLoad == 0) {
                    hideLoader();
                    lazyLoadReamingImage(limit);
                }
            };
        });
    }

    // lazy load after initial load 
    function lazyLoadReamingImage(start) {
        const remainingImages = Array.from(responseContainer.getElementsByTagName('img')).slice(start);

        const lazyLoadObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    let img = entry.target;
                    if (img.dataset.src) {
                        img.src = img.dataset.src;
                        img.onload = img.onerror = () => {
                            if (img.complete && !img.naturalWidth) {
                                img = handleDefaultImage(img);
                            }
                            lazyLoadObserver.unobserve(img);
                        };
                    } else {
                        img = handleDefaultImage(img);
                        lazyLoadObserver.unobserve(img);
                    }
                }
            });
        });

        remainingImages.forEach(img => {
            lazyLoadObserver.observe(img);
        });
    }

    // Search Podcast 
    async function searchPodcast() {
        const searchTerm = searchInput.value.trim();
        if (searchTerm) {
            saveSearchHistory(searchTerm);
            loadSearchHistory();
        } else {
            responseContainer.innerText = "Please enter a Podcast Title";
            return;
        }
        showLoader();
        episodeControls.style.display = 'none';
        loadMoreBtn.style.display = 'none';

        try {
            const response = await fetch(`/api/search?q=${encodeURIComponent(searchTerm)}`);
            const data = await response.json();

            responseContainer.textContent = '';
            const titles = new Set();

            if (data.feeds && data.feeds.length > 0) {
                data.feeds.forEach((podcast, index) => {
                    if (podcast.episodeCount > 0 && !titles.has(podcast.title)) {
                        titles.add(podcast.title);
                        const card = createCard(podcast);
                        responseContainer.appendChild(card);

                        if (index >= 25) {
                            const cardImg = card.querySelector('img');
                            cardImg.dataset.src = cardImg.src;
                            cardImg.src = '';
                        }
                    }
                });
                handleImageLoad(25);
            } else {
                console.log("else block:", data.feeds);
                responseContainer.innerText = "Results not found.";
                hideLoader();
            }
        } catch (error) {
            console.error("Fetch failed:", error);
            responseContainer.innerText = `Error: ${error.message}`;
            hideLoader();
        }
    }

    // Load Trending Podcasts on startup
    async function loadTrendingPodcasts(category = '') {
        showLoader();
        episodeControls.style.display = 'none';
        loadMoreBtn.style.display = 'none';
        try {
            const params = new URLSearchParams({ max: '20' });
            if (category) params.append('cat', category);

            const response = await fetch(`/api/trending?${params.toString()}`);
            const data = await response.json();

            responseContainer.textContent = '';

            if (data.feeds && data.feeds.length > 0) {
                data.feeds.forEach((podcast, index) => {
                    const card = createCard(podcast);
                    responseContainer.appendChild(card);

                    if (index >= 25) {
                        const cardImg = card.querySelector('img');
                        cardImg.dataset.src = cardImg.src;
                        cardImg.src = '';
                    }
                });
                handleImageLoad(25);
            } else {
                responseContainer.innerText = 'No trending podcasts found.';
                hideLoader();
            }
        } catch (error) {
            console.error('Trending fetch failed:', error);
            responseContainer.innerText = `Error: ${error.message}`;
            hideLoader();
        }
    }

    // Create Podcast Card 
    function createCard(podcast) {
        const card = document.createElement('div');
        card.className = 'card pointer';

        const img = document.createElement('img');
        img.src = podcast.image || './default-podcast.png';
        img.alt = podcast.title;
        img.onerror = () => {
            img.src = './default-podcast.png';
        };

        const content = document.createElement('div');
        content.className = 'card-content';

        const title = document.createElement('h3');
        title.innerText = podcast.title;

        const description = document.createElement('p');
        description.innerText = podcast.description;

        content.appendChild(title);
        content.appendChild(description);

        if (podcast.episodeCount) {
            const episodeCount = document.createElement('p');
            episodeCount.className = 'episode-count';
            episodeCount.innerText = `Episode : ${podcast.episodeCount}`;
            content.appendChild(episodeCount);
        }

        const publishedTimeStamp = podcast.newestItemPubdate || podcast.newestItemPublishTime;
        const publishedDate = document.createElement('p');
        publishedDate.className = 'pub-date';
        publishedDate.innerText = `Most Recent Episode : ${publishedTimeStamp ? formatDate(publishedTimeStamp) : 'Not Available'}`;
        content.appendChild(publishedDate);

        card.appendChild(img);
        card.appendChild(content);

        // Fall back to Podcast Index feed id when itunesId is null
        const id = podcast.itunesId || podcast.id;
        const idType = podcast.itunesId ? 'itunes' : 'feed';
        card.addEventListener('click', () => {
            loadEpisode(id, podcast.episodeCount || 25, idType);
        });

        return card;
    }

    // Render filtered, sorted & paginated episodes
    function renderEpisodes() {
        const query = episodeFilter.value.trim().toLowerCase();
        const sortOrder = episodeSort.value;

        const filtered = currentEpisodes.filter(ep => {
            const title = (ep.title || '').toLowerCase();
            const desc = (ep.description || '').toLowerCase();
            return title.includes(query) || desc.includes(query);
        });

        filtered.sort((a, b) => {
            const dateA = a.datePublished || 0;
            const dateB = b.datePublished || 0;
            return sortOrder === 'oldest' ? dateA - dateB : dateB - dateA;
        });

        responseContainer.textContent = '';
        const toShow = filtered.slice(0, visibleEpisodeCount);

        if (toShow.length > 0) {
            toShow.forEach((episode, index) => {
                const card = createEpisodeCard(episode);
                responseContainer.appendChild(card);

                if (index >= 25) {
                    const cardImg = card.querySelector('img');
                    cardImg.dataset.src = cardImg.src;
                    cardImg.src = '';
                }
            });
            handleImageLoad(25);
        } else {
            responseContainer.innerText = 'No episodes match your filter.';
            hideLoader();
        }

        const remaining = filtered.length - toShow.length;
        if (remaining > 0) {
            loadMoreBtn.style.display = 'block';
            loadMoreBtn.textContent = `Load More Episodes (${remaining} remaining)`;
        } else {
            loadMoreBtn.style.display = 'none';
        }
    }

    episodeFilter.addEventListener('input', () => {
        visibleEpisodeCount = EPISODES_PER_PAGE;
        renderEpisodes();
    });

    episodeSort.addEventListener('change', () => {
        visibleEpisodeCount = EPISODES_PER_PAGE;
        renderEpisodes();
    });

    loadMoreBtn.addEventListener('click', () => {
        visibleEpisodeCount += EPISODES_PER_PAGE;
        renderEpisodes();
    });

    // load episodes
    // load episodes
    async function loadEpisode(feedId, count = 25, type = 'itunes') {
        if (!feedId) return;

        showLoader();
        try {
            const response = await fetch(
                `/api/episodes?feedId=${encodeURIComponent(feedId)}&max=${count}&type=${type}`
            );
            const data = await response.json();
            console.log("API Data:", data);
            responseContainer.textContent = '';

            if (data.items && data.items.length > 0) {
                currentEpisodes = data.items;
                episodeFilter.value = '';
                episodeSort.value = 'newest';
                visibleEpisodeCount = EPISODES_PER_PAGE;
                episodeControls.style.display = 'flex';
                renderEpisodes();
            } else {
                console.log("else block:", data);
                responseContainer.innerText = "Results not found.";
                hideLoader();
            }
        } catch (error) {
            console.error("Fetch failed:", error);
            responseContainer.innerText = `Error: ${error.message}`;
            hideLoader();
        }
    }
    // Create Episode Card
    function createEpisodeCard(episode) {
        const card = document.createElement('div');
        card.className = 'card';

        const img = document.createElement('img');
        img.src = episode.image || episode.feedImage || './default-podcast.png';
        img.alt = episode.title;
        img.onerror = () => {
            img.src = './default-podcast.png';
        };

        const content = document.createElement('div');
        content.className = 'card-content';

        const title = document.createElement('h3');
        title.innerText = episode.title;

        const iconContainer = document.createElement('div');
        iconContainer.className = 'icon-container';

        const playBtnIcon = document.createElement('i');
        playBtnIcon.className = 'fas fa-play-circle mr-10';
        playBtnIcon.title = 'Play Podcast';
        playBtnIcon.addEventListener('click', () => {
            console.log("Played Episode", episode);
            loadPodcast(episode);
        });

        const queueBtnIcon = document.createElement('i');
        queueBtnIcon.className = 'fas fa-list mr-10';
        queueBtnIcon.title = 'Add to Queue';
        queueBtnIcon.addEventListener('click', () => {
            console.log("Queue Episode", episode);
            addToQueue(episode);
        });

        const description = document.createElement('p');
        description.innerHTML = episode.description;

        const publishedDate = document.createElement('p');
        publishedDate.className = 'pub-date pub-date-alt';
        publishedDate.innerText = `Published : ${episode.datePublished ? formatDate(episode.datePublished) : 'Not Available'}`;

        iconContainer.appendChild(playBtnIcon);
        iconContainer.appendChild(queueBtnIcon);
        iconContainer.appendChild(publishedDate);

        content.appendChild(title);
        content.appendChild(iconContainer);
        content.appendChild(description);

        card.appendChild(img);
        card.appendChild(content);

        return card;
    }

    // Adding Item to Queue 
    function addToQueue(episode, shouldSave = true) {
        const card = document.createElement('div');
        card.className = 'queue-item';

        const img = document.createElement('img');
        img.src = episode.image || episode.feedImage || './default-podcast.png';
        img.alt = episode.title;

        const content = document.createElement('div');
        content.className = 'queue-content';

        const title = document.createElement('h3');
        title.innerText = episode.title;

        const iconContainer = document.createElement('div');
        iconContainer.className = 'icon-container';

        const playBtnIcon = document.createElement('i');
        playBtnIcon.className = 'fas fa-play-circle mb-10';
        playBtnIcon.title = 'Play Podcast';
        playBtnIcon.addEventListener('click', () => {
            console.log('Episode played:', episode);
            loadPodcast(episode);
        });

        const removeBtnIcon = document.createElement('i');
        removeBtnIcon.className = 'fas fa-trash-alt';
        removeBtnIcon.title = 'Remove from Queue';
        removeBtnIcon.addEventListener('click', () => {
            console.log('Episode deleted:', episode);
            deleteFromQueue(episode);
        });

        iconContainer.appendChild(playBtnIcon);
        iconContainer.appendChild(removeBtnIcon);

        content.appendChild(title);
        content.appendChild(iconContainer);

        card.appendChild(img);
        card.appendChild(content);

        queueContainer.appendChild(card);

        if (shouldSave) {
            saveQueue(episode);
        }
    }

    // Delete item from queue
    function deleteFromQueue(episode) {
        queueItems = queueItems.filter(item => item.title !== episode.title);
        localStorage.setItem('queue', JSON.stringify(queueItems));

        const queueElements = document.querySelectorAll('.queue-item');
        queueElements.forEach(item => {
            const title = item.querySelector('h3').innerText;
            if (title === episode.title) item.remove();
        });
    }

    // Save item to queue
    function saveQueue(episode) {
        queueItems.push(episode);
        localStorage.setItem('queue', JSON.stringify(queueItems));
    }

    // Load saved queue from local storage
    function loadQueue() {
        const savedQueue = JSON.parse(localStorage.getItem('queue')) || [];
        queueItems = savedQueue;
        savedQueue.forEach(episode => addToQueue(episode, false));
    }

    // Navigation 
    const homeLink = document.getElementById('homeLink');
    const searchLink = document.getElementById('searchLink');
    const listenhLink = document.getElementById('listenLink');
    const searchContainer = document.querySelector('.search-container');
    const mainContainer = document.querySelector('.main-container');
    const playerContainer = document.querySelector('.player-container');

    homeLink.addEventListener('click', navigateToHome);
    searchLink.addEventListener('click', navigateToSearch);
    listenhLink.addEventListener('click', navigateToPlayer);

    function navigateToHome() {
        searchInput.value = '';
        episodeControls.style.display = 'none';
        loadMoreBtn.style.display = 'none';
        if (isOnMoblieDevice()) {
            navigateToSearch();
        } else {
            searchLink.classList.add('selected');
            listenhLink.classList.remove('selected');
        }
        loadTrendingPodcasts();
    }

    function navigateToSearch() {
        searchContainer.style.display = 'flex';
        mainContainer.style.display = 'flex';
        playerContainer.style.display = 'none';
        queueContainer.style.display = 'none';
        searchLink.classList.add('selected');
        listenhLink.classList.remove('selected');
    }

    function navigateToPlayer() {
        searchContainer.style.display = 'none';
        mainContainer.style.display = 'none';
        playerContainer.style.display = 'flex';
        queueContainer.style.display = 'flex';
        searchLink.classList.remove('selected');
        listenhLink.classList.add('selected');
    }

    // Player -----------------------// 
    const image = document.getElementById('image');
    const title = document.getElementById('title');
    const datePublished = document.getElementById('datePublished');
    const player = document.getElementById('player');
    const currentTimeEl = document.getElementById('current-time');
    const durationEl = document.getElementById('duration');
    const progress = document.getElementById('progress');
    const progressContainer = document.getElementById('progress-container');
    const prevBtn = document.getElementById('prev');
    const playBtn = document.getElementById('play');
    const nextBtn = document.getElementById('next');

    // Check if Playing
    let isPlaying = false;

    // Play
    function playPodcast() {
        isPlaying = true;
        playBtn.classList.replace('fa-play', 'fa-pause');
        playBtn.setAttribute('title', 'Pause');
        player.play();
    }

    // Pause
    function pausePodcast() {
        isPlaying = false;
        playBtn.classList.replace('fa-pause', 'fa-play');
        playBtn.setAttribute('title', 'Play');
        player.pause();
    }

    // Play or Pause Event Listener
    playBtn.addEventListener('click', () => (isPlaying ? pausePodcast() : playPodcast()));

    // Update Podcast Container
    function loadPodcast(episode) {
        currentTimeEl.style.display = 'none';
        durationEl.style.display = 'none';

        title.textContent = episode.title;
        datePublished.textContent = `${episode.datePublished ? formatDate(episode.datePublished) : 'Not Available'}`;
        player.src = episode.enclosureUrl;
        image.src = episode.image || episode.feedImage || './default-podcast.png';

        // Reset Player 
        player.currentTime = 0;
        progress.classList.add('loading');
        currentTimeEl.textContent = '0:00';

        player.addEventListener('loadedmetadata', () => {
            const duration = player.duration;
            currentTimeEl.style.display = 'block';
            durationEl.style.display = 'block';
            formatTime(duration, durationEl);
            progress.classList.remove('loading');
            playPodcast();
            player.playbackRate = currentSpeed;
            updateMediaSession(episode);
        }, { once: true });
    }

    // Format Time 
    function formatTime(time, elName) {
        const hours = Math.floor(time / 3600);
        const minutes = Math.floor((time % 3600) / 60);
        let seconds = Math.floor(time % 60);

        if (seconds < 10) seconds = `0${seconds}`;
        const formattedMinutes = hours > 0 && minutes < 10 ? `0${minutes}` : minutes;

        if (time) {
            elName.textContent = hours > 0 ? `${hours}:${formattedMinutes}:${seconds}` : `${minutes}:${seconds}`;
        }
    }

    // Skip forward or go backwards 15 seconds 
    function skipTime(amount) {
        player.currentTime = Math.max(0, Math.min(player.duration, player.currentTime + amount));
    }

    // Update Progress Bar & Time
    function updateProgressBar(e) {
        const { duration, currentTime } = e.srcElement;
        const progressPercent = (currentTime / duration) * 100;
        progress.style.width = `${progressPercent}%`;

        formatTime(duration, durationEl);
        formatTime(currentTime, currentTimeEl);
    }

    // Set Progress Bar
    function setProgressBar(e) {
        const width = this.clientWidth;
        const clickX = e.offsetX;
        const { duration } = player;
        player.currentTime = (clickX / width) * duration;
    }

    // Event Listeners
    player.addEventListener('timeupdate', updateProgressBar);
    progressContainer.addEventListener('click', setProgressBar);
    prevBtn.addEventListener('click', () => skipTime(-15));
    nextBtn.addEventListener('click', () => skipTime(15));

    // Playback Speed & Sleep Timer -----------//
    const speedBtn = document.getElementById('speedBtn');
    const sleepTimerSelect = document.getElementById('sleepTimer');


    const speeds = [1, 1.25, 1.5, 1.75, 2];
    let currentSpeed = parseFloat(localStorage.getItem('playbackSpeed')) || 1;
    let sleepTimeoutId = null;
    let sleepOnEnd = false;

    const restartBtn = document.getElementById('restartBtn');
    restartBtn.addEventListener('click', () => {
        if (!player.src) return;
        player.currentTime = 0;
        progress.style.width = '0%';
        formatTime(0, currentTimeEl);
        if (!isPlaying) playPodcast();
    });

    function applyPlaybackSpeed(speed) {
        currentSpeed = speed;
        player.playbackRate = speed;
        speedBtn.textContent = `${speed}x`;
        speedBtn.classList.toggle('active', speed !== 1);
        localStorage.setItem('playbackSpeed', speed);
    }

    speedBtn.addEventListener('click', () => {
        const currentIndex = speeds.indexOf(currentSpeed);
        const nextIndex = (currentIndex + 1) % speeds.length;
        applyPlaybackSpeed(speeds[nextIndex]);
    });

    function clearSleepTimer() {
        if (sleepTimeoutId) {
            clearTimeout(sleepTimeoutId);
            sleepTimeoutId = null;
        }
        sleepOnEnd = false;
        sleepTimerSelect.classList.remove('active');
    }

    sleepTimerSelect.addEventListener('change', () => {
        clearSleepTimer();
        const value = sleepTimerSelect.value;

        if (value === 'end') {
            sleepOnEnd = true;
            sleepTimerSelect.classList.add('active');
        } else if (value !== '0') {
            const minutes = parseInt(value, 10);
            sleepTimerSelect.classList.add('active');
            sleepTimeoutId = setTimeout(() => {
                pausePodcast();
                sleepTimerSelect.value = '0';
                clearSleepTimer();
            }, minutes * 60 * 1000);
        }
    });

    player.addEventListener('ended', () => {
        if (sleepOnEnd) {
            pausePodcast();
            sleepTimerSelect.value = '0';
            clearSleepTimer();
        }
    });

    // Media Session API (Hardware Keys & OS Controls) -----//
    function updateMediaSession(episode) {
        if (!('mediaSession' in navigator)) return;

        const artworkUrl = episode.image || episode.feedImage || './default-podcast.png';

        navigator.mediaSession.metadata = new MediaMetadata({
            title: episode.title || 'Podcast Episode',
            artist: episode.feedTitle || datePublished.textContent || 'Podcast Player',
            artwork: [{ src: artworkUrl, sizes: '512x512', type: 'image/png' }]
        });

        navigator.mediaSession.setActionHandler('play', playPodcast);
        navigator.mediaSession.setActionHandler('pause', pausePodcast);
        navigator.mediaSession.setActionHandler('seekbackward', () => skipTime(-15));
        navigator.mediaSession.setActionHandler('seekforward', () => skipTime(15));
        navigator.mediaSession.setActionHandler('seekto', (details) => {
            if (details.seekTime !== undefined && Number.isFinite(player.duration)) {
                player.currentTime = details.seekTime;
            }
        });
    }

    // Save Player state to local storage every 5 seconds 
    function isOnMoblieDevice() {
        return window.innerWidth < 1025;
    }

    setInterval(() => {
        if (isPlaying) {
            const playerState = {
                title: title.textContent,
                datePublished: datePublished.textContent,
                currentTime: player.currentTime,
                duration: player.duration,
                image: image.src,
                src: player.src
            };
            localStorage.setItem('playerState', JSON.stringify(playerState));
        }
    }, 5000);

    // load saved player state from local storage
    function loadplayerState() {
        const savedState = JSON.parse(localStorage.getItem('playerState'));
        if (savedState) {
            title.textContent = savedState.title;
            datePublished.textContent = savedState.datePublished;
            player.src = savedState.src;
            image.src = savedState.image;
            player.currentTime = savedState.currentTime;
            formatTime(savedState.currentTime, currentTimeEl);
            formatTime(savedState.duration, durationEl);
            progress.style.width = `${(savedState.currentTime / savedState.duration) * 100}%`;
            if (isOnMoblieDevice()) navigateToPlayer();
        }
    }

    // on startup 

    loadplayerState();
    loadQueue();
    loadTrendingPodcasts()
    applyPlaybackSpeed(currentSpeed);
});