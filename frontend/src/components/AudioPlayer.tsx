import { useState, useRef, useEffect } from 'react';
import './AudioPlayer.css';

function AudioPlayer() {
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    // Try to autoplay on mount (will only work if user has interacted with page)
    const audio = audioRef.current;
    if (audio && !isMuted) {
      audio.play().catch(() => {
        // Autoplay blocked, user needs to interact first
        setIsMuted(true);
      });
    }
  }, []);

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isMuted) {
      audio.play().then(() => {
        setIsMuted(false);
        setIsPlaying(true);
      }).catch((error: Error) => {
        console.error('Failed to play audio:', error);
      });
    } else {
      audio.pause();
      setIsMuted(true);
      setIsPlaying(false);
    }
  };

  return (
    <div className="audio-player">
      <button 
        className={`audio-toggle ${isPlaying ? 'playing' : ''}`}
        onClick={toggleMute}
        title={isMuted ? 'Unmute spooky sounds' : 'Mute spooky sounds'}
      >
        {isMuted ? '🔇' : '🔊'}
        <span className="audio-label">
          {isMuted ? 'Unmute' : 'Mute'} Spooky Sounds
        </span>
      </button>
      
      {/* Audio element - in a real app, you'd have an actual audio file */}
      {/* For now, this is a placeholder that would play spooky background music */}
      <audio 
        ref={audioRef} 
        loop
        src="/spooky-music.mp3"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
    </div>
  );
}

export default AudioPlayer;
