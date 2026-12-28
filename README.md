# Simple Transcribe

Turn voice, audio and video into text in your browser, for free. No install, no upload, no sign-up.

https://simpletranscribe.org

## Features

- Record your voice and watch the text appear
- Open any audio or video file, like MP3, M4A, OGG, MP4, MKV and AVI
- 73 languages, detected automatically
- Click a word to hear it, and see subtitles on the video
- Copy the text, or download it as TXT, SRT or VTT

Your voice and files stay on your device. Nothing is uploaded.

## Run locally

Serve the folder, then open http://localhost:8000:

```
python3 -m http.server
```

## Credits

Powered by [TinyASR](https://github.com/dkaraush/tinyasr), the open-source speech model by Telegram. Also uses [Mediabunny](https://mediabunny.dev), [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) and the [Vazirmatn](https://github.com/rastikerdar/vazirmatn) font.

License: [GPL-3.0](assets/vendor/tinyasr/LICENSE)