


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
    function hideLoader(){
        loader.style.display = 'none';
        responseContainer.display = 'flex';
    }


    // Search Podcast 
    async function searchPodcast() {
        const searchTerm = searchInput.value.trim();
        if (searchTerm) {
            //console.log('Search :', searchTerm);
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
            console.log("API Data:", data);
            responseContainer.textContent = '';

            if (data.feeds && data.feeds.length > 0) {
                data.feeds.forEach(podcast => {
                    const card = createCard(podcast);
                    responseContainer.appendChild(card);
                })
            }

            else {
                console.log("else block:", data.feeds);
                responseContainer.innerText = "Results not found.";
               
            }



        } catch (error) {
            console.error("Fetch failed:", error);
            responseContainer.innerText = `Error: ${error.message}`;
        }
        hideLoader();
    }

    // Create Podcast Cared 
    function createCard(podcast) {
        const card = document.createElement('div');
        card.className = 'card';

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
});