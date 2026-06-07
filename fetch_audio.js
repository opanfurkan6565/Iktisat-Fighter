const https = require('https');
const fs = require('fs');

const url = "https://pixabay.com/tr/sound-effects/film-ve-%C3%B6zel-efektler-goodresult-82807/";

https.get(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36' }
}, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        if (res.statusCode !== 200) {
            console.log("Failed to fetch page. Status: " + res.statusCode);
            return;
        }
        const mp3Match = data.match(/https:\/\/cdn\.pixabay\.com\/audio\/[^"']+\.mp3/i) || data.match(/"([^"]+\.mp3)"/i);
        if (mp3Match) {
            let mp3Url = mp3Match[0];
            if (mp3Url.startsWith('"')) mp3Url = mp3Url.replace(/"/g, '');
            if (!mp3Url.startsWith('http')) {
                // possibly a relative path or an issue
            }
            console.log("Found mp3 URL: " + mp3Url);
            const file = fs.createWriteStream('victory.mp3');
            https.get(mp3Url, (mp3Res) => {
                mp3Res.pipe(file);
                file.on('finish', () => { file.close(); console.log("Download complete!"); });
            });
        } else {
            console.log("MP3 link not found.");
            fs.writeFileSync('pixabay_html.txt', data);
        }
    });
}).on('error', err => console.error(err));
