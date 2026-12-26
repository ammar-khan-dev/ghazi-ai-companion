# GhaziAI — AI Companion



https://github.com/user-attachments/assets/ab0bf1ba-4ded-4eb6-92ec-c6ab4206642f



> Demo video: `assets/demo.mp4` (28 seconds — dashboard, characters, chat, voice chat, AI tools, memory and settings)

**GhaziAI is my second-semester Generative AI project.** I built it while learning how generative AI models can power a real application: a desktop AI companion with animated anime characters that chats and talks using a local LLM through Ollama — no cloud API key needed. It is a learning project, not a production product.

## Features

- **Dashboard** — welcome screen with your companion, quick cards (Start New Chat, Voice Conversation, Explore AI Tools, Recent Conversations) and your recent chats.
- **Two animated AI characters** — **Aria** (warm, creative, expressive) and **Kai** (calm, logical, focused). Each has a real animated motion loop with a portrait fallback, a personality and a voice style. Selecting one switches the companion everywhere in the app and the choice is saved.
- **Character expressions and states** — Happy / Thinking / Surprised / Serious expression chips, plus greeting, idle, thinking and speaking states (the animation speed changes with the state).
- **AI Chat** — conversations with a typing effect, conversation list on the side and the companion panel on the right. Replies come from your local **Ollama** model (default `qwen3:1.7b`) and come back in the language you write (English, Urdu, Roman Urdu, …). Each reply has **Copy**, **Regenerate** and **Speak (🔊)** buttons. If Ollama is not reachable, the app shows a clear warning and a built-in reply instead of breaking.
- **Voice Chat** — talk to your companion with an animated waveform ring and Listening / Speaking states. Uses browser/Electron speech recognition where supported and speaks the reply out loud with speech synthesis.
- **Explore AI Tools** — six ready-made assistants that open a chat with a preset prompt: Study Assistant, Coding Assistant, Research Assistant, Creative Assistant, Language Assistant and Daily Assistant.
- **Chat History** — all past conversations with message counts; open any chat again or delete it.
- **AI Memory** — add things your companion should remember about you (for example, "I am a BSAI student"). Memories are shared with the AI in chat and voice, and you can forget any memory anytime.
- **Settings** — Ollama URL and model with a **Test connection** button that checks the server and whether the model is pulled, plus character, voice, language (Auto / English / Urdu / Roman Urdu) and appearance options. Settings save automatically.
- **My Profile** — your name, selected companion, and conversation/memory counts.
- **Local storage** — chats, memories, settings and profile are saved locally (JSON files in the Electron user-data folder; localStorage when running in a browser). Nothing is sent to a cloud service except your own local Ollama server.
- **Premium dark-purple glassmorphism UI** — sidebar navigation (Dashboard, New Chat, Voice Chat, AI Characters, Explore AI Tools, Chat History, AI Memory, Settings, My Profile) with the GhaziAI logo.

## Tech stack

- **Electron 33** — desktop app shell (window, local JSON storage, system stats IPC)
- **React 18 + Vite 6** — user interface
- **Ollama** — local generative AI backend (default model `qwen3:1.7b`, temperature 0.7)
- **Web Speech API** — speech recognition and text-to-speech for voice chat
- Plain CSS (`src/styles/ghazi.css`) — dark purple theme, no UI library

## Screenshots

| Dashboard | AI Characters |
|---|---|
| ![Dashboard](assets/screenshot-01-dashboard.png) | ![AI Characters](assets/screenshot-02-characters.png) |

| Chat | Voice Chat |
|---|---|
| ![Chat](assets/screenshot-03-chat.png) | ![Voice Chat](assets/screenshot-04-voice.png) |

| AI Tools | AI Memory |
|---|---|
| ![AI Tools](assets/screenshot-05-tools.png) | ![AI Memory](assets/screenshot-06-memory.png) |

![Settings](assets/screenshot-07-settings.png)

## Requirements

- **Node.js 18+** and npm
- **Ollama** installed and running on your PC — https://ollama.com

## Run it

```bash
# 1) Pull the AI model (one time)
ollama pull qwen3:1.7b

# 2) Install dependencies (one time)
npm install

# 3) Start the app (React + Electron)
npm run dev
```

Make sure Ollama is running before chatting. In the Electron app no extra CORS setup is needed. Only if you open the UI in a normal browser (`npm run dev:react`) set `OLLAMA_ORIGINS=*` before starting Ollama.

## Other scripts

```bash
npm run build   # Build the React UI to dist/
npm start       # Build + launch Electron
npm run pack    # Package the app (unpacked)
npm run dist    # Package a Windows installer
```

## Project structure

```
electron/          Electron main process + preload (storage, system stats)
src/App.jsx        All pages: dashboard, chat, voice, characters, tools, history, memory, settings, profile
src/components/    AnimatedCharacter (Aria/Kai motion loops)
src/utils/         ollamaClient.js — Ollama chat + connection test
src/hooks/         useStorage (local JSON persistence), useClock, useSystemStats
src/styles/        ghazi.css — dark purple theme + character animation
public/assets/     Character portraits/motion videos, logo, demo video, screenshots
data/              Default config templates
```

## Ollama settings

Defaults: URL `http://localhost:11434`, model `qwen3:1.7b`. Change them anytime in **Settings** inside the app and use **Test connection** to verify. No cloud API key is required — see `.env.example`.

## Developers

**Developed by Muhammad Ammar Khan ([@ammar-khan-dev](https://github.com/ammar-khan-dev)) and Abdulhaseeb Shahzad ([@develpoerhaseeb](https://github.com/develpoerhaseeb))**

---

*GhaziAI — More than an AI. Your digital companion.*
