import { useRef, useCallback } from 'react';

export function useAudioAnalysis() {
  const contextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const intervalRef = useRef(null);
  const dataRef = useRef([]);

  const startAnalysis = useCallback((stream) => {
    if (!stream) return;
    dataRef.current = [];
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      contextRef.current = ctx;
      analyserRef.current = analyser;
      sourceRef.current = source;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      intervalRef.current = setInterval(() => {
        analyser.getByteTimeDomainData(dataArray);
        let sum = 0;
        let max = 0;
        for (let i = 0; i < bufferLength; i++) {
          const v = Math.abs(dataArray[i] - 128);
          sum += v;
          if (v > max) max = v;
        }
        const avgVolume = (sum / bufferLength) * 100 / 128;
        const peakVolume = (max * 100) / 128;
        dataRef.current.push({ timestamp: Date.now(), avgVolume, peakVolume });
      }, 200);
    } catch (err) {
      console.warn('Audio analysis failed:', err.message);
    }
  }, []);

  const stopAnalysis = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (sourceRef.current) { try { sourceRef.current.disconnect(); } catch {} }
    if (contextRef.current) { try { contextRef.current.close(); } catch {} }
    contextRef.current = null;
    analyserRef.current = null;
    sourceRef.current = null;
    const data = [...dataRef.current];
    dataRef.current = [];
    return data;
  }, []);

  return { startAnalysis, stopAnalysis };
}
