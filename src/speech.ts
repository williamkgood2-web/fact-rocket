/** Read-aloud using the browser's built-in voices (works offline on iPad). */

let voice: SpeechSynthesisVoice | null | undefined;

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = speechSynthesis.getVoices();
  if (!voices.length) return null;
  const en = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  return (
    en.find((v) => v.localService && v.lang === 'en-US' && v.default) ??
    en.find((v) => v.localService && v.lang === 'en-US') ??
    en.find((v) => v.localService) ??
    en[0] ??
    null
  );
}

export function speak(text: string): void {
  if (!canSpeak()) return;
  if (voice === undefined || voice === null) voice = pickVoice();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'en-US';
  u.rate = 0.9;
  speechSynthesis.speak(u);
}

export function stopSpeaking(): void {
  if (canSpeak()) speechSynthesis.cancel();
}

if (canSpeak()) speechSynthesis.addEventListener?.('voiceschanged', () => (voice = pickVoice()));
