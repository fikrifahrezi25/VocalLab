// ===== VocalLab - AI Voice Training Studio =====
// Pure Frontend JavaScript Application

// ===== Global State =====
const state = {
    apiKey: null,
    currentMode: 'speaking',
    speaking: {
        category: 'conversation',
        difficulty: 'Beginner',
        material: null,
        isRecording: false,
        recorder: null,
        stream: null,
        recordedBlob: null,
        startTime: 0,
        timerInterval: null
    },
    singing: {
        exercise: 'warmup',
        difficulty: 'Beginner',
        material: null,
        isRecording: false,
        recorder: null,
        stream: null,
        recordedBlob: null,
        startTime: 0,
        timerInterval: null,
        pitchDetector: null,
        pitchHistory: []
    },
    stats: {
        totalSessions: 0,
        speakingSessions: [],
        singingSessions: []
    }
};

// ===== Constants =====
const API_BASE = 'https://gen.pollinations.ai';
const MAX_RECORDING_TIME = 20000; // 20 seconds

// ===== Utility Functions =====
function showLoading(text = 'Processing...') {
    const overlay = document.getElementById('loadingOverlay');
    const textEl = document.getElementById('loadingText');
    textEl.textContent = text;
    overlay.classList.add('show');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.remove('show');
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function showError(message) {
    alert(message);
}

// ===== Local Storage =====
function loadStats() {
    const saved = localStorage.getItem('vocallab_stats');
    if (saved) {
        try {
            state.stats = JSON.parse(saved);
        } catch (e) {
            console.error('Failed to load stats:', e);
        }
    }
    updateStatsDisplay();
}

function saveStats() {
    localStorage.setItem('vocallab_stats', JSON.stringify(state.stats));
    updateStatsDisplay();
}

function saveSession(type, score) {
    const session = {
        type,
        score,
        date: new Date().toISOString()
    };
    
    if (type.startsWith('Speaking')) {
        state.stats.speakingSessions.push(session);
    } else {
        state.stats.singingSessions.push(session);
    }
    
    state.stats.totalSessions++;
    
    // Keep only last 50 sessions
    if (state.stats.speakingSessions.length > 50) {
        state.stats.speakingSessions = state.stats.speakingSessions.slice(-50);
    }
    if (state.stats.singingSessions.length > 50) {
        state.stats.singingSessions = state.stats.singingSessions.slice(-50);
    }
    
    saveStats();
}

function updateStatsDisplay() {
    document.getElementById('totalSessions').textContent = state.stats.totalSessions;
    
    const avgSpeaking = state.stats.speakingSessions.length > 0
        ? Math.round(state.stats.speakingSessions.reduce((sum, s) => sum + s.score, 0) / state.stats.speakingSessions.length)
        : 0;
    
    const avgSinging = state.stats.singingSessions.length > 0
        ? Math.round(state.stats.singingSessions.reduce((sum, s) => sum + s.score, 0) / state.stats.singingSessions.length)
        : 0;
    
    document.getElementById('avgSpeaking').textContent = avgSpeaking;
    document.getElementById('avgSinging').textContent = avgSinging;
}

// ===== Pollinations API =====
async function callPollinationsAPI(endpoint, data) {
    if (!state.apiKey) {
        throw new Error('API key not available. Please connect with Pollinations.');
    }
    
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${state.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        if (!response.ok) {
            let errorMessage = `API error: ${response.status} ${response.statusText}`;
            
            try {
                const errorData = await response.json();
                console.error('API Error Response:', errorData);
                
                if (errorData.error?.message) {
                    errorMessage = errorData.error.message;
                } else if (errorData.message) {
                    errorMessage = errorData.message;
                }
            } catch (e) {
                // Could not parse error as JSON
                const textError = await response.text().catch(() => '');
                console.error('API Error Text:', textError);
            }
            
            throw new Error(errorMessage);
        }
        
        const result = await response.json();
        console.log('API Response:', result);
        return result;
        
    } catch (error) {
        console.error('API Call Failed:', error);
        throw error;
    }
}

async function generatePracticeMaterial(category, difficulty, mode) {
    const prompts = {
        // Speaking categories
        conversation: `Generate a ${difficulty} level conversational phrase for speaking practice. Make it natural and commonly used.`,
        pronunciation: `Generate ${difficulty} level pronunciation drill with 3-5 words focusing on challenging sounds. Include tips.`,
        tonguetwister: `Generate a ${difficulty} level tongue twister for pronunciation practice.`,
        publicspeaking: `Generate a ${difficulty} level public speaking prompt (2-3 sentences).`,
        // Singing exercises
        warmup: `Generate vocal warmup exercise for ${difficulty} singers. Suggest scale pattern with breathing instructions.`,
        intervals: `Generate interval jump exercise for ${difficulty} vocalists. Specify intervals and tempo.`,
        chorus: `Suggest a ${difficulty} level song chorus (1-2 lines) for pitch practice. Include key and tempo.`,
        sustained: `Generate sustained note exercise for ${difficulty} singers. Specify note, duration, breathing technique.`
    };
    
    const prompt = prompts[category] || `Generate a ${difficulty} level practice exercise.`;
    
    const data = await callPollinationsAPI('/v1/chat/completions', {
        model: 'openai/gpt-5.4-nano',
        messages: [
            {
                role: 'system',
                content: 'You are a professional voice and speech coach. Provide clear, concise practice materials.'
            },
            {
                role: 'user',
                content: prompt
            }
        ],
        temperature: 0.9,
        max_tokens: 500,
        seed: Math.floor(Math.random() * 1000000)
    });
    
    return data.choices[0].message.content;
}

async function evaluateAudio(audioBase64, text, mode) {
    console.log('=== Starting Audio Evaluation ===');
    console.log('Mode:', mode);
    console.log('Target text:', text);
    console.log('Audio base64 length:', audioBase64.length);
    
    try {
        // Step 1: Transcribe the audio
        console.log('Step 1: Converting base64 to blob...');
        const audioBlob = await base64ToBlob(audioBase64, 'audio/wav');
        console.log('Blob created:', audioBlob.size, 'bytes');
        
        console.log('Step 2: Creating FormData...');
        const formData = new FormData();
        formData.append('file', audioBlob, 'recording.wav');
        formData.append('model', 'openai/gpt-transcribe'); // Quest-compatible model
        
        console.log('Step 3: Sending to transcription API...');
        const transcriptionResponse = await fetch(`${API_BASE}/v1/audio/transcriptions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${state.apiKey}`
            },
            body: formData
        });
        
        console.log('Transcription response status:', transcriptionResponse.status);
        
        if (!transcriptionResponse.ok) {
            const errorText = await transcriptionResponse.text();
            console.error('Transcription API error response:', errorText);
            throw new Error(`Transcription failed with status ${transcriptionResponse.status}: ${errorText}`);
        }
        
        const transcriptionData = await transcriptionResponse.json();
        console.log('Transcription data:', transcriptionData);
        
        const transcript = transcriptionData.text || '';
        console.log('Transcript:', transcript);
        
        if (!transcript) {
            throw new Error('Empty transcript received');
        }
        
        // Step 2: Analyze with AI
        console.log('Step 4: Analyzing with AI...');
        
        const systemPrompt = mode === 'speaking'
            ? `You are an expert speech coach. Evaluate this speaking practice.

Target text: "${text}"
What they said: "${transcript}"

Provide a JSON evaluation with:
- score (0-100): Accuracy and fluency
- wordsToImprove: Array of words that need work
- intonationTips: Specific advice on intonation
- overallFeedback: Encouraging summary

Be specific and constructive.`
            : `You are a professional vocal coach. Evaluate this singing practice.

Exercise: "${text}"
Transcript: "${transcript}"

Provide a JSON evaluation with:
- score (0-100): Overall vocal performance
- pitchAccuracy: Assessment of pitch control
- breathControl: Assessment of breathing technique
- toneQuality: Assessment of tone quality
- overallFeedback: Encouraging summary

Be specific and constructive.`;
        
        const analysisData = await callPollinationsAPI('/v1/chat/completions', {
            model: 'openai/gpt-5.4-nano',
            messages: [
                {
                    role: 'system',
                    content: systemPrompt
                },
                {
                    role: 'user',
                    content: 'Please provide the evaluation in valid JSON format.'
                }
            ],
            response_format: { type: 'json_object' },
            temperature: 0.7
        });
        
        console.log('Analysis data:', analysisData);
        
        if (!analysisData?.choices?.[0]?.message?.content) {
            throw new Error('Invalid analysis response structure');
        }
        
        const evaluation = JSON.parse(analysisData.choices[0].message.content);
        console.log('Parsed evaluation:', evaluation);
        
        // Add transcript to evaluation
        if (mode === 'speaking') {
            evaluation.transcript = transcript;
            
            // Validate and set defaults
            evaluation.score = typeof evaluation.score === 'number' ? evaluation.score : 75;
            evaluation.wordsToImprove = Array.isArray(evaluation.wordsToImprove) ? evaluation.wordsToImprove : [];
            evaluation.intonationTips = evaluation.intonationTips || 'Keep practicing with natural rhythm.';
            evaluation.overallFeedback = evaluation.overallFeedback || 'Good effort! Continue practicing.';
        } else {
            // Validate and set defaults for singing
            evaluation.score = typeof evaluation.score === 'number' ? evaluation.score : 75;
            evaluation.pitchAccuracy = evaluation.pitchAccuracy || 'Good pitch control';
            evaluation.breathControl = evaluation.breathControl || 'Steady breathing';
            evaluation.toneQuality = evaluation.toneQuality || 'Clear tone';
            evaluation.overallFeedback = evaluation.overallFeedback || 'Keep practicing!';
        }
        
        console.log('=== Evaluation Complete ===');
        return evaluation;
        
    } catch (error) {
        console.error('=== Evaluation Error ===');
        console.error('Error name:', error.name);
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
        
        // Re-throw to let handleEvaluate show the actual error
        throw error;
    }
}

