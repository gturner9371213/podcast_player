

addEventListener('DOMContentLoaded', () => {

    // Search
    const searchHistory = document.getElementById('searchHistory');
    const searchInput = document.getElementById('searchInput');
    const searchButton = document.getElementById('searchButton');
    const resetButton = document.getElementById('resetButton');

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

    resetButton.addEventListener('click',()=>{
        localStorage.removeItem('searchHistory');
        resetHistory();
        searchInput.value = '';
    });

    loadSearchHistory();

    function searchPodcast() {
        const searchTerm = searchInput.value.trim();
        if (searchTerm) {
            console.log('Search : ', searchTerm);
            saveSearchHistory(searchTerm);
            loadSearchHistory();
        }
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