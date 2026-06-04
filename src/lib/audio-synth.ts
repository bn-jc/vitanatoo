/**
 * Web Audio API synthesizer for organic, client-side sound effects.
 * This runs completely locally in the browser with zero asset dependencies.
 */

/**
 * Synthesizes a beautiful metallic/crystal wind chime arpeggio.
 * Ideal for clean, elegant, and photo-hero entrances.
 */
export function playChimeSound() {
  if (typeof window === "undefined") return;
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    // A major arpeggio: F5, A5, C6, F6
    const notes = [698.46, 880.00, 1046.50, 1396.91];
    const now = ctx.currentTime;
    
    notes.forEach((freq, index) => {
      const time = now + index * 0.08; // Staggered arpeggio effect
      
      // Principal pure sine oscillator
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, time);
      
      // Overtone frequency (triangle wave for chime/sparkle)
      const chimeOsc = ctx.createOscillator();
      chimeOsc.type = "triangle";
      chimeOsc.frequency.setValueAtTime(freq * 2.01, time); // Detuned for organic chorus feel
      
      // Gain envelope (instant attack, slow natural exponential decay)
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0, time);
      gainNode.gain.linearRampToValueAtTime(0.08, time + 0.015);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 1.2);
      
      // Lowpass filter to smooth overtones
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(3200, time);
      
      osc.connect(gainNode);
      chimeOsc.connect(gainNode);
      gainNode.connect(filter);
      filter.connect(ctx.destination);
      
      osc.start(time);
      chimeOsc.start(time);
      osc.stop(time + 1.3);
      chimeOsc.stop(time + 1.3);
    });
  } catch (e) {
    console.error("Failed to play synthesized chime sound:", e);
  }
}

/**
 * Synthesizes a soft organic paper sliding or whoosh effect.
 * Ideal for interactive envelopes and gatefold doors opening.
 */
export function playOpenSound() {
  if (typeof window === "undefined") return;
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    const duration = 0.65; // Seconds
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    // Generate white noise buffer
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noiseNode = ctx.createBufferSource();
    noiseNode.buffer = buffer;
    
    // Bandpass filter to sweep frequency and model friction
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.setValueAtTime(3.5, ctx.currentTime);
    filter.frequency.setValueAtTime(140, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1600, ctx.currentTime + 0.5);
    
    // Gain envelope (soft attack, linear build-up, quick exponential decay)
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.12);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    
    noiseNode.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    noiseNode.start();
    noiseNode.stop(ctx.currentTime + duration);
  } catch (e) {
    console.error("Failed to play synthesized envelope sound:", e);
  }
}