// ===== Audio Recording =====
async function startRecording(mode) {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            }
        });
        
        const recorder = new MediaRecorder(stream);
        const chunks = [];
        
        recorder.ondataavailable = (e) => {
            if (e.data.size > 0) {
                chunks.push(e.data);
            }
        };
        
        recorder.onstop = () => {
            const blob = new Blob(chunks, { type: 'audio/webm' });
            state[mode].recordedBlob = blob;
            stream.getTracks().forEach(track => track.stop());
            state[mode].stream = null;
            
            // Show play button
            const playBtn = document.getElementById(mode === 'speaking' ? 'playSpeakingBtn' : 'playSingingBtn');
            playBtn.style.display = 'block';
            
            // Auto-evaluate
            handleEvaluate(mode);
        };
        
        state[mode].recorder = recorder;
        state[mode].stream = stream;
        state[mode].isRecording = true;
        state[mode].startTime = Date.now();
        
        recorder.start();
        
        // Start visualizer
        startVisualizer(mode, stream);
        
        // Start timer
        updateTimer(mode);
        state[mode].timerInterval = setInterval(() => updateTimer(mode), 100);
        
        // Auto-stop after MAX_RECORDING_TIME
        setTimeout(() => {
            if (state[mode].isRecording) {
                stopRecording(mode);
            }
        }, MAX_RECORDING_TIME);
        
        // Start pitch detection for singing
        if (mode === 'singing') {
            startPitchDetection(stream);
            document.getElementById('pitchTuner').style.display = 'block';
            document.getElementById('pitchStats').style.display = 'grid';
        }
        
        return true;
    } catch (error) {
        console.error('Recording error:', error);
        showError('Failed to start recording. Please check microphone permissions.');
        return false;
    }
}

