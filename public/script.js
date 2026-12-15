



addEventListener('DOMContentLoaded', () => {

    // Search
    const searchHistory = document.getElementById('searchHistory');
    const searchInput = document.getElementById('searchInput');
    const searchButton = document.getElementById('searchButton');
    const resetButton = document.getElementById('resetButton');
    const responseContainer = document.getElementById('response');
    const loader = document.getElementById('loader');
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
        searchInput.value = ''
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
        responseContainer.display = 'none';
    }
    // Hide Loader 
    function hideLoader() {
        loader.style.display = 'none';
        responseContainer.display = 'flex';
        responseContainer.scrollTo({
            top: 0
        });
    }

    // handle default image 
    function handleDefaultImage(img) {
        const defaultImage = './default-podcast.png';
        img.src = defaultImage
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
            }
        })


    }

    // lazy load after intial load 
    function lazyLoadReamingImage(start) {
        const remainingImages = Array.from(responseContainer.getElementsByTagName('img'.slice(25)));

        const lazyLoadObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    let image = entry.target;
                }
                if (img.datset.src) {
                    img.src = img.dataset.src;
                    img.onload = img.error() = () => {
                        if (img.complete && !img.naturalWidth) {
                            img = handleDefaultImage(img);

                        }
                        lazyLoadObserver.unobserve(img);
                    }

                }
                else {
                    img = handleDefaultImage(img);
                    lazyLoadObserver.unobserve(img);
                }
            })
        })
        remainingImages.forEach(img => {
            lazyLoadObserver.observe;
        })
    }


    // Search Podcast 
    async function searchPodcast() {
        const searchTerm = searchInput.value.trim();
        if (searchTerm) {
            saveSearchHistory(searchTerm);
            loadSearchHistory();
        }
        else {
            responseContainer.innerText = "Please enter a Podcast Title";
            return;
        }
        showLoader();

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
                            card.querySelector('img').dataset.src = card.querySelector('src');
                            card.querySelector('img').src = '';
                        }
                    }
                })
                handleImageLoad(25);
            }

            else {
                console.log("else block:", data.feeds);
                responseContainer.innerText = "Results not found.";

            }



        } catch (error) {
            console.error("Fetch failed:", error);
            responseContainer.innerText = `Error: ${error.message}`;
        }
        //hideLoader();
    }

    // Create Podcast Cared 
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

        const description = document.createElement('p')
        description.innerText = podcast.description;

        const episodeCount = document.createElement('p')
        episodeCount.className = 'episode-count'
        episodeCount.innerText = `Episode : ${podcast.episodeCount}`;

        const publishedDate = document.createElement('p');
        publishedDate.className = 'pub-date';
        publishedDate.innerText = `Most Recent Episode : ${podcast.newestItemPubdate ? formatDate(podcast.newestItemPubdate) : 'Not Available'}`;

        content.appendChild(title);
        content.appendChild(description);
        content.appendChild(episodeCount);
        content.appendChild(publishedDate);

        card.appendChild(img);
        card.appendChild(content);

        card.addEventListener('click', () => { loadEpisode(podcast.itunesId, podcast.episodeCount) });

        return card;
    }
    // load episodes
    async function loadEpisode(feedId, count) {
        if (!feedId) return;

        showLoader();
        try {
            const response = await fetch(`/api/episodes?feedId=${encodeURIComponent(feedId)}&max=${count}`);
            const data = await response.json();
            console.log("API Data:", data);
            responseContainer.textContent = '';

            if (data.items && data.items.length > 0) {
                console.log("Episodes :", data.items);
                data.items.forEach((episode, index) => {
                    const card = createEpisodeCard(episode);
                    responseContainer.appendChild(card);

                    if (index >= 25) {
                        card.querySelector('img').dataset.src = card.querySelector('src');
                        card.querySelector('img').src = '';
                    }
                });

                handleImageLoad(25);

            }

            else {
                console.log("else block:", data.feeds);
                responseContainer.innerText = "Results not found.";

            }

        }

        catch (error) {
            console.error("Fetch failed:", error);
            responseContainer.innerText = `Error: ${error.message}`;
        }
        //hideLoader();
    }


    // Create Episode Cared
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
        })

        const queueBtnIcon = document.createElement('i');
        queueBtnIcon.className = 'fas fa-list mr-10';
        queueBtnIcon.title = 'Add to Queue';
        queueBtnIcon.addEventListener('click', () => {
            console.log("Queue Episode", episode);
        })



        const description = document.createElement('p')
        description.innerHTML = episode.description;

        const publishedDate = document.createElement('p');
        publishedDate.className = 'pub-date pub-date alt';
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



    // Navigation 
    const searchLink = document.getElementById('searchLink');
    const listenhLink = document.getElementById('listenLink');
    const searchContainer = document.querySelector('.search-container');
    const mainContainer = document.querySelector('.main-container');
    const playerContainer = document.querySelector('.player-container');
    const queueContainer = document.querySelector('.queue');

    searchLink.addEventListener('click', navigateToSearch);
    listenhLink.addEventListener('click', navigateToPlayer);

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
    const player = document.getElementById('player')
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
        });
    }
    // Format Time 

    function formatTime(time, elName) {
        // Calculate Time 
        const hours = Math.floor(time / 3600);
        const minutes = Math.floor((time % 3600) / 60);
        let seconds = Math.floor(time % 60);

        // format seconds
        if (seconds < 10) seconds = `0${seconds}`;

        // format minutes 
        const formattedMinutes = hours > 0 && minutes < 10 ? `0${minutes}` : minutes;

        // Display the time on the player in hours:minutes:seconds or minutes:seconds
        if (time) {
            elName.textContent = hours > 0 ? `${hours}:${formattedMinutes}:${seconds}` : `${minutes}:${seconds}`;
        }
    }

    // Skip forward  or go backwards 15 seconds 
    function skipTime(amount) {
        player.currentTime = Math.max(0, Math.min(player.duration, player.currentTime + amount));
    }


    // Update Progress Bar & Time
    function updateProgressBar(e) {

        const { duration, currentTime } = e.srcElement;
        // Update progress bar width
        const progressPercent = (currentTime / duration) * 100;
        progress.style.width = `${progressPercent}%`;

        // Format Time 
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
    // Check if screen is 1025px

    // Save Player state to local storage every 5 seconds 
    function isOnMoblieDevice(){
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

    }, 5000)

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
            //player.duration = savedState.duration;
            formatTime(savedState.duration, durationEl);
            progress.style.width = `${(savedState.currentTime / savedState.duration) * 100}%`;
            if(isOnMoblieDevice()) navigateToPlayer(); 

        }

    }

    // on startup 
    loadplayerState(); 
});