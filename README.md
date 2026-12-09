# VocalLab 🎤🎵

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

**AI-Powered Voice Training Studio** - Practice speaking and singing with real-time AI feedback. 

> **Pure Frontend Application** - No build tools, no dependencies. Just open `index.html` in your browser!

Built for **Pollinations Quest #20022 [pollinations/pollinations#20022](https://github.com/pollinations/pollinations/issues/20022): Practice Speaking or Singing with Feedback** 


---

## ✨ Features

### 🗣️ Speaking Studio
- **4 Practice Categories:**
  - Daily Conversation
  - Pronunciation Drills
  - Tongue Twisters
  - Public Speaking

- **AI-Powered Evaluation:**
  - Accuracy score (0-100)
  - Real-time transcription
  - Words needing improvement
  - Intonation tips
  - Constructive feedback

- **Real-Time Waveform Visualizer**
- **Recording with auto-stop (20s max)**

### 🎵 Singing Studio
- **4 Vocal Exercise Types:**
  - Vocal Warmup Scales (Do-Re-Mi)
  - Interval Jumps
  - Pop Chorus Pitch Challenge
  - Sustained Note Stability

- **Real-Time Pitch Detection:**
  - Live frequency display (Hz)
  - Musical note identification
  - Cents deviation meter (-50 to +50)
  - Interactive tuner gauge
  - In-Tune/Sharp/Flat indicator

- **Vocal Coach AI Evaluation:**
  - Pitch accuracy assessment
  - Breath control feedback
  - Tone quality analysis
  - Overall performance score

- **Real-Time Frequency Visualizer**
- **Pitch statistics tracking**

### 🎯 Core Features
- ✅ **100% Frontend-Only** - No server, no build process
- ✅ **Pollinations Pay (BYOP)** - Users pay from their own balance
- ✅ **Session Statistics** - Track your progress over time
- ✅ **Local Storage** - Your data stays in your browser
- ✅ **Responsive Design** - Works on mobile, tablet, desktop
- ✅ **Modern UI** - Dark glassmorphism theme with neon accents

---

## 🚀 Quick Start

### Option 1: Run Locally (Recommended for Development)

1. **Download the files:**
   ```
   - index.html
   - styles.css
   - app.js
   - README.md
   ```

2. **Open `index.html` in your browser**
   - That's it! No installation needed.
   - For best experience, use Chrome, Edge, or Firefox.

3. **Connect your Pollinations account:**
   - Click the "Connect" button
   - Authorize with your Pollinations account
   - Set a budget (recommended: $5) and expiry (7 days)

4. **Start practicing!**

### Option 2: Deploy to GitHub Pages

1. **Create a GitHub repository**
2. **Upload all files to the repository**
3. **Enable GitHub Pages** in repository settings:
   - Go to Settings → Pages
   - Source: Deploy from a branch
   - Branch: main / (root)
4. **Your site will be live** at `https://yourusername.github.io/vocallab/`

---

## 🎮 How to Use

### Speaking Practice Workflow

1. **Select a category** (e.g., Daily Conversation)
2. **Choose difficulty** (Beginner / Intermediate / Pro)
3. **Generate practice material** - AI creates unique content
4. **Record your speech** (max 20 seconds)
5. **Get AI evaluation** - See your score, transcript, and tips

### Singing Practice Workflow

1. **Select an exercise** (e.g., Vocal Warmup)
2. **Choose difficulty** (Beginner / Intermediate / Pro)
3. **Generate exercise** - AI creates vocal instructions
4. **Record while watching pitch tuner** - Real-time feedback
5. **Get vocal coach evaluation** - Pitch, breath, tone analysis

---

## 🛠️ Technical Details

### Technologies Used
- **Pure HTML5, CSS3, JavaScript** - No frameworks
- **Web Audio API** - Recording, analysis, pitch detection
- **Canvas API** - Real-time visualizers
- **Pollinations AI API:**
  - `gpt-5.4-nano` - Text generation & analysis
  - `gpt-transcribe` - Audio transcription (Quest-compatible)

### Browser Requirements
- **Modern browsers:** Chrome 90+, Edge 90+, Firefox 88+
- **Required APIs:**
  - MediaDevices API (microphone access)
  - Web Audio API (audio processing)
  - MediaRecorder API (recording)
- **HTTPS required** (except localhost)

### Audio Processing
1. **Recording:** MediaRecorder captures microphone (WebM format)
2. **Conversion:** AudioContext converts to WAV 16kHz mono
3. **Encoding:** Base64 encoding for API transmission
4. **Pitch Detection:** Autocorrelation algorithm for frequency analysis
5. **Visualization:** Real-time waveform/frequency rendering on Canvas

### File Structure
```
vocallab/
├── index.html      # Main HTML structure
├── styles.css      # All styling (glassmorphism theme)
├── app.js          # Complete application logic
└── README.md       # This file
```

**Total Size:** ~90KB (uncompressed)

---

## 🎨 Design System