function stopRecording(mode) {
    if (state[mode].recorder && state[mode].isRecording) {
        state[mode].recorder.stop();
        state[mode].isRecording = false;
        
        if (state[mode].timerInterval) {
            clearInterval(state[mode].timerInterval);
            state[mode].timerInterval = null;
        }
        
        // Stop pitch detection
        if (mode === 'singing') {
            stopPitchDetection();
        }
    }
}

function updateTimer(mode) {
    const elapsed = (Date.now() - state[mode].startTime) / 1000;
    const timerEl = document.getElementById(mode === 'speaking' ? 'speakingTimer' : 'singingTimer');
    const textEl = timerEl.querySelector('.timer-text');
    textEl.textContent = formatTime(elapsed);
    
    if (state[mode].isRecording) {
        timerEl.style.display = 'block';
    }
}

// ===== Audio Conversion =====
async function convertToWav(blob) {
    const audioContext = new AudioContext({ sampleRate: 48000 });
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    
    // Resample to 16kHz mono
    const targetSampleRate = 16000;
    const offlineContext = new OfflineAudioContext(
        1,
        Math.ceil(audioBuffer.duration * targetSampleRate),
        targetSampleRate
    );
    
    const source = offlineContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(offlineContext.destination);
    source.start();
    
    const renderedBuffer = await offlineContext.startRendering();
    
    // Convert to WAV
    const wavBlob = audioBufferToWav(renderedBuffer);
    
    await audioContext.close();
    
    return wavBlob;
}

function audioBufferToWav(buffer) {
    const length = buffer.length * buffer.numberOfChannels * 2;
    const arrayBuffer = new ArrayBuffer(44 + length);
    const view = new DataView(arrayBuffer);
    const channels = [];
    let offset = 0;
    let pos = 0;
    
    // Write WAV header
    const writeString = (str) => {
        for (let i = 0; i < str.length; i++) {
            view.setUint8(pos++, str.charCodeAt(i));
        }
    };
    
    const writeUint32 = (data) => {
        view.setUint32(pos, data, true);
        pos += 4;
    };
    
    const writeUint16 = (data) => {
        view.setUint16(pos, data, true);
        pos += 2;
    };
    
    writeString('RIFF');
    writeUint32(36 + length);
    writeString('WAVE');
    writeString('fmt ');
    writeUint32(16);
    writeUint16(1);
    writeUint16(buffer.numberOfChannels);
    writeUint32(buffer.sampleRate);
    writeUint32(buffer.sampleRate * 2 * buffer.numberOfChannels);
    writeUint16(buffer.numberOfChannels * 2);
    writeUint16(16);
    writeString('data');
    writeUint32(length);
    
    // Write audio data
    for (let i = 0; i < buffer.numberOfChannels; i++) {
        channels.push(buffer.getChannelData(i));
    }
    
    while (offset < buffer.length) {
        for (let i = 0; i < buffer.numberOfChannels; i++) {
            let sample = Math.max(-1, Math.min(1, channels[i][offset]));
            sample = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
            view.setInt16(pos, sample, true);
            pos += 2;
        }
        offset++;
    }
    
    return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64 = reader.result.split(',')[1];
            resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

function base64ToBlob(base64, mimeType) {
    return new Promise((resolve) => {
        const byteCharacters = atob(base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mimeType });
        resolve(blob);
    });
}

