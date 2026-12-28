/** Runs before the first paint, so a saved theme never flashes. */
export const THEME_SCRIPT = `try{const t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch{}`;
