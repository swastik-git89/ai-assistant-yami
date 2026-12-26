# User guide

## Install
You need Windows 11, a microphone, [Node.js](https://nodejs.org) 22+, [Ollama](https://ollama.com) and, for "git status", [Git](https://git-scm.com).

1. Put `main.cjs` and `App.tsx` in a new, empty folder.
2. Open Command Prompt in that folder and run:
```
ollama pull llama3.2:3b
ollama pull qwen2.5vl:3b
npm install electron@38 vite@6 tailwindcss@4 @tailwindcss/postcss@4 react@18 react-dom@18 three@0.170 @react-three/fiber@8 @react-three/postprocessing@2 systeminformation@5 cheerio@1 msedge-tts@2
```
3. Start YAMI:
```
node main.cjs
```
4. Allow microphone access in Windows and add the English speech language pack.

## Talking to YAMI
- **Voice:** say "Hey Yami", wait for "Listening", then speak.
- **Keyboard:** type in the box and press Enter.
- **Show or hide:** `Alt+Space`. **Read screen:** `Alt+Shift+S`.
- **Tray:** closing the window keeps YAMI running. Right-click the tray icon to quit.
- **Model:** pick one from the list at the top.

## Commands
| Say or type | What happens |
| --- | --- |
| open notepad / chrome / vs code / spotify / calculator | Opens the app |
| close spotify | Force-closes it. Unsaved work is lost |
| play music, pause music, next track | Media control (play and pause are one toggle) |
| volume up, volume down, mute, brightness 60 | Sound and display |
| take a screenshot | Saves to Pictures |
| lock my laptop, sleep | Acts immediately |
| shutdown, restart | Say "yes" or "do it", then 10 seconds to cancel |
| clean temp files | Deletes temp items older than a day |
| flush dns | Clears the DNS cache |
| read my screen | Explains what is on screen |
| fix this error | Uses copied text, otherwise the screen |
| start coding mode | Opens VS Code, Terminal and Spotify |
| set project folder, git status | Checks your repository |
| kill port 3000, port killer | Frees dev ports after you confirm |
| search for ... | Summarises web results |

By voice, say "Hey Yami" before each reply, including "do it". During a shutdown countdown, just say "cancel".

## Problems
| Problem | Try |
| --- | --- |
| Ollama error | Make sure Ollama is running and the model is pulled |
| "Hey Yami" not heard | Check the microphone and speech pack, or press Speak |
| Alt+Space does nothing | Another app may be using it |
| Screen is blank | Read the error in Command Prompt |