// ===== Audio Visualizer =====
function startVisualizer(mode, stream) {
    const canvas = document.getElementById(mode === 'speaking' ? 'speakingVisualizer' : 'singingVisualizer');
    const ctx = canvas.getContext('2d');
    
    const audioContext = new AudioContext();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = mode === 'speaking' ? 2048 : 256;
    
    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);
    
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const draw = () => {
        if (!state[mode].isRecording) {
            audioContext.close();
            return;
        }
        
        requestAnimationFrame(draw);
        
        if (mode === 'speaking') {
            analyser.getByteTimeDomainData(dataArray);
            drawWaveform(ctx, canvas, dataArray);
        } else {
            analyser.getByteFrequencyData(dataArray);
            drawFrequency(ctx, canvas, dataArray);
        }
    };
    
    draw();
}

function drawWaveform(ctx, canvas, dataArray) {
    const { width, height } = canvas;
    
    ctx.fillStyle = 'rgba(10, 14, 23, 0.3)';
    ctx.fillRect(0, 0, width, height);
    
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#06b6d4';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#06b6d4';
    
    ctx.beginPath();
    
    const sliceWidth = width / dataArray.length;
    let x = 0;
    
    for (let i = 0; i < dataArray.length; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * height) / 2;
        
        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
        
        x += sliceWidth;
    }
    
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
}

function drawFrequency(ctx, canvas, dataArray) {
    const { width, height } = canvas;
    
    ctx.fillStyle = 'rgba(10, 14, 23, 0.3)';
    ctx.fillRect(0, 0, width, height);
    
    const barWidth = (width / dataArray.length) * 2.5;
    let x = 0;
    
    for (let i = 0; i < dataArray.length; i++) {
        const barHeight = (dataArray[i] / 255) * height * 0.8;
        
        ctx.fillStyle = '#10b981';
        ctx.shadowBlur = 5;
        ctx.shadowColor = '#10b981';
        ctx.fillRect(x, height - barHeight, barWidth, barHeight);
        
        x += barWidth + 1;
    }
    ctx.shadowBlur = 0;
}

// ===== Pitch Detection =====
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function startPitchDetection(stream) {
    const audioContext = new AudioContext({ sampleRate: 44100 });
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    
    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);
    
    const buffer = new Float32Array(analyser.fftSize);
    
    state.singing.pitchDetector = {
        audioContext,
        analyser,
        buffer,
        rafId: null
    };
    
    const detectPitch = () => {
        if (!state.singing.isRecording) return;
        
        analyser.getFloatTimeDomainData(buffer);
        const pitch = autoCorrelate(buffer, audioContext.sampleRate);
        
        if (pitch) {
            updatePitchDisplay(pitch);
            state.singing.pitchHistory.push(pitch);
            updatePitchStats();
        }
        
        state.singing.pitchDetector.rafId = requestAnimationFrame(detectPitch);
    };
    
    detectPitch();
}

function stopPitchDetection() {
    if (state.singing.pitchDetector) {
        if (state.singing.pitchDetector.rafId) {
            cancelAnimationFrame(state.singing.pitchDetector.rafId);
        }
        if (state.singing.pitchDetector.audioContext) {
            state.singing.pitchDetector.audioContext.close();
        }
        state.singing.pitchDetector = null;
    }
}

function autoCorrelate(buffer, sampleRate) {
    const SIZE = buffer.length;
    const MAX_SAMPLES = Math.floor(SIZE / 2);
    let bestOffset = -1;
    let bestCorrelation = 0;
    let rms = 0;
    
    for (let i = 0; i < SIZE; i++) {
        const val = buffer[i];
        rms += val * val;
    }
    rms = Math.sqrt(rms / SIZE);
    
    if (rms < 0.01) return null;
    
    let lastCorrelation = 1;
    for (let offset = 0; offset < MAX_SAMPLES; offset++) {
        let correlation = 0;
        
        for (let i = 0; i < MAX_SAMPLES; i++) {
            correlation += Math.abs(buffer[i] - buffer[i + offset]);
        }
        
        correlation = 1 - correlation / MAX_SAMPLES;
        
        if (correlation > 0.9 && correlation > lastCorrelation) {
            if (correlation > bestCorrelation) {
                bestCorrelation = correlation;
                bestOffset = offset;
            }
        }
        lastCorrelation = correlation;
    }
    
    if (bestCorrelation > 0.01 && bestOffset !== -1) {
        const frequency = sampleRate / bestOffset;
        
        if (frequency < 50 || frequency > 2000) return null;
        
        return frequencyToNote(frequency);
    }
    
    return null;
}

