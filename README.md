# YAMI

A 3D holographic desktop AI assistant for Windows 11, powered by a local Ollama model.

- "Hey Yami" voice wake and spoken, streaming replies
- Opens and closes apps, controls media, volume, brightness and power
- Explains code errors from your screen or clipboard
- Developer tools: coding mode, git status, port killer
- Web answers and a live system HUD with a 3D core

| File | Contains |
| --- | --- |
| `main.cjs` | Windows control, AI, voice, build and launch |
| `App.tsx` | Interface and 3D core |

Setup and commands: [User guide](USER_GUIDE.md)

**Privacy:** the AI runs locally. Spoken reply text goes to Microsoft (through the unofficial `msedge-tts` package), searches go to DuckDuckGo, Google News or Wikipedia, and fonts load from Google Fonts.
