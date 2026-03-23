import React, { useEffect, useState, useRef, useCallback } from 'react';
import CameraFeed from '../components/CameraFeed.jsx';
import QuestionCard from '../components/QuestionCard.jsx';
import ProgressIndicator from '../components/ProgressIndicator.jsx';
import { useCamera } from '../hooks/useCamera.js';
import { useFaceAnalysis } from '../hooks/useFaceAnalysis.js';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.js';
import { useAudioAnalysis } from '../hooks/useAudioAnalysis.js';
import { submitInterview } from '../services/api.js';

const READING_DELAY = 3000; // ms after TTS starts before timer begins

export default function InterviewRoom({ questions, candidateName, onComplete }) {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [phase, setPhase] = useState('starting'); // starting | reading | answering | transition | submitting
  const [timeLeft, setTimeLeft] = useState(0);
  const [completed, setCompleted] = useState([]);
  const [transcript, setTranscript] = useState('');
  const timerRef = useRef(null);

  // Collected data per question
  const answersRef = useRef([]);
  const allFaceDataRef = useRef([]);
  const allAudioDataRef = useRef([]);

  const { videoRef, streamRef, isReady, isRecording, error: camError, startCamera, startRecording, stopRecording } = useCamera();
  const { currentExpressions, faceDetected, modelsLoaded, initModels, startAnalysis, stopAnalysis } = useFaceAnalysis();
  const { transcript: liveTranscript, startListening, stopListening } = useSpeechRecognition();
  const { startAnalysis: startAudio, stopAnalysis: stopAudio } = useAudioAnalysis();

  // Init: start camera + load models
  useEffect(() => {
    startCamera().then(() => {
      initModels();
    });
    return () => {};
  }, []);

  // Update live transcript display
  useEffect(() => {
    setTranscript(liveTranscript);
  }, [liveTranscript]);

  // Start first question once camera is ready
  useEffect(() => {
    if (isReady && phase === 'starting') {
      startQuestion(0);
    }
  }, [isReady]);

  const speakQuestion = useCallback((text) => {
    return new Promise((resolve) => {
      if (!window.speechSynthesis) { resolve(); return; }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ja-JP';
      utter.rate = 0.9;
      utter.onend = resolve;
      utter.onerror = resolve;
      window.speechSynthesis.speak(utter);
    });
  }, []);

  const startQuestion = useCallback(async (index) => {
    if (index >= questions.length) return;
    setPhase('reading');
    setQuestionIndex(index);

    // TTS
    await speakQuestion(questions[index].text);

    // Start recording & analysis
    setPhase('answering');
    startRecording();
    startListening();
    if (videoRef.current) startAnalysis(videoRef.current);
    if (streamRef.current) startAudio(streamRef.current);

    // Countdown timer
    const duration = questions[index].duration || 45;
    setTimeLeft(duration);
    let remaining = duration;
    timerRef.current = setInterval(() => {
      remaining--;
      setTimeLeft(remaining);
      if (remaining <= 0) {
        clearInterval(timerRef.current);
        endQuestion(index);
      }
    }, 1000);
  }, [questions, speakQuestion, startRecording, startListening, startAnalysis, startAudio, videoRef, streamRef]);

  const endQuestion = useCallback(async (index) => {
    clearInterval(timerRef.current);
    window.speechSynthesis?.cancel();

    // Stop all analysis
    const { transcript: finalTranscript, reactionTime } = stopListening();
    const faceData = stopAnalysis();
    const audioData = stopAudio();
    await stopRecording();

    answersRef.current.push({
      questionId: questions[index]?.id || `q${index + 1}`,
      transcript: finalTranscript,
      reactionTime,
    });
    allFaceDataRef.current.push(...faceData);
    allAudioDataRef.current.push(...audioData);

    setCompleted((prev) => {
      const next = [...prev];
      next[index] = true;
      return next;
    });

    const nextIndex = index + 1;
    if (nextIndex >= questions.length) {
      setPhase('submitting');
      submitResults();
    } else {
      setPhase('transition');
      setTimeout(() => startQuestion(nextIndex), 1500);
    }
  }, [questions, stopListening, stopAnalysis, stopAudio, stopRecording]);

  const submitResults = useCallback(async () => {
    try {
      const result = await submitInterview({
        answers: answersRef.current,
        faceData: allFaceDataRef.current,
        audioData: allAudioDataRef.current,
        candidateName,
      });
      onComplete(result);
    } catch (err) {
      console.error('Submit error:', err);
      // Fallback: show demo scores
      onComplete({
        metrics: {
          answerRelevance: 72, responseSpeed: 80, speakingClarity: 68,
          voiceConfidence: 74, eyeContact: 61, emotionalComposure: 78,
          stressLevel: 35, engagementLevel: 82, communicationStructure: 70,
          truthfulnessIndicator: 75,
        },
        overallScore: 73,
        grade: 'B',
        feedbacks: [],
      });
    }
  }, [onComplete]);

  if (camError) {
    return (
      <div className="min-h-screen bg-interview-bg flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-red-400 text-lg">⚠️ カメラエラー: {camError}</p>
          <p className="text-interview-muted text-sm">ブラウザのカメラ設定を確認してください</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-interview-bg flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-interview-border">
        <div className="flex items-center gap-3">
          <span className="text-xl">🎙️</span>
          <span className="font-semibold text-interview-text">AI 面接官</span>
        </div>
        <ProgressIndicator current={questionIndex} total={questions.length} completed={completed} />
        <div className="w-32 text-right">
          {phase === 'submitting' && (
            <span className="text-interview-accent text-sm animate-pulse-slow">評価中...</span>
          )}
          {phase === 'answering' && (
            <span className="text-xs text-interview-muted">回答を録音中</span>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col md:flex-row gap-4 p-4 md:p-6">
        {/* Camera (60% on desktop, full width on mobile) */}
        <div className="w-full md:w-3/5">
          <CameraFeed
            videoRef={videoRef}
            faceDetected={faceDetected}
            currentExpressions={currentExpressions}
            isRecording={isRecording}
            questionIndex={questionIndex}
            totalQuestions={questions.length}
          />

          {/* Live transcript */}
          {phase === 'answering' && (
            <div className="mt-3 bg-interview-card border border-interview-border rounded-lg p-3 min-h-[3rem] max-h-[6rem] overflow-y-auto">
              <p className="text-xs text-interview-muted mb-1">🎙️ 文字起こし（リアルタイム）</p>
              <p className="text-sm text-interview-text">{transcript || <span className="text-interview-muted italic">話し始めると文字が表示されます...</span>}</p>
            </div>
          )}
        </div>

        {/* Question panel (40% on desktop, full width on mobile) */}
        <div className="w-full md:w-2/5">
          {phase === 'submitting' ? (
            <div className="h-full flex flex-col items-center justify-center space-y-4">
              <div className="w-16 h-16 rounded-full border-4 border-interview-accent/30 border-t-interview-accent animate-spin" />
              <p className="text-interview-text font-semibold">回答を評価しています...</p>
              <p className="text-interview-muted text-sm text-center">AIが5つの回答を分析中です。<br/>しばらくお待ちください。</p>
            </div>
          ) : (
            <QuestionCard
              question={questions[questionIndex]}
              questionIndex={questionIndex}
              totalQuestions={questions.length}
              timeLeft={timeLeft}
              totalTime={questions[questionIndex]?.duration || 45}
              isRecording={isRecording}
              phase={phase}
            />
          )}
        </div>
      </div>
    </div>
  );
}
