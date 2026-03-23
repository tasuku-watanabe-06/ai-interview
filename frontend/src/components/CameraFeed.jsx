import React from 'react';

export default function CameraFeed({ videoRef, faceDetected, currentExpressions, isRecording, questionIndex, totalQuestions }) {
  const dominantEmotion = currentExpressions
    ? Object.entries(currentExpressions).sort((a, b) => b[1] - a[1])[0]
    : null;

  const emotionLabel = {
    neutral: '😐 落ち着き',
    happy: '😊 笑顔',
    surprised: '😮 驚き',
    fearful: '😰 緊張',
    angry: '😠 緊張',
    sad: '😔 沈んだ',
    disgusted: '😒 不満',
  };

  return (
    <div className="relative w-full h-full flex flex-col">
      {/* Video */}
      <div className="relative flex-1 overflow-hidden rounded-xl bg-black border border-interview-border">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover"
          style={{ transform: 'scaleX(-1)' }}
        />

        {/* Recording indicator */}
        {isRecording && (
          <div className="absolute top-3 left-3 flex items-center gap-2 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 recording-dot" />
            <span className="text-xs text-white font-medium">REC</span>
          </div>
        )}

        {/* Question progress */}
        {totalQuestions > 0 && (
          <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1.5">
            <span className="text-xs text-white font-medium">
              {questionIndex + 1} / {totalQuestions}
            </span>
          </div>
        )}

        {/* Face detection status */}
        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${faceDetected ? 'bg-green-400' : 'bg-yellow-400'}`} />
          <span className="text-xs text-white/70">
            {faceDetected ? '顔認識中' : '顔が検出されていません'}
          </span>
        </div>

        {/* Dominant emotion */}
        {dominantEmotion && faceDetected && (
          <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1">
            <span className="text-xs text-white/80">
              {emotionLabel[dominantEmotion[0]] || dominantEmotion[0]}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
