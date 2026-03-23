import { useRef, useState, useCallback } from 'react';

const MODEL_URL = '/models';

let faceApiLoaded = false;
let faceApiLoading = false;

async function loadFaceApi() {
  if (faceApiLoaded) return true;
  if (faceApiLoading) {
    await new Promise((r) => setTimeout(r, 500));
    return faceApiLoaded;
  }
  faceApiLoading = true;
  try {
    const faceapi = window.faceapi;
    if (!faceapi) throw new Error('face-api.js not loaded');
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
    ]);
    faceApiLoaded = true;
    console.log('face-api.js models loaded');
    return true;
  } catch (err) {
    console.warn('face-api.js model load failed:', err.message);
    faceApiLoaded = false;
    return false;
  } finally {
    faceApiLoading = false;
  }
}

function calcEyeContactScore(landmarks) {
  if (!landmarks) return 60;
  try {
    const positions = landmarks.positions;
    // Left eye center: landmarks 36-41, Right eye center: 42-47
    const leftEye = positions.slice(36, 42).reduce((a, p) => ({ x: a.x + p.x / 6, y: a.y + p.y / 6 }), { x: 0, y: 0 });
    const rightEye = positions.slice(42, 48).reduce((a, p) => ({ x: a.x + p.x / 6, y: a.y + p.y / 6 }), { x: 0, y: 0 });
    const noseTip = positions[30];
    // If eyes are relatively symmetric and nose is centered → looking at camera
    const eyeCenter = { x: (leftEye.x + rightEye.x) / 2, y: (leftEye.y + rightEye.y) / 2 };
    const horizontalOffset = Math.abs(noseTip.x - eyeCenter.x) / (rightEye.x - leftEye.x);
    // Low offset = looking forward = high score
    const score = Math.max(0, Math.min(100, 100 - horizontalOffset * 120));
    return score;
  } catch {
    return 60;
  }
}

export function useFaceAnalysis() {
  const intervalRef = useRef(null);
  const dataRef = useRef([]);
  const [currentExpressions, setCurrentExpressions] = useState(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);

  const initModels = useCallback(async () => {
    const ok = await loadFaceApi();
    setModelsLoaded(ok);
    return ok;
  }, []);

  const startAnalysis = useCallback((videoEl) => {
    if (!window.faceapi || !videoEl) return;
    dataRef.current = [];

    intervalRef.current = setInterval(async () => {
      try {
        const faceapi = window.faceapi;
        const result = await faceapi
          .detectSingleFace(videoEl, new faceapi.TinyFaceDetectorOptions({ scoreThreshold: 0.4 }))
          .withFaceLandmarks(true)
          .withFaceExpressions();

        const timestamp = Date.now();
        if (result) {
          const expressions = result.expressions;
          const eyeContactScore = calcEyeContactScore(result.landmarks);
          const frame = { timestamp, faceDetected: true, expressions, eyeContactScore };
          dataRef.current.push(frame);
          setCurrentExpressions(expressions);
          setFaceDetected(true);
        } else {
          dataRef.current.push({ timestamp, faceDetected: false, expressions: null, eyeContactScore: 0 });
          setFaceDetected(false);
          setCurrentExpressions(null);
        }
      } catch (err) {
        // Silently ignore analysis errors
      }
    }, 500);
  }, []);

  const stopAnalysis = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    const data = [...dataRef.current];
    dataRef.current = [];
    return data;
  }, []);

  return { currentExpressions, faceDetected, modelsLoaded, initModels, startAnalysis, stopAnalysis };
}