function frequencyToNote(frequency) {
    const A4 = 440;
    const noteNum = 12 * Math.log2(frequency / A4) + 69;
    const roundedNoteNum = Math.round(noteNum);
    const cents = Math.round((noteNum - roundedNoteNum) * 100);
    const octave = Math.floor(roundedNoteNum / 12) - 1;
    const note = NOTE_NAMES[roundedNoteNum % 12];
    
    return {
        frequency: Math.round(frequency * 10) / 10,
        note,
        octave,
        cents
    };
}

function updatePitchDisplay(pitch) {
    document.querySelector('.pitch-note').textContent = `${pitch.note}${pitch.octave}`;
    document.querySelector('.pitch-freq').textContent = `${pitch.frequency} Hz`;
    document.querySelector('.pitch-cents').textContent = `${pitch.cents > 0 ? '+' : ''}${pitch.cents} cents`;
    
    // Update gauge needle
    const needle = document.getElementById('gaugeNeedle');
    const rotation = (pitch.cents / 50) * 45;
    needle.style.transform = `translateX(-50%) rotate(${rotation}deg)`;
    
    // Update status
    const status = document.getElementById('tuningStatus');
    const absCents = Math.abs(pitch.cents);
    
    if (absCents <= 15) {
        status.textContent = '✓ In Tune';
        status.className = 'tuning-status in-tune';
    } else if (pitch.cents > 15) {
        status.textContent = '↑ Sharp';
        status.className = 'tuning-status sharp';
    } else {
        status.textContent = '↓ Flat';
        status.className = 'tuning-status flat';
    }
}

function updatePitchStats() {
    const history = state.singing.pitchHistory;
    if (history.length === 0) return;
    
    const cents = history.map(p => p.cents);
    const inTune = cents.filter(c => Math.abs(c) <= 15).length;
    const sharp = cents.filter(c => c > 15).length;
    const flat = cents.filter(c => c < -15).length;
    
    const total = cents.length;
    
    document.getElementById('inTunePercent').textContent = `${Math.round((inTune / total) * 100)}%`;
    document.getElementById('sharpPercent').textContent = `${Math.round((sharp / total) * 100)}%`;
    document.getElementById('flatPercent').textContent = `${Math.round((flat / total) * 100)}%`;
}

// ===== Evaluation =====
async function handleEvaluate(mode) {
    if (!state[mode].recordedBlob || !state[mode].material) {
        showError('No recording or material available');
        return;
    }
    
    showLoading('AI is analyzing your performance...');
    
    try {
        console.log('=== Starting evaluation ===');
        console.log('Original blob size:', state[mode].recordedBlob.size, 'bytes');
        console.log('Original blob type:', state[mode].recordedBlob.type);
        
        console.log('Converting audio to WAV...');
        const wavBlob = await convertToWav(state[mode].recordedBlob);
        console.log('WAV blob size:', wavBlob.size, 'bytes');
        
        // Send WAV blob directly (no base64 conversion needed)
        console.log('Calling evaluation with WAV blob...');
        const evaluation = await evaluateAudioWithBlob(wavBlob, state[mode].material, mode);
        console.log('Evaluation result:', evaluation);
        
        // Display results
        displayEvaluation(mode, evaluation);
        
        // Save session
        const sessionType = mode === 'speaking' 
            ? `Speaking - ${state.speaking.category}`
            : `Singing - ${state.singing.exercise}`;
        saveSession(sessionType, evaluation.score);
        
    } catch (error) {
        console.error('=== Evaluation failed ===');
        console.error('Error:', error);
        showError(`Evaluation failed: ${error.message}. Please check console for details.`);
    } finally {
        hideLoading();
    }
}

