const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// --- SMART FINDER FUNCTION ---
// Automatically hunts through the API response to find the .mp4 link
function findVideoUrl(obj) {
  if (typeof obj === 'string' && obj.includes('.mp4')) return obj;
  if (typeof obj !== 'object' || obj === null) return null;
  for (let key in obj) {
    const result = findVideoUrl(obj[key]);
    if (result) return result;
  }
  return null;
}

app.post('/api/extract', async (req, res) => {
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  try {
    // Exact configuration from your RapidAPI snippet
    const options = {
      method: 'POST',
      url: 'https://instagram120.p.rapidapi.com/api/instagram/links',
      headers: {
        'Content-Type': 'application/json',
        'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 
        'X-RapidAPI-Host': 'instagram120.p.rapidapi.com'
      },
      data: {
        url: url // Sending the URL exactly as the API requests it
      }
    };

    // Fetch the data from RapidAPI
    const response = await axios.request(options);
    const rawData = response.data;

    // Use our smart finder to hunt down the video link
    const videoLink = findVideoUrl(rawData);

    if (!videoLink) {
      // If it can't find an MP4, log the raw data to the terminal so we can inspect it
      console.log("No MP4 found. Here is the raw API response:", JSON.stringify(rawData, null, 2));
      return res.status(404).json({ error: 'Could not find an MP4 video in the provided link. Check server logs.' });
    }

    // Send the clean, exact data back to Flutter!
    res.status(200).json({
      title: "Extracted Video", 
      downloadUrl: videoLink,
      format: "MP4",
      resolution: "HD" // Defaulting to HD, we can refine this later if needed
    });

  } catch (error) {
    const actualError = error.response ? error.response.data : error.message;
    console.error('API Error:', actualError);
    res.status(500).json({ error: 'Failed to extract video data.', details: actualError });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));