### Color Palette
- **Background:** `#0a0e17` (Slate 950)
- **Glass Cards:** Semi-transparent with blur
- **Primary (Speaking):** `#06b6d4` (Cyan 500)
- **Secondary (Singing):** `#10b981` (Emerald 500)
- **Accents:** Neon glows & gradients

### Typography
- **Body:** Inter (Google Fonts)
- **Monospace:** JetBrains Mono (scores, timers, frequencies)

---

## 🔧 Configuration

### No Configuration Needed!
The app works out of the box. All settings are managed through the UI:
- API key via Pollinations Connect button
- Session data stored in browser LocalStorage
- No environment variables required

### Customization (Optional)

Edit constants in `app.js`:
```javascript
const API_BASE = 'https://gen.pollinations.ai';
const MAX_RECORDING_TIME = 20000; // 20 seconds
```

---

## 🐛 Troubleshooting

### Microphone Not Working
- **Check permissions:** Allow microphone access when prompted
- **HTTPS required:** Modern browsers require HTTPS (except localhost)
- **Browser compatibility:** Use Chrome, Edge, or Firefox

### API Errors
- **"API key not available":** Click Connect button first
- **402 Error:** Insufficient balance - top up your Pollinations account
- **Network errors:** Check internet connection

### Audio Quality Issues
- **Background noise:** Use a quiet environment
- **Microphone too far:** Speak 6-12 inches from mic
- **Clipping:** Reduce system microphone volume

### Pitch Detection Not Working (Singing)
- **Volume too low:** Sing louder or move closer to mic
- **Frequency range:** Works best between 80Hz-2000Hz
- **Clarity:** Requires sustained, clear tones

---

## 📊 Session Statistics

Your practice sessions are saved in browser LocalStorage:
- **Total Sessions:** Count of all practices
- **Average Scores:** Separate for speaking & singing
- **History:** Last 50 sessions per mode
- **Persistence:** Data survives browser refresh

**To reset statistics:**
Open browser console and run:
```javascript
localStorage.removeItem('vocallab_stats');
location.reload();
```

---

## 🔒 Privacy & Security

- ✅ **100% Client-Side:** All processing happens in your browser
- ✅ **No Data Collection:** We don't collect or store your data
- ✅ **Local Storage Only:** Sessions saved in your browser
- ✅ **BYOP (Bring Your Own Pollen):** You control your API usage
- ✅ **HTTPS Required:** Modern browsers enforce security

Your audio recordings are:
- Sent to Pollinations API for evaluation
- Not stored on any server
- Deleted after processing
- Never shared with third parties

---

## 📈 Performance

- **Initial Load:** <100KB (3 files)
- **API Latency:** Depends on Pollinations response time
- **Audio Processing:** Client-side, instant
- **Recording:** No lag, real-time visualizer
- **Pitch Detection:** <16ms update rate (60fps)

---

## 🎯 Quest Completion Criteria

✅ **Frontend-Only:** Pure HTML/CSS/JS, no build tools  
✅ **Pollinations Models:** `gpt-5.4-nano` + `gpt-transcribe` (Quest-compatible)
✅ **User Pays:** BYOP via Pollinations Connect  
✅ **Speaking Practice:** Categories, difficulty, AI feedback  
✅ **Singing Practice:** Real-time pitch detection, vocal coaching  
✅ **Audio Processing:** Browser-native WAV conversion  
✅ **Modern UI:** Glassmorphism dark theme  
✅ **Real-Time Visualizers:** Waveform, frequency, pitch gauge  
✅ **Session Tracking:** LocalStorage stats  
✅ **Responsive:** Mobile, tablet, desktop support  

---

## 🙏 Credits

- **Pollinations AI** - AI models and API infrastructure
- **OpenAI** - Base models (GPT, audio)
- **Google Fonts** - Inter & JetBrains Mono fonts
- **Web Audio API** - Browser audio processing
- **Canvas API** - Real-time visualizations

---

## 📄 License

This project is built for the **Pollinations Quest #20022** challenge.

Free to use and modify for educational purposes.

---

## 🚀 Deployment Options

### 1. Pollinations Sites (Recommended)
```bash
npx @pollinations/cli sites deploy . --name vocallab
```
✅ Free hosting  
✅ Automatic HTTPS  
✅ Global CDN  
✅ No configuration  

### 2. GitHub Pages
1. Create repo
2. Upload files
3. Enable Pages in settings
4. Done!

### 3. Any Static Host
Upload files to:
- Netlify (drag & drop)
- Vercel
- Cloudflare Pages
- Firebase Hosting
- Any static host

---

## 📞 Support

- **Pollinations Discord:** [discord.gg/pollinations](https://discord.gg/pollinations)
- **API Documentation:** [pollinations.ai/docs](https://pollinations.ai/docs)

---

## 🎓 Educational Value

Great for learning:
- Web Audio API
- Canvas visualizations
- Pitch detection algorithms
- AI API integration
- Frontend-only architecture
- Real-time audio processing

---

**Made with ❤️ for Pollinations Quest #20022**

*Happy practicing! 🎤🎵*