// New function: Evaluate using blob directly
async function evaluateAudioWithBlob(wavBlob, text, mode) {
    console.log('=== Starting Audio Evaluation (Blob Method) ===');
    console.log('Mode:', mode);
    console.log('Target text:', text);
    console.log('WAV blob size:', wavBlob.size, 'bytes');
    
    try {
        // Step 1: Transcribe the audio
        console.log('Step 1: Creating FormData for transcription...');
        const formData = new FormData();
        formData.append('file', wavBlob, 'recording.wav');
        formData.append('model', 'openai/gpt-transcribe'); // Quest-compatible transcription model
        
        console.log('Step 2: Calling transcription API...');
        const transcriptionResponse = await fetch(`${API_BASE}/v1/audio/transcriptions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${state.apiKey}`
            },
            body: formData
        });
        
        console.log('Transcription response status:', transcriptionResponse.status);
        console.log('Transcription response headers:', Object.fromEntries(transcriptionResponse.headers.entries()));
        
        if (!transcriptionResponse.ok) {
            const errorText = await transcriptionResponse.text();
            console.error('Transcription API error:', errorText);
            throw new Error(`Transcription failed (${transcriptionResponse.status}): ${errorText.substring(0, 200)}`);
        }
        
        const transcriptionData = await transcriptionResponse.json();
        console.log('Transcription data:', transcriptionData);
        
        const transcript = transcriptionData.text || '';
        console.log('Transcript:', transcript);
        
        if (!transcript) {
            throw new Error('Empty transcript - audio may be too short or unclear');
        }
        
        // Step 2: Analyze with AI
        console.log('Step 3: Analyzing with AI...');
        
        const systemPrompt = mode === 'speaking'
            ? `You are an expert speech coach. Evaluate this speaking practice.

Target text: "${text}"
What they said: "${transcript}"

Provide a JSON evaluation with these exact fields:
{
  "score": (number 0-100),
  "wordsToImprove": (array of strings),
  "intonationTips": (string),
  "overallFeedback": (string)
}`
            : `You are a professional vocal coach. Evaluate this singing practice.

Exercise: "${text}"
Transcript: "${transcript}"

Provide a JSON evaluation with these exact fields:
{
  "score": (number 0-100),
  "pitchAccuracy": (string),
  "breathControl": (string),
  "toneQuality": (string),
  "overallFeedback": (string)
}`;
        
        const analysisData = await callPollinationsAPI('/v1/chat/completions', {
            model: 'openai/gpt-5.4-nano',
            messages: [
                {
                    role: 'system',
                    content: systemPrompt
                },
                {
                    role: 'user',
                    content: 'Please provide the evaluation as valid JSON.'
                }
            ],
            response_format: { type: 'json_object' },
            temperature: 0.7
        });
        
        console.log('Analysis response:', analysisData);
        
        if (!analysisData?.choices?.[0]?.message?.content) {
            throw new Error('Invalid analysis response - no content');
        }
        
        const evaluation = JSON.parse(analysisData.choices[0].message.content);
        console.log('Parsed evaluation:', evaluation);
        
        // Add transcript and validate
        if (mode === 'speaking') {
            evaluation.transcript = transcript;
            evaluation.score = typeof evaluation.score === 'number' ? Math.round(evaluation.score) : 75;
            evaluation.wordsToImprove = Array.isArray(evaluation.wordsToImprove) ? evaluation.wordsToImprove : [];
            evaluation.intonationTips = evaluation.intonationTips || 'Focus on natural rhythm and emphasis.';
            evaluation.overallFeedback = evaluation.overallFeedback || 'Good effort! Keep practicing.';
        } else {
            evaluation.score = typeof evaluation.score === 'number' ? Math.round(evaluation.score) : 75;
            evaluation.pitchAccuracy = evaluation.pitchAccuracy || 'Good pitch control';
            evaluation.breathControl = evaluation.breathControl || 'Steady breathing';
            evaluation.toneQuality = evaluation.toneQuality || 'Clear tone quality';
            evaluation.overallFeedback = evaluation.overallFeedback || 'Keep up the practice!';
        }
        
        console.log('=== Evaluation Complete ===');
        return evaluation;
        
    } catch (error) {
        console.error('=== Evaluation Error ===');
        console.error('Error:', error);
        throw error; // Re-throw so handleEvaluate can display it
    }
}

