
const express = require('express');
const path = require('path');
const dotenv = require('dotenv');
const CryptoJS = require('crypto-js');
const fetch = require('node-fetch');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const authKey = process.env.AUTH_KEY;
const secretKey = process.env.SECRET_KEY;
const userAgent = process.env.USER_AGENT;
const apiEndPoint = process.env.API_ENDPOINT;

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
// Search for podcast. 
app.get('/api/search', async (req, res) => {
  const query = req.query.q;
  if (!query) {
    return res.status(400).json('query parameter is need');
  }
  const headers = generateAuthHeaders();

  try {
    const response = await fetch(`${apiEndPoint}/search/byterm?q=${encodeURIComponent(query)}`, {
      method: 'GET',
      headers: headers
    });

    if (response.ok && response.headers.get('content-type').includes('application/json')) {
      const data = await response.json();
      res.json(data);
    }
    else {
      const rawText = await response.text()
      console.log('Raw Respnse :', rawText)
      res.status(500).json('Invalid Response from API', rawText)

    }

  }
  catch (error) {
    console.error('Error fetching API:', error.message);
    res.status(500).json({ error: error.message })
  }
});

// /episodes/byitunesid?id=6806277423

// Fetch episodes by itunesID 

// Fetch episodes by iTunes ID
app.get('/api/episodes', async (req, res) => {
  const feedId = req.query.feedId || req.query.id;
  const max = req.query.max || 1000;

  if (!feedId) {
    return res.status(400).json('FeedID parameter is required');
  }

  const headers = generateAuthHeaders();

  try {
    const response = await fetch(
      `${apiEndPoint}/episodes/byitunesid?id=${encodeURIComponent(feedId)}&max=${encodeURIComponent(max)}`,
      {
        method: 'GET',
        headers: headers,
      }
    );

    if (response.ok && response.headers.get('content-type').includes('application/json')) {
      const data = await response.json();
      res.json(data);
    } else {
      const rawText = await response.text();
      console.log('Raw Response:', rawText);
      res.status(500).json({ error: 'Invalid Response from API', details: rawText });
    }
  } catch (error) {
    console.error('Error fetching API:', error.message);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT} and is pointing to ${apiEndPoint}`)
})