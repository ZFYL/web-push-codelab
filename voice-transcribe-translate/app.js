// Voice Transcribe & Translate App
// Using ElevenLabs Scribe v2 API and free translation APIs

class VoiceTranscribeApp {
    constructor() {
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.isRecording = false;
        this.audioContext = null;
        this.analyser = null;
        this.animationId = null;
        this.history = [];

        this.initElements();
        this.loadApiKey();
        this.loadHistory();
        this.initEventListeners();
        this.initAudioVisualizer();
    }

    initElements() {
        this.apiKeyInput = document.getElementById('apiKey');
        this.saveApiKeyBtn = document.getElementById('saveApiKey');
        this.recordBtn = document.getElementById('recordBtn');
        this.recordText = document.getElementById('recordText');
        this.recordingIndicator = document.getElementById('recordingIndicator');
        this.sourceLanguage = document.getElementById('sourceLanguage');
        this.targetLanguage = document.getElementById('targetLanguage');
        this.transcriptionDiv = document.getElementById('transcription');
        this.translationDiv = document.getElementById('translation');
        this.detectedLanguage = document.getElementById('detectedLanguage');
        this.copyTranscriptBtn = document.getElementById('copyTranscript');
        this.copyTranslationBtn = document.getElementById('copyTranslation');
        this.speakTranslationBtn = document.getElementById('speakTranslation');
        this.statusBar = document.getElementById('statusBar');
        this.statusText = document.getElementById('statusText');
        this.historyList = document.getElementById('historyList');
        this.clearHistoryBtn = document.getElementById('clearHistory');
        this.canvas = document.getElementById('waveform');
        this.canvasCtx = this.canvas.getContext('2d');
    }