function displayEvaluation(mode, evaluation) {
    const container = document.getElementById(mode === 'speaking' ? 'speakingEvaluation' : 'singingEvaluation');
    
    if (mode === 'speaking') {
        container.innerHTML = `
            <div class="score-ring-container">
                <div class="score-ring">
                    <svg width="160" height="160">
                        <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(100, 116, 139, 0.2)" stroke-width="12"/>
                        <circle cx="80" cy="80" r="70" fill="none" stroke="#06b6d4" stroke-width="12"
                            stroke-dasharray="${2 * Math.PI * 70}"
                            stroke-dashoffset="${2 * Math.PI * 70 * (1 - evaluation.score / 100)}"
                            stroke-linecap="round"
                            style="transform: rotate(-90deg); transform-origin: center; transition: stroke-dashoffset 1s ease-out;"/>
                    </svg>
                    <div class="score-text">
                        <div class="score-value" style="color: ${evaluation.score >= 80 ? '#10b981' : evaluation.score >= 60 ? '#fbbf24' : '#f87171'}">
                            ${evaluation.score}
                        </div>
                        <div class="score-label">/ 100</div>
                    </div>
                </div>
            </div>
            
            <div class="evaluation-section">
                <div class="section-title">📝 Transcript</div>
                <div class="section-content highlight-cyan">
                    <em>${evaluation.transcript}</em>
                </div>
            </div>
            
            ${evaluation.wordsToImprove && evaluation.wordsToImprove.length > 0 ? `
            <div class="evaluation-section">
                <div class="section-title">🎯 Focus On</div>
                <div class="words-to-improve">
                    ${evaluation.wordsToImprove.map(word => `<span class="word-badge">${word}</span>`).join('')}
                </div>
            </div>
            ` : ''}
            
            <div class="evaluation-section">
                <div class="section-title">💡 Intonation Tips</div>
                <div class="section-content highlight-yellow">
                    ${evaluation.intonationTips}
                </div>
            </div>
            
            <div class="evaluation-section">
                <div class="section-title">✨ Overall Feedback</div>
                <div class="section-content highlight-emerald">
                    ${evaluation.overallFeedback}
                </div>
            </div>
        `;
    } else {
        container.innerHTML = `
            <div class="score-ring-container">
                <div class="score-ring">
                    <svg width="160" height="160">
                        <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(100, 116, 139, 0.2)" stroke-width="12"/>
                        <circle cx="80" cy="80" r="70" fill="none" stroke="#10b981" stroke-width="12"
                            stroke-dasharray="${2 * Math.PI * 70}"
                            stroke-dashoffset="${2 * Math.PI * 70 * (1 - evaluation.score / 100)}"
                            stroke-linecap="round"
                            style="transform: rotate(-90deg); transform-origin: center; transition: stroke-dashoffset 1s ease-out;"/>
                    </svg>
                    <div class="score-text">
                        <div class="score-value" style="color: ${evaluation.score >= 80 ? '#10b981' : evaluation.score >= 60 ? '#fbbf24' : '#f87171'}">
                            ${evaluation.score}
                        </div>
                        <div class="score-label">/ 100</div>
                    </div>
                </div>
            </div>
            
            <div class="evaluation-section">
                <div class="section-title">🎯 Pitch Accuracy</div>
                <div class="section-content highlight-emerald">
                    ${evaluation.pitchAccuracy}
                </div>
            </div>
            
            <div class="evaluation-section">
                <div class="section-title">💨 Breath Control</div>
                <div class="section-content highlight-cyan">
                    ${evaluation.breathControl}
                </div>
            </div>
            
            <div class="evaluation-section">
                <div class="section-title">🎵 Tone Quality</div>
                <div class="section-content highlight-yellow">
                    ${evaluation.toneQuality}
                </div>
            </div>
            
            <div class="evaluation-section">
                <div class="section-title">✨ Overall Feedback</div>
                <div class="section-content">
                    ${evaluation.overallFeedback}
                </div>
            </div>
        `;
    }
}

