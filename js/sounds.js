// sound effects made with the Web Audio API so no audio files are needed

let audioContext = null;

function getContext() {
  if (!audioContext) {
    const AudioClass = window.AudioContext || window.webkitAudioContext;
    audioContext = new AudioClass();
  }
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
  return audioContext;
}

// play one note
function playNote(frequency, startTime, length, type) {
  const context = getContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = type;
  oscillator.frequency.value = frequency;

  gain.gain.setValueAtTime(0.0001, context.currentTime + startTime);
  gain.gain.exponentialRampToValueAtTime(0.25, context.currentTime + startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + startTime + length);

  oscillator.connect(gain);
  gain.connect(context.destination);

  oscillator.start(context.currentTime + startTime);
  oscillator.stop(context.currentTime + startTime + length + 0.05);
}

// happy sound
export function playCorrect() {
  try {
    playNote(523.25, 0, 0.15, "sine");
    playNote(659.25, 0.12, 0.15, "sine");
    playNote(783.99, 0.24, 0.3, "sine");
  } catch (error) {
    console.log("sound not supported");
  }
}

// sad sound
export function playWrong() {
  try {
    playNote(220, 0, 0.2, "sawtooth");
    playNote(155.56, 0.18, 0.4, "sawtooth");
  } catch (error) {
    console.log("sound not supported");
  }
}

// time is up sound
export function playTimeUp() {
  try {
    playNote(300, 0, 0.15, "square");
    playNote(300, 0.25, 0.15, "square");
    playNote(200, 0.5, 0.35, "square");
  } catch (error) {
    console.log("sound not supported");
  }
}
