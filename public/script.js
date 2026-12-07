// Navigation 
const searchLink = document.getElementById('searchLink');
const listenhLink = document.getElementById('listenLink');
const searchContainer= document.querySelector('.search-container');
const mainContainer = document.querySelector('.main-container');
const playerContainer = document.querySelector('.player-container');
const queueContainer =document.querySelector('.queue');

searchLink.addEventListener('click',navigateToSearch);
listenhLink.addEventListener('click',navigateToPlayer);

function navigateToSearch(){
    searchContainer.style.display = 'flex'; 
    mainContainer.style.display = 'flex'; 
    playerContainer.style.display = 'none'; 
    queueContainer.style.display = 'none'; 
    searchLink.classList.add('selected');
    listenhLink.classList.remove('selected');

}

function navigateToPlayer(){
    searchContainer.style.display = 'none'; 
    mainContainer.style.display = 'none'; 
    playerContainer.style.display = 'flex'; 
    queueContainer.style.display = 'flex'; 
    searchLink.classList.remove('selected');
    listenhLink.classList.add('selected');

}