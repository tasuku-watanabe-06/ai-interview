import { useRef, useState, useCallback } from 'react';

export function useSpeechRecognition() {
  const recognitionRef = useRef(null);
  const transcriptRef = useRef('');
  const startTimeRef = useRef(null);
  const firstWordTimeRef = useRef(null);
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);

  const isSupported = typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const startListening = useCallback(() => {
    if (!isSupported) return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'ja-JP';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    transcriptRef.current = '';
    firstWordTimeRef.current = null;
    startTimeRef.current = Date.now();

    recognition.onresult = (event) => {
      let finalText = '';
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalText += event.results[i][0].transcript;
        }
      }
      if (finalText && !firstWordTimeRef.current) {
        firstWordTimeRef.current = Date.now();
      }
      transcriptRef.current = finalText;
      setTranscript(finalText);
    };

    recognition.onerror = (e) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') {
        console.warn('Speech recognition error:', e.error);
      }
    };

    recognition.onend = () => {
      // Auto-restart if still listening (Chrome stops after silence)
      if (recognitionRef.current === recognition) {
        try { recognition.start(); } catch {}
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch (e) {
      console.warn('Could not start speech recognition:', e);
    }
  }, [isSupported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      const r = recognitionRef.current;
      recognitionRef.current = null;
      try { r.stop(); } catch {}
    }
    setIsListening(false);
    const reactionTime = firstWordTimeRef.current
      ? firstWordTimeRef.current - startTimeRef.current
      : 5000;
    const finalTranscript = transcriptRef.current;
    transcriptRef.current = '';
    setTranscript('');
    return { transcript: finalTranscript, reactionTime };
  }, []);

  return { transcript, isListening, isSupported, startListening, stopListening };
}
