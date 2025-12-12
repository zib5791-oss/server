const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();

// Izinkan semua origin (Player Custom Anda) mengakses ini
app.use(cors());

app.get('/stream', async (req, res) => {
    const videoUrl = req.query.url;
    const referer = req.query.referer;

    if (!videoUrl) return res.status(400).send('URL missing');

    // Header palsu untuk menipu server video
    const headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': referer || 'https://doodstream.com/',
        'Origin': referer ? new URL(referer).origin : 'https://doodstream.com'
    };

    // Teruskan Range header (penting agar bisa di-seek/loncat durasi)
    if (req.headers.range) {
        headers['Range'] = req.headers.range;
    }

    try {
        const response = await axios({
            method: 'get',
            url: videoUrl,
            headers: headers,
            responseType: 'stream',
            validateStatus: false // Jangan error jika status 206 (Partial Content)
        });

        // Teruskan header penting dari video asli ke player Anda
        const headToForward = ['content-length', 'content-type', 'content-range', 'accept-ranges'];
        headToForward.forEach(key => {
            if (response.headers[key]) {
                res.setHeader(key, response.headers[key]);
            }
        });

        // Kirim status code yang sesuai (200 atau 206 Partial Content)
        res.status(response.status);

        // Alirkan (Pipe) data video langsung ke user
        response.data.pipe(res);

    } catch (error) {
        console.error('Proxy Error:', error.message);
        res.status(500).send('Error fetching video');
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Proxy berjalan di port ${PORT}`));
