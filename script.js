// Speech Synthesis API
const synthesis = window.speechSynthesis;

// DOM Elements
const textInput = document.getElementById('textInput');
const langSelectBtn = document.getElementById('langSelectBtn');
const voiceSelectBtn = document.getElementById('voiceSelectBtn');
const ttsButton = document.getElementById('ttsButton');
const micButton = document.getElementById('micButton');
const speedOptionBtns = document.querySelectorAll('.speed-option-btn');
const speechStatus = document.getElementById('speechStatus');
const hiddenVoiceSelect = document.getElementById('hiddenVoiceSelect');

// State variables
let availableVoices = [];
let selectedVoice = null;
let selectedLang = 'en-US';
let currentSpeed = 1;
let isSpeaking = false;
let currentUtterance = null;

// ========== Voice Management ==========

/**
 * Load available voices from the Speech Synthesis API
 */
function loadVoices() {
    availableVoices = synthesis.getVoices();

    if (availableVoices.length === 0) {
        synthesis.addEventListener('voiceschanged', () => {
            availableVoices = synthesis.getVoices();
            populateVoiceData();
        });
    } else {
        populateVoiceData();
    }
}

/**
 * Populate voice data to hidden select and update button text
 */
function populateVoiceData() {
    if (availableVoices.length === 0) return;

    // Clear hidden select
    hiddenVoiceSelect.innerHTML = '';

    // Group voices by language
    const voicesByLang = {};
    availableVoices.forEach(voice => {
        const lang = voice.lang;
        if (!voicesByLang[lang]) {
            voicesByLang[lang] = [];
        }
        voicesByLang[lang].push(voice);
    });

    // Populate hidden select with all voices
    availableVoices.forEach(voice => {
        const option = document.createElement('option');
        option.value = voice.name;
        option.textContent = `${voice.name} (${voice.lang})`;
        option.setAttribute('data-lang', voice.lang);
        option.setAttribute('data-name', voice.name);
        hiddenVoiceSelect.appendChild(option);
    });

    // Set default voice (Albert or first English voice)
    let defaultVoice = availableVoices.find(v => v.name === 'Albert');
    if (!defaultVoice) {
        defaultVoice = availableVoices.find(v => v.lang === 'en-US') || availableVoices[0];
    }

    if (defaultVoice) {
        selectedVoice = defaultVoice;
        selectedLang = defaultVoice.lang;
        langSelectBtn.textContent = selectedLang;

        // Get voice name without language code
        let voiceName = defaultVoice.name;
        if (voiceName.length > 20) {
            voiceName = voiceName.substring(0, 18) + '...';
        }
        voiceSelectBtn.textContent = voiceName;
    }
}

/**
 * Show language selection dropdown
 */
function showLangDropdown() {
    // Get unique languages
    const uniqueLangs = [...new Set(availableVoices.map(v => v.lang))].sort();

    // Create dropdown menu
    const dropdown = document.createElement('div');
    dropdown.className = 'dropdown-menu';
    dropdown.style.cssText = `
    position: absolute;
    background: #1E2A52;
    border: 1px solid #2E5B84;
    border-radius: 12px;
    z-index: 1000;
    max-height: 200px;
    overflow-y: auto;
    min-width: 120px;
  `;

    uniqueLangs.forEach(lang => {
        const option = document.createElement('div');
        option.className = 'dropdown-item';
        option.textContent = lang;
        option.style.cssText = `
      padding: 8px 16px;
      cursor: pointer;
      color: #E3E8EF;
      font-size: 13px;
      transition: background 0.2s;
    `;
        option.onmouseenter = () => option.style.background = '#2E5B84';
        option.onmouseleave = () => option.style.background = 'transparent';
        option.onclick = () => {
            selectedLang = lang;
            langSelectBtn.textContent = lang;

            // Find first voice with this language
            const voiceWithLang = availableVoices.find(v => v.lang === lang);
            if (voiceWithLang) {
                selectedVoice = voiceWithLang;
                let voiceName = voiceWithLang.name;
                if (voiceName.length > 20) voiceName = voiceName.substring(0, 18) + '...';
                voiceSelectBtn.textContent = voiceName;
            }

            document.body.removeChild(dropdown);
        };
        dropdown.appendChild(option);
    });

    // Position dropdown
    const rect = langSelectBtn.getBoundingClientRect();
    dropdown.style.position = 'fixed';
    dropdown.style.top = `${rect.bottom + 5}px`;
    dropdown.style.left = `${rect.left}px`;
    document.body.appendChild(dropdown);

    // Close dropdown on click outside
    const closeDropdown = (e) => {
        if (!dropdown.contains(e.target) && e.target !== langSelectBtn) {
            dropdown.remove();
            document.removeEventListener('click', closeDropdown);
        }
    };
    setTimeout(() => document.addEventListener('click', closeDropdown), 0);
}

