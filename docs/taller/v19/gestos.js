// Gestos que se mandan desde el móvil: emojis, frases y bailes. Los usan el tablero (main.js) y el palco de los minijuegos (mgpalco.js).
export const REACTS = ['😂', '😮', '👏', '😡', '😭', '🥳', '🔥', '😎'];
export const PHRASES = ['¡Vamos!', '¡Qué suerte!', '¡Nooo!', 'Bien jugado', '¡Voy a por ti!', '¡Ja, ja, ja!', '¡Venga ya!', '¡Toma ya!', '¡Tú puedes!', '¡Cuidado!', '¡Casi!', '¡Revancha!'];
export const EMOTES = [{ k: 'baile', nm: 'Bailar' }, { k: 'saludo', nm: 'Saludar' }, { k: 'salto', nm: 'Saltar' }, { k: 'giro', nm: 'Girar' }];
const SV = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const EMO_IC = {
  baile: SV('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
  saludo: SV('<path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11"/><path d="M10 10V4.5a1.5 1.5 0 0 1 3 0V10"/><path d="M13 10V5.5a1.5 1.5 0 0 1 3 0V12"/><path d="M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.6-2.2L4 15.2a1.5 1.5 0 0 1 2.2-2L7 14"/>'),
  salto: SV('<path d="M12 20V6"/><path d="M6 11l6-6 6 6"/><path d="M5 21h14"/>'),
  giro: SV('<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>'),
};
// Lo que llega de un móvil: { i } emoji, { f } frase o { e } baile. Devuelve true si es uno de los que hay
export const gestoOk = (re) => !!re && ((Number.isInteger(re.i) && !!REACTS[re.i]) || (Number.isInteger(re.f) && !!PHRASES[re.f]) || EMOTES.some((x) => x.k === re.e));