// ===== Event Handlers =====
function setupEventListeners() {
    // Mode switcher
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const mode = btn.dataset.mode;
            switchMode(mode);
        });
    });
    
    // Speaking category buttons
    document.querySelectorAll('#speakingCategories .category-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#speakingCategories .category-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.speaking.category = btn.dataset.category;
        });
    });
    
    // Speaking difficulty buttons
    document.querySelectorAll('#speakingDifficulty .diff-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#speakingDifficulty .diff-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.speaking.difficulty = btn.dataset.level;
        });
    });
    
    // Singing exercise buttons
    document.querySelectorAll('#singingExercises .category-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#singingExercises .category-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.singing.exercise = btn.dataset.exercise;
        });
    });
    
    // Singing difficulty buttons
    document.querySelectorAll('#singingDifficulty .diff-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#singingDifficulty .diff-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.singing.difficulty = btn.dataset.level;
        });
    });
    
    // Generate buttons
    document.getElementById('generateSpeakingBtn').addEventListener('click', async () => {
        if (!state.apiKey) {
            showError('Please connect your Pollinations account first');
            return;
        }
        
        const btn = document.getElementById('generateSpeakingBtn');
        btn.disabled = true;
        btn.textContent = '⏳ Generating...';
        
        try {
            const material = await generatePracticeMaterial(
                state.speaking.category,
                state.speaking.difficulty,
                'speaking'
            );
            
            state.speaking.material = material;
            const container = document.getElementById('speakingMaterial');
            container.innerHTML = `<div class="material-text">${material}</div>`;
            container.classList.add('has-content');
            
            document.getElementById('listenExampleBtn').style.display = 'block';
        } catch (error) {
            console.error('Generate error:', error);
            showError('Failed to generate material. Please try again.');
        } finally {
            btn.disabled = false;
            btn.textContent = '🎲 Generate';
        }
    });
    
    document.getElementById('generateSingingBtn').addEventListener('click', async () => {
        if (!state.apiKey) {
            showError('Please connect your Pollinations account first');
            return;
        }
        
        const btn = document.getElementById('generateSingingBtn');
        btn.disabled = true;
        btn.textContent = '⏳ Generating...';
        
        try {
            const material = await generatePracticeMaterial(
                state.singing.exercise,
                state.singing.difficulty,
                'singing'
            );
            
            state.singing.material = material;
            const container = document.getElementById('singingMaterial');
            container.innerHTML = `<div class="material-text">${material}</div>`;
            container.classList.add('has-content');
        } catch (error) {
            console.error('Generate error:', error);
            showError('Failed to generate exercise. Please try again.');
        } finally {
            btn.disabled = false;
            btn.textContent = '🎲 Generate';
        }
    });
    
    // Recording buttons
    document.getElementById('recordSpeakingBtn').addEventListener('click', async () => {
        if (!state.apiKey) {
            showError('Please connect your Pollinations account first');
            return;
        }
        
        if (!state.speaking.material) {
            showError('Please generate practice material first');
            return;
        }
        
        if (!state.speaking.isRecording) {
            const success = await startRecording('speaking');
            if (success) {
                document.getElementById('recordSpeakingBtn').textContent = '⏹️ Stop Recording';
                document.getElementById('recordSpeakingBtn').classList.remove('btn-primary');
                document.getElementById('recordSpeakingBtn').classList.add('btn-danger');
            }
        } else {
            stopRecording('speaking');
            document.getElementById('recordSpeakingBtn').textContent = '🎤 Start Recording';
            document.getElementById('recordSpeakingBtn').classList.remove('btn-danger');
            document.getElementById('recordSpeakingBtn').classList.add('btn-primary');
        }
    });
    
    document.getElementById('recordSingingBtn').addEventListener('click', async () => {
        if (!state.apiKey) {
            showError('Please connect your Pollinations account first');
            return;
        }
        
        if (!state.singing.material) {
            showError('Please generate exercise first');
            return;
        }
        
        if (!state.singing.isRecording) {
            const success = await startRecording('singing');
            if (success) {
                document.getElementById('recordSingingBtn').textContent = '⏹️ Stop Recording';
                document.getElementById('recordSingingBtn').classList.remove('btn-primary');
                document.getElementById('recordSingingBtn').classList.add('btn-danger');
            }
        } else {
            stopRecording('singing');
            state.singing.pitchHistory = [];
            document.getElementById('recordSingingBtn').textContent = '🎤 Start Recording';
            document.getElementById('recordSingingBtn').classList.remove('btn-danger');
            document.getElementById('recordSingingBtn').classList.add('btn-primary');
            document.getElementById('pitchTuner').style.display = 'none';
            document.getElementById('pitchStats').style.display = 'none';
        }
    });
    
    // Play buttons
    document.getElementById('playSpeakingBtn').addEventListener('click', () => {
        if (state.speaking.recordedBlob) {
            const audio = new Audio(URL.createObjectURL(state.speaking.recordedBlob));
            audio.play();
        }
    });
    
    document.getElementById('playSingingBtn').addEventListener('click', () => {
        if (state.singing.recordedBlob) {
            const audio = new Audio(URL.createObjectURL(state.singing.recordedBlob));
            audio.play();
        }
    });
    
    // Polli-connect event
    const polliConnect = document.querySelector('polli-connect');
    if (polliConnect) {
        polliConnect.addEventListener('change', () => {
            const apiKey = polliConnect.apiKey;
            state.apiKey = apiKey;
            
            const statusEl = document.getElementById('connectionStatus');
            const warningEl = document.getElementById('warningBanner');
            
            if (apiKey) {
                statusEl.querySelector('.status-dot').classList.add('connected');
                statusEl.querySelector('span').textContent = 'Connected';
                warningEl.classList.remove('show');
            } else {
                statusEl.querySelector('.status-dot').classList.remove('connected');
                statusEl.querySelector('span').textContent = 'Not Connected';
                warningEl.classList.add('show');
            }
        });
    }
}

function switchMode(mode) {
    state.currentMode = mode;
    
    // Update UI
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`.mode-btn[data-mode="${mode}"]`).classList.add('active');
    
    document.querySelectorAll('.studio').forEach(studio => {
        studio.classList.remove('active');
    });
    document.getElementById(`${mode}Studio`).classList.add('active');
}

// ===== Initialize =====
function init() {
    setupEventListeners();
    loadStats();
    
    // Check if not connected
    if (!state.apiKey) {
        document.getElementById('warningBanner').classList.add('show');
    }
    
    // Check browser support
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showError('Your browser does not support audio recording. Please use Chrome, Edge, or Firefox.');
    }
}

// Start the app
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
