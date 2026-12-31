/** Apart from the theme engine, so that a page without the documentation's frame does not load it. */

export const ELEMENT = 'snitt-dials';
/** The finished CSS, so the next page can have it before it paints anything. */
export const CSS_KEY = 'snitt-dials-css';

/** Runs in `<head>`, before React does. */
export const DIALS_SCRIPT = `try{var c=localStorage.getItem('${CSS_KEY}');if(c){var s=document.createElement('style');s.id='${ELEMENT}';s.textContent=c;document.head.appendChild(s)}}catch(e){}`;
