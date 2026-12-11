let enabled = true;
export function setSpeechEnabled(v: boolean) {
  enabled = v;
  if (!v) globalThis.speechSynthesis?.cancel();
}

/** Read text aloud (kid mode). Emoji and notation-ish symbols are stripped. */
export function speak(text: string) {
  const synth = globalThis.speechSynthesis;
  if (!enabled || !synth) return;
  synth.cancel();
  const clean = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/—/g, ',');
  const u = new SpeechSynthesisUtterance(clean);
  u.rate = 0.92;
  u.pitch = 1.1;
  const voice = synth.getVoices().find((v) => v.lang.startsWith('en') && /Samantha|Karen|Daniel|Google/.test(v.name));
  if (voice) u.voice = voice;
  synth.speak(u);
}
