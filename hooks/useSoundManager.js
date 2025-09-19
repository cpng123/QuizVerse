import { useEffect, useRef } from 'react';
import { Audio } from 'expo-av';

// A custom React hook to manage background music and sound effects (SFX).
// Supports toggling SFX/music, replaying/canceling specific sounds, and clean unloading.
export default function useSoundManager({ playMusic = true, playSFX = true }) {
  const bgMusicRef = useRef(null);
  const correctSoundRef = useRef(null);
  const wrongSoundRef = useRef(null);
  const countdownSoundRef = useRef(null);

  // Load all sounds once when the hook mounts
  useEffect(() => {
    const loadSounds = async () => {
      if (playSFX) {
        // Preload all SFX asynchronously
        const [correct, wrong, countdown] = await Promise.all([
          Audio.Sound.createAsync(require('../assets/sounds/correct.mp3')),
          Audio.Sound.createAsync(require('../assets/sounds/wrong.mp3')),
          Audio.Sound.createAsync(require('../assets/sounds/countdown.mp3')),
        ]);
        correctSoundRef.current = correct.sound;
        wrongSoundRef.current = wrong.sound;
        countdownSoundRef.current = countdown.sound;
      }

      if (playMusic) {
        // Load and autoplay background music in loop
        const { sound } = await Audio.Sound.createAsync(
          require('../assets/sounds/background.mp3'),
          {
            shouldPlay: true,
            isLooping: true,
            volume: 0.5,
          }
        );
        bgMusicRef.current = sound;
      }
    };

    loadSounds();

    // Cleanup on unmount: unload all sounds
    return () => {
      correctSoundRef.current?.unloadAsync();
      wrongSoundRef.current?.unloadAsync();
      countdownSoundRef.current?.unloadAsync();
      bgMusicRef.current?.unloadAsync();
    };
  }, [playMusic, playSFX]);

  // ── Sound Playback Methods ──

  /** Play correct answer sound */
  const playCorrect = () => {
    if (playSFX) correctSoundRef.current?.replayAsync();
  };

  /** Play wrong answer sound */
  const playWrong = () => {
    if (playSFX) wrongSoundRef.current?.replayAsync();
  };

  /** Play countdown ticking sound */
  const playCountdown = () => {
    if (playSFX) countdownSoundRef.current?.replayAsync();
  };

  /** Stop countdown sound if needed */
  const stopCountdown = () => {
    countdownSoundRef.current?.stopAsync();
  };

  /** Stop background music */
  const stopMusic = () => {
    bgMusicRef.current?.stopAsync();
  };

  /** Resume background music */
  const resumeMusic = () => {
    if (playMusic) bgMusicRef.current?.playAsync();
  };

  // Expose sound control functions to the consuming component
  return {
    playCorrect,
    playWrong,
    playCountdown,
    stopCountdown,
    stopMusic,
    resumeMusic,
    bgMusicRef,
  };
}