/**
 * Show voice selection dropdown
 */
function showVoiceDropdown() {
    // Filter voices by selected language
    const filteredVoices = availableVoices.filter(v => v.lang === selectedLang);

    if (filteredVoices.length === 0) {
        showStatus('No voices available for this language', true);
        return;
    }

    // Create dropdown menu
    const dropdown = document.createElement('div');
    dropdown.className = 'dropdown-menu';
    dropdown.style.cssText = `
    position: absolute;
    background: #1E2A52;
    border: 1px solid #2E5B84;
    border-radius: 12px;
    z-index: 1000;
    max-height: 200px;
    overflow-y: auto;
    min-width: 160px;
  `;

    filteredVoices.forEach(voice => {
        const option = document.createElement('div');
        option.className = 'dropdown-item';
        let displayName = voice.name;
        if (displayName.length > 25) displayName = displayName.substring(0, 23) + '...';
        option.textContent = displayName;
        option.style.cssText = `
      padding: 8px 16px;
      cursor: pointer;
      color: #E3E8EF;
      font-size: 13px;
      transition: background 0.2s;
    `;
        option.onmouseenter = () => option.style.background = '#2E5B84';
        option.onmouseleave = () => option.style.background = 'transparent';
        option.onclick = () => {
            selectedVoice = voice;
            let voiceName = voice.name;
            if (voiceName.length > 20) voiceName = voiceName.substring(0, 18) + '...';
            voiceSelectBtn.textContent = voiceName;
            document.body.removeChild(dropdown);
        };
        dropdown.appendChild(option);
    });

    // Position dropdown
    const rect = voiceSelectBtn.getBoundingClientRect();
    dropdown.style.position = 'fixed';
    dropdown.style.top = `${rect.bottom + 5}px`;
    dropdown.style.left = `${rect.left}px`;
    document.body.appendChild(dropdown);

    // Close dropdown on click outside
    const closeDropdown = (e) => {
        if (!dropdown.contains(e.target) && e.target !== voiceSelectBtn) {
            dropdown.remove();
            document.removeEventListener('click', closeDropdown);
        }
    };
    setTimeout(() => document.addEventListener('click', closeDropdown), 0);
}

// ========== Speed Management ==========

/**
 * Handle speed button click
 */
