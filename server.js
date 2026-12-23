
const express = require('express');
const path = require('path');
const dotenv = require('dotenv');
const CryptoJS = require('crypto-js');
const fetch = require('node-fetch');
//const { error } = require('console');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const authKey = process.env.AUTH_KEY;
const secretKey = process.env.SECRET_KEY;
const userAgent = process.env.USER_AGENT;
const apiEndPoint = process.env.API_ENDPOINT;

const cache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

function getCached(key) {
  const entry = cache.get(key);
  if (!entry || Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key, data) {
  cache.set(key, {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS
  });
}

app.use(express.static(path.join(__dirname, 'public')));

// Shared authentication headers 
function generateAuthHeaders() {
  const apiHeaderTime = Math.floor(new Date().getTime() / 1000);
  const hash = CryptoJS.SHA1(authKey + secretKey + apiHeaderTime).toString(CryptoJS.enc.Hex);

  return {
    'User-Agent': userAgent,
    'X-Auth-Key': authKey,
    'X-Auth-Date': apiHeaderTime.toString(),
    'Authorization': hash
  }
}

// Helper function that will handle Podcast Index API request + caching 
async function fetchFromPodcastIndex(cacheKey, url, res) {
  res.set('Cache-Control', 'no-store')
  const cachedData = getCached(cacheKey);
  if (cachedData) {
    res.set('X-Cache', 'HIT')
    return res.json(cachedData);
  }
  const headers = generateAuthHeaders();
  try {
    const response = await fetch(url, { method: 'GET', headers });

    if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
      const data = await response.json();
      setCached(cacheKey, data);
      res.set('X-Cache', 'MISS');
      res.json(data);
    }
    else {
      const rawText = await response.text(); 
      console.log('Raw Response :', rawText);
      res.status(500).json({ error: 'Invalid response from API', rawText})
    }
  }  
    catch (error) {
    console.error('Error fetching API:', error.message);
    res.status(500).json({ error: error.message })
  }
}

// Search for podcast. 
app.get('/api/search',  (req, res) => {
  const query = req.query.q?.trim();
  if (!query) {
    return res.status(400).json('query parameter is need');
  }
  const cacheKey = `search:${query.toLowerCase()}`;
  const url = `${apiEndPoint}/search/byterm?q=${encodeURIComponent(query)}`;
  fetchFromPodcastIndex(cacheKey, url, res);
});

// Fetch episodes by iTunes ID
app.get('/api/episodes',  (req, res) => {
  const feedId = req.query.feedId || req.query.id;
  const type = req.query.type || 'itunes'
  const max = Math.min(Math.max(parseInt(req.query.max, 10) || 25, 1), 1000);

  if (!feedId) {
    return res.status(400).json('FeedID parameter is required');
  }
    const endpoint= type === 'feed' ? 'episodes/byfeedid' : 'episodes/byitunesid';
    const cacheKey = `episodes:${type}:${feedId}:${max}`;
    const url = `${apiEndPoint}/${endpoint}?id=${encodeURIComponent(feedId)}&max=${max}`;
    fetchFromPodcastIndex(cacheKey, url, res);
 });

 // Fetching Trending Podcast 
 app.get('/api/trending', (req, res) => {
    const max = Math.min(Math.max(parseInt(req.query.max, 10) || 20, 1), 100);
    const cat = req.query.cat?.trim() || '';
    const lang = req.query.lang?.trim() || 'en';

    const params = new URLSearchParams({ max: String(max), lang });
    if (cat) params.append('cat', cat);

    const cacheKey = `trending:${params.toString()}`;
    const url = `${apiEndPoint}/podcasts/trending?${params.toString()}`;
    fetchFromPodcastIndex(cacheKey, url, res);
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT} and is pointing to ${apiEndPoint}`)
})