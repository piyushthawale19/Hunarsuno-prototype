/**
 * Developer-only Marathi Chirp 3 HD Voice Preview
 * 
 * This component provides a temporary interface for developers to preview
 * the four Google Cloud Text-to-Speech Chirp 3 HD Marathi voices.
 * 
 * Features:
 * - Plays the same sample text for all four voices
 * - Allows selection and saving of preferred voice to localStorage
 * - NOT added permanently to the learner examination screen
 * - Developer-only use
 * 
 * Voice options (Chirp 3 HD, Marathi mr-IN):
 * Female:
 *   - mr-IN-Chirp3-HD-Aoede
 *   - mr-IN-Chirp3-HD-Laomedeia
 * Male:
 *   - mr-IN-Chirp3-HD-Achird
 *   - mr-IN-Chirp3-HD-Fenrir
 * 
 * Selected voice is saved to localStorage under key "marathiTtsVoice"
 * and can be read by ExaminationPage.
 */

import React, { useState, useRef, useEffect } from 'react';

const SAMPLE_TEXT = 'नमस्कार! हुनरसुनोमध्ये आपले स्वागत आहे. आज आपण मोटर सुरक्षितपणे तपासण्याची योग्य पद्धत शिकणार आहोत.';

// Chirp 3 HD Marathi voice options
const VOICES = {
  female: {
    aoede: {
      name: 'mr-IN-Chirp3-HD-Aoede',
      label: 'Female: Aoede (Natural)',
    },
    laomedeia: {
      name: 'mr-IN-Chirp3-HD-Laomedeia',
      label: 'Female: Laomedeia (Clear)',
    },
  },
  male: {
    achird: {
      name: 'mr-IN-Chirp3-HD-Achird',
      label: 'Male: Achird (Clear)',
    },
    fenrir: {
      name: 'mr-IN-Chirp3-HD-Fenrir',
      label: 'Male: Fenrir (Natural)',
    },
  },
};

// Get all voices as a flat array
const ALL_VOICES = [
  { ...VOICES.female.aoede, category: 'female' },
  { ...VOICES.female.laomedeia, category: 'female' },
  { ...VOICES.male.achird, category: 'male' },
  { ...VOICES.male.fenrir, category: 'male' },
];

// Get voice by name
function findVoice(name: string) {
  return ALL_VOICES.find(v => v.name === name);
}

interface VoicePreviewProps {
  onVoiceSelected?: (voiceName: string) => void;
  initialVoice?: string;
}

export function VoicePreview({ onVoiceSelected, initialVoice }: VoicePreviewProps = {}) {
  const [voices, setVoices] = useState<typeof ALL_VOICES>(ALL_VOICES);
  const [selectedVoice, setSelectedVoice] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fetchRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initialize with saved voice from localStorage
  useEffect(() => {
    const savedVoice = localStorage.getItem('marathiTtsVoice');
    if (savedVoice) {
      setSelectedVoice(savedVoice);
      // Notify parent if callback provided
      onVoiceSelected?.(savedVoice);
    }
  }, [onVoiceSelected]);

  // Save voice to localStorage when selection changes
  useEffect(() => {
    if (selectedVoice) {
      localStorage.setItem('marathiTtsVoice', selectedVoice);
    }
  }, [selectedVoice]);

  const playPreview = async (voice: typeof ALL_VOICES[0]) => {
    setIsPlaying(true);
    setStatusMessage(`Playing ${voice.label}...`);
    
    // Clear any pending timeout
    if (fetchRef.current) {
      clearTimeout(fetchRef.current);
      fetchRef.current = null;
    }

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: SAMPLE_TEXT,
          languageCode: 'mr-IN',
          voiceName: voice.name,
          speakingRate: 0.95,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        setStatusMessage(`Error: ${response.status} - ${errorData.error || 'Unknown error'}`);
        return;
      }

      const data = await response.json();
      
      if (data.audioBase64) {
        // Create audio blob from base64
        const audioBytes = Uint8Array.from(atob(data.audioBase64), c => c.charCodeAt(0));
        const blob = new Blob([audioBytes], { type: 'audio/mp3' });
        const url = URL.createObjectURL(blob);
        
        if (audioRef.current) {
          audioRef.current.src = url;
          audioRef.current.play().catch(err => {
            setStatusMessage('Playback blocked or failed. Check console.');
          });
          setIsPlaying(true);
        }
      } else {
        setStatusMessage('No audio received from TTS service.');
      }
    } catch (err) {
      console.error('TTS preview error:', err);
      setStatusMessage('Failed to generate TTS audio. Check server logs.');
    } finally {
      // Don't auto-reset isPlaying - keep it while audio is playing
      // It will naturally fade out
    }
  };

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
    }
    setStatusMessage('');
  };

  return (
    <div className="voice-preview-panel">
      <div className="voice-preview-header">
        <span className="voice-preview-title">Marathi Chirp 3 HD Voice Preview</span>
        <button
          className="voice-preview-close-btn"
          onClick={stopPreview}
          title="Stop playback"
        >
          ✕
        </button>
      </div>

      <div className="voice-preview-intro">
        <p>Sample text: “{SAMPLE_TEXT}”</p>
        <p>Select a voice to preview. Selected voice is saved for examination use.</p>
      </div>

      {statusMessage ? (
        <div className="voice-preview-status">{statusMessage}</div>
      ) : (
        <p className="voice-preview-instruction">
          Click a preview button to hear each voice:
        </p>
      )}

      <div className="voice-preview-grid">
        {voices.map((voice) => (
          <div
            key={voice.name}
            className="voice-preview-card"
            onMouseEnter={() => setStatusMessage(`Preview: ${voice.label}`)}
          >
            <div className="voice-preview-info">
              <span className="voice-preview-name">{voice.label}</span>
              <span className="voice-preview-code">{voice.name}</span>
            </div>
            <button
              className="voice-preview-play-btn"
              onClick={e => {
                e.stopPropagation();
                playPreview(voice);
              }}
              disabled={isPlaying}
              title={isPlaying ? 'Stop current playback' : 'Play preview'}
            >
              {isPlaying ? 'Playing...' : 'Preview'}
            </button>
          </div>
        ))}
      </div>

      {selectedVoice && (
        <div className="voice-preview-selected">
          <strong>Selected:</strong> {ALL_VOICES.find(v => v.name === selectedVoice)?.label || selectedVoice}
          &nbsp;
          <button
            className="voice-preview-clear-btn"
            onClick={() => {
              setSelectedVoice(null);
              localStorage.removeItem('marathiTtsVoice');
            }}
            title="Clear saved voice"
          >
            Clear
          </button>
        </div>
      )}

      <div className="voice-preview-footer">
        <small>
          Developer interface — Not part of learner examination screen.{' '}
          Voice saved to localStorage for ExaminationPage usage.
        </small>
      </div>
    </div>
  );
}