function onSpeedChange(speed) {
    currentSpeed = parseFloat(speed);

    // Update active state on buttons
    speedOptionBtns.forEach(btn => {
        const btnSpeed = btn.getAttribute('data-speed');
        if (parseFloat(btnSpeed) === currentSpeed) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

// ========== Text to Speech ==========

/**
 * Show status message
 */
function showStatus(message, isError = false) {
    speechStatus.textContent = message;
    speechStatus.classList.add('visible');

    setTimeout(() => {
        speechStatus.classList.remove('visible');
    }, 2500);
}

/**
 * Stop any ongoing speech
 */
function stopSpeech() {
    if (isSpeaking) {
        synthesis.cancel();
        isSpeaking = false;
        currentUtterance = null;
    }
}

/**
 * Convert text to speech
 */
function speakText() {
    const text = textInput.value.trim();

    // Validate input
    if (!text) {
        showStatus('Please enter some text to speak.', true);
        return;
    }

    // Stop any ongoing speech
    stopSpeech();

    // Create new utterance
    const utterance = new SpeechSynthesisUtterance(text);
    currentUtterance = utterance;

    // Set voice if selected
    if (selectedVoice) {
        utterance.voice = selectedVoice;
    }

    // Set speech rate (speed)
    utterance.rate = currentSpeed;

    // Set language based on selected voice
    if (selectedVoice) {
        utterance.lang = selectedVoice.lang;
    }

    // Event handlers
    utterance.onstart = () => {
        isSpeaking = true;
        ttsButton.disabled = true;
        micButton.disabled = true;
        showStatus('🔊 Speaking...');
    };

    utterance.onend = () => {
        isSpeaking = false;
        currentUtterance = null;
        ttsButton.disabled = false;
        micButton.disabled = false;
        showStatus('✅ Done speaking');
    };

    utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event);
        isSpeaking = false;
        currentUtterance = null;
        ttsButton.disabled = false;
        micButton.disabled = false;

        let errorMessage = 'Unable to speak. ';
        if (event.error === 'not-allowed') {
            errorMessage += 'Please allow speech permissions.';
        } else if (event.error === 'synthesis-failed') {
            errorMessage += 'Speech synthesis failed. Try again.';
        } else {
            errorMessage += 'Please try again.';
        }
        showStatus(errorMessage, true);
    };

    // Speak!
    synthesis.speak(utterance);
}

// ========== Speech Recognition ==========

/**
 * Check if browser supports Speech Recognition
 */
function isSpeechRecognitionSupported() {
    return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
}

/**
 * Initialize speech recognition for voice input
 */
function initSpeechRecognition() {
    if (!isSpeechRecognitionSupported()) {
        console.log('Speech recognition not supported in this browser');
        micButton.style.opacity = '0.5';
        micButton.disabled = true;
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.lang = selectedLang || 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    let isListening = false;

    micButton.addEventListener('click', () => {
        if (isListening) return;

        try {
            recognition.lang = selectedLang || 'en-US';
            recognition.start();
            isListening = true;
            micButton.style.background = '#6326a2';
            showStatus('🎤 Listening... Speak now');
        } catch (e) {
            console.error('Recognition error:', e);
            showStatus('Microphone access failed', true);
            isListening = false;
            micButton.style.background = '#1E2A52';
        }
    });

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        textInput.value = transcript;
        showStatus('✅ Voice input received');
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        micButton.style.background = '#1E2A52';
        isListening = false;

        let errorMsg = 'Voice input failed. ';
        if (event.error === 'not-allowed') {
            errorMsg += 'Please allow microphone access.';
        } else if (event.error === 'no-speech') {
            errorMsg += 'No speech detected. Try again.';
        } else {
            errorMsg += 'Try typing instead.';
        }
        showStatus(errorMsg, true);
    };

    recognition.onend = () => {
        micButton.style.background = '#1E2A52';
        isListening = false;
    };
}

// ========== Event Listeners ==========

// Voice selection buttons
langSelectBtn.addEventListener('click', showLangDropdown);
voiceSelectBtn.addEventListener('click', showVoiceDropdown);

// Speed buttons
speedOptionBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const speed = btn.getAttribute('data-speed');
        onSpeedChange(speed);
    });
});

// Text to Speech button
ttsButton.addEventListener('click', speakText);

// Stop speaking when page is about to unload
window.addEventListener('beforeunload', () => {
    if (isSpeaking) {
        synthesis.cancel();
    }
});

// Handle page visibility change
document.addEventListener('visibilitychange', () => {
    if (document.hidden && isSpeaking) {
        synthesis.cancel();
        isSpeaking = false;
        ttsButton.disabled = false;
        micButton.disabled = false;
    }
});

// Keyboard shortcut
textInput.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        speakText();
    }
});

// ========== Initialization ==========

/**
 * Initialize the application
 */
function init() {
    // Load voices
    if (synthesis.getVoices().length > 0) {
        loadVoices();
    } else {
        synthesis.addEventListener('voiceschanged', loadVoices);
    }

    // Set default speed
    onSpeedChange('1');

    // Initialize speech recognition
    initSpeechRecognition();
}

// Start the application
init();