    initEventListeners() {
        this.saveApiKeyBtn.addEventListener('click', () => this.saveApiKey());
        this.recordBtn.addEventListener('click', () => this.toggleRecording());
        this.copyTranscriptBtn.addEventListener('click', () => this.copyToClipboard('transcript'));
        this.copyTranslationBtn.addEventListener('click', () => this.copyToClipboard('translation'));
        this.speakTranslationBtn.addEventListener('click', () => this.speakText());
        this.clearHistoryBtn.addEventListener('click', () => this.clearHistory());

        // Keyboard shortcut for recording
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && e.target.tagName !== 'INPUT') {
                e.preventDefault();
                this.toggleRecording();
            }
        });
    }

    loadApiKey() {
        const savedKey = localStorage.getItem('elevenlabs_api_key');
        if (savedKey) {
            this.apiKeyInput.value = savedKey;
            this.updateStatus('API key loaded', 'success');
        }
    }

    saveApiKey() {
        const apiKey = this.apiKeyInput.value.trim();
        if (apiKey) {
            localStorage.setItem('elevenlabs_api_key', apiKey);
            this.showToast('API key saved!', 'success');
            this.updateStatus('API key saved', 'success');
        } else {
            this.showToast('Please enter an API key', 'error');
        }
    }

    getApiKey() {
        return localStorage.getItem('elevenlabs_api_key') || this.apiKeyInput.value.trim();
    }

    async toggleRecording() {
        if (this.isRecording) {
            await this.stopRecording();
        } else {
            await this.startRecording();
        }
    }

    async startRecording() {
        const apiKey = this.getApiKey();
        if (!apiKey) {
            this.showToast('Please enter your ElevenLabs API key first', 'error');
            this.apiKeyInput.focus();
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    sampleRate: 16000,
                    channelCount: 1,
                    echoCancellation: true,
                    noiseSuppression: true
                }
            });

            // Set up audio context for visualization
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const source = this.audioContext.createMediaStreamSource(stream);
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 256;
            source.connect(this.analyser);
            this.drawWaveform();

            // Set up media recorder
            this.mediaRecorder = new MediaRecorder(stream, {
                mimeType: this.getSupportedMimeType()
            });

            this.audioChunks = [];

            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };

            this.mediaRecorder.onstop = async () => {
                stream.getTracks().forEach(track => track.stop());
                await this.processAudio();
            };

            this.mediaRecorder.start(1000); // Collect data every second
            this.isRecording = true;
            this.updateRecordingUI(true);
            this.updateStatus('Recording...', 'processing');

        } catch (error) {
            console.error('Error starting recording:', error);
            this.showToast('Could not access microphone. Please grant permission.', 'error');
            this.updateStatus('Microphone access denied', 'error');
        }
    }

    getSupportedMimeType() {
        const types = [
            'audio/webm;codecs=opus',
            'audio/webm',
            'audio/ogg;codecs=opus',
            'audio/mp4',
            'audio/wav'
        ];
        for (const type of types) {
            if (MediaRecorder.isTypeSupported(type)) {
                return type;
            }
        }
        return 'audio/webm';
    }

    async stopRecording() {
        if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
            this.mediaRecorder.stop();
        }
        this.isRecording = false;
        this.updateRecordingUI(false);

        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        if (this.audioContext) {
            this.audioContext.close();
        }
    }

    updateRecordingUI(isRecording) {
        this.recordBtn.classList.toggle('recording', isRecording);
        this.recordText.textContent = isRecording ? 'Stop Recording' : 'Start Recording';
        this.recordingIndicator.classList.toggle('active', isRecording);
    }

    async processAudio() {
        if (this.audioChunks.length === 0) {
            this.updateStatus('No audio recorded', 'error');
            return;
        }

        this.updateStatus('Processing audio...', 'processing');
        this.transcriptionDiv.innerHTML = '<div class="loading"></div> Transcribing...';
        this.translationDiv.innerHTML = '<p class="placeholder">Waiting for transcription...</p>';

        const audioBlob = new Blob(this.audioChunks, { type: this.getSupportedMimeType() });

        try {
            // Transcribe using ElevenLabs Scribe v2
            const transcription = await this.transcribeAudio(audioBlob);

            if (transcription && transcription.text) {
                this.transcriptionDiv.innerHTML = `<p>${this.escapeHtml(transcription.text)}</p>`;

                // Update detected language
                if (transcription.language_code) {
                    this.detectedLanguage.textContent = transcription.language_code.toUpperCase();
                    this.detectedLanguage.style.display = 'inline-block';
                }

                // Translate the transcription
                await this.translateText(transcription.text, transcription.language_code);
            } else {
                this.transcriptionDiv.innerHTML = '<p class="placeholder">No speech detected</p>';
                this.updateStatus('No speech detected', 'error');
            }
        } catch (error) {
            console.error('Processing error:', error);
            this.transcriptionDiv.innerHTML = `<p style="color: var(--danger);">Error: ${this.escapeHtml(error.message)}</p>`;
            this.updateStatus('Error processing audio', 'error');
        }
    }

    async transcribeAudio(audioBlob) {
        const apiKey = this.getApiKey();
        const formData = new FormData();

        // Determine file extension based on mime type
        const mimeType = audioBlob.type;
        let extension = 'webm';
        if (mimeType.includes('ogg')) extension = 'ogg';
        else if (mimeType.includes('mp4')) extension = 'mp4';
        else if (mimeType.includes('wav')) extension = 'wav';

        formData.append('file', audioBlob, `recording.${extension}`);

        // Add language code if not auto-detect
        const sourceLang = this.sourceLanguage.value;
        if (sourceLang !== 'auto') {
            formData.append('language_code', sourceLang);
        }

        const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
            method: 'POST',
            headers: {
                'xi-api-key': apiKey
            },
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.detail?.message || `API error: ${response.status}`);
        }

        return await response.json();
    }

    async translateText(text, detectedLang) {
        this.translationDiv.innerHTML = '<div class="loading"></div> Translating...';

        const targetLang = this.targetLanguage.value;
        const sourceLang = detectedLang || this.sourceLanguage.value;

        // Skip translation if source and target are the same
        if (sourceLang === targetLang) {
            this.translationDiv.innerHTML = `<p>${this.escapeHtml(text)}</p>`;
            this.updateStatus('Complete (same language)', 'success');
            this.addToHistory(text, text, sourceLang, targetLang);
            return;
        }

        try {
            // Try MyMemory Translation API (free, no key required)
            const translation = await this.translateWithMyMemory(text, sourceLang, targetLang);

            this.translationDiv.innerHTML = `<p>${this.escapeHtml(translation)}</p>`;
            this.updateStatus('Complete!', 'success');
            this.addToHistory(text, translation, sourceLang, targetLang);

        } catch (error) {
            console.error('Translation error:', error);
            // Fallback: Try another free API
            try {
                const translation = await this.translateWithLibreTranslate(text, sourceLang, targetLang);
                this.translationDiv.innerHTML = `<p>${this.escapeHtml(translation)}</p>`;
                this.updateStatus('Complete!', 'success');
                this.addToHistory(text, translation, sourceLang, targetLang);
            } catch (fallbackError) {
                this.translationDiv.innerHTML = `<p style="color: var(--danger);">Translation failed. Original: ${this.escapeHtml(text)}</p>`;
                this.updateStatus('Translation failed', 'error');
            }
        }
    }

    async translateWithMyMemory(text, sourceLang, targetLang) {
        // MyMemory is a free translation API
        const langPair = `${sourceLang}|${targetLang}`;
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langPair}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.responseStatus === 200 && data.responseData?.translatedText) {
            return data.responseData.translatedText;
        }

        throw new Error('Translation failed');
    }

    async translateWithLibreTranslate(text, sourceLang, targetLang) {
        // LibreTranslate public instance
        const response = await fetch('https://libretranslate.com/translate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                q: text,
                source: sourceLang === 'auto' ? 'auto' : sourceLang,
                target: targetLang
            })
        });

        const data = await response.json();

        if (data.translatedText) {
            return data.translatedText;
        }

        throw new Error('Translation failed');
    }

    // Audio Visualization
    initAudioVisualizer() {
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        this.drawIdleWaveform();
    }

    resizeCanvas() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
    }

    drawIdleWaveform() {
        const { width, height } = this.canvas;
        this.canvasCtx.fillStyle = '#0f172a';
        this.canvasCtx.fillRect(0, 0, width, height);

        this.canvasCtx.beginPath();
        this.canvasCtx.strokeStyle = '#334155';
        this.canvasCtx.lineWidth = 2;
        this.canvasCtx.moveTo(0, height / 2);
        this.canvasCtx.lineTo(width, height / 2);
        this.canvasCtx.stroke();
    }

    drawWaveform() {
        if (!this.analyser) return;

        const bufferLength = this.analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        const { width, height } = this.canvas;

        const draw = () => {
            this.animationId = requestAnimationFrame(draw);
            this.analyser.getByteTimeDomainData(dataArray);

            this.canvasCtx.fillStyle = '#0f172a';
            this.canvasCtx.fillRect(0, 0, width, height);

            this.canvasCtx.lineWidth = 2;
            this.canvasCtx.strokeStyle = '#6366f1';
            this.canvasCtx.beginPath();

            const sliceWidth = width / bufferLength;
            let x = 0;

            for (let i = 0; i < bufferLength; i++) {
                const v = dataArray[i] / 128.0;
                const y = v * height / 2;

                if (i === 0) {
                    this.canvasCtx.moveTo(x, y);
                } else {
                    this.canvasCtx.lineTo(x, y);
                }

                x += sliceWidth;
            }

            this.canvasCtx.lineTo(width, height / 2);
            this.canvasCtx.stroke();
        };

        draw();
    }

    // History Management
    loadHistory() {
        const saved = localStorage.getItem('transcription_history');
        if (saved) {
            this.history = JSON.parse(saved);
            this.renderHistory();
        }
    }

    saveHistory() {
        localStorage.setItem('transcription_history', JSON.stringify(this.history.slice(-50))); // Keep last 50
    }

    addToHistory(original, translated, sourceLang, targetLang) {
        const item = {
            id: Date.now(),
            original,
            translated,
            sourceLang,
            targetLang,
            timestamp: new Date().toLocaleString()
        };
        this.history.unshift(item);
        this.saveHistory();
        this.renderHistory();
    }

    renderHistory() {
        if (this.history.length === 0) {
            this.historyList.innerHTML = '<p class="placeholder">No history yet</p>';
            return;
        }

        this.historyList.innerHTML = this.history.map(item => `
            <div class="history-item" data-id="${item.id}">
                <div class="history-item-header">
                    <span>${item.sourceLang?.toUpperCase() || 'AUTO'} → ${item.targetLang?.toUpperCase()}</span>
                    <span>${item.timestamp}</span>
                </div>
                <div class="history-item-content">
                    <p><strong>Original:</strong> ${this.escapeHtml(item.original)}</p>
                    <p><strong>Translation:</strong> ${this.escapeHtml(item.translated)}</p>
                </div>
            </div>
        `).join('');
    }

    clearHistory() {
        this.history = [];
        localStorage.removeItem('transcription_history');
        this.renderHistory();
        this.showToast('History cleared', 'success');
    }

    // Utility Functions
    copyToClipboard(type) {
        const element = type === 'transcript' ? this.transcriptionDiv : this.translationDiv;
        const text = element.textContent;

        if (text && !text.includes('will appear here')) {
            navigator.clipboard.writeText(text).then(() => {
                this.showToast('Copied to clipboard!', 'success');
            }).catch(() => {
                this.showToast('Failed to copy', 'error');
            });
        }
    }

    speakText() {
        const text = this.translationDiv.textContent;
        if (text && !text.includes('will appear here')) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = this.targetLanguage.value;
            speechSynthesis.speak(utterance);
        }
    }

    updateStatus(message, type = '') {
        this.statusText.textContent = message;
        this.statusBar.className = 'status-bar';
        if (type) {
            this.statusBar.classList.add(type);
        }
    }

    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new VoiceTranscribeApp();
});
