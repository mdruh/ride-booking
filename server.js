const express = require('express');
const cors = require('cors');
const { execFile } = require('child_process');

const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get('/', (req, res) => {
    res.json({ status: 'ok', message: 'Rwein Video API is running!' });
});

// Cobalt-compatible POST endpoint so your HTML works seamlessly
app.post('/', (req, res) => {
    const { url, videoQuality, downloadMode } = req.body;

    if (!url) {
        return res.status(400).json({ status: 'error', error: { code: 'URL missing' } });
    }

    const isAudio = downloadMode === 'audio';
    const quality = videoQuality || '720';

    // Select format for yt-dlp
    const args = isAudio
        ? ['-g', '-f', 'bestaudio[ext=m4a]/bestaudio', '--no-playlist', url]
        : ['-g', '-f', `best[height<=${quality}][ext=mp4]/best[ext=mp4]/best`, '--no-playlist', url];

    execFile('yt-dlp', args, { timeout: 25000 }, (error, stdout, stderr) => {
        if (error || !stdout.trim()) {
            return res.status(500).json({
                status: 'error',
                error: { code: stderr ? stderr.slice(0, 120) : 'Could not extract video' }
            });
        }

        const directUrl = stdout.trim().split('\n')[0];

        res.json({
            status: 'tunnel',
            url: directUrl,
            filename: `Rwein_${Date.now()}.${isAudio ? 'mp3' : 'mp4'}`
        });
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Rwein API running on port ${PORT}`);
});
