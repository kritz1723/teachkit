// Pictures for the board's tools, drawn to be known at a glance. The pen, highlighter and text show the
// colour they will write in (--tc, set on the button).
const s = (d) => `<svg class="pic" viewBox="0 0 28 28" aria-hidden="true">${d}</svg>`;
const E = 'stroke="#3b4048" stroke-width="1.1"'; // thin dark edge
const tilt = (d) => s(`<g transform="rotate(45 14 14)">${d}</g>`);
export const toolIcons = {
  select: s(`<path d="M7 3.500l15.500 10.700-7 1.300 4 7.300-3.200 1.700-3.900-7.300-5.200 4.900z" fill="#2b2f36" stroke="#fff" stroke-width="1.200"/>`),
  pen: tilt(`<path d="M10.500-2h7v17h-7z" fill="#f4f6f8" ${E}/><path d="M10.500 2.500h7v4h-7z" fill="#2b2f36" stroke="none"/><path d="M10.500 15h7l-2.200 7h-2.600z" fill="#9aa2ad" ${E}/><path d="M12.500 21.500h3L14 28z" fill="var(--tc,#1d1d1f)" stroke="var(--tc,#1d1d1f)" stroke-width="1"/>`),
  highlighter: tilt(`<path d="M8.500-2h11v14.500h-11z" fill="var(--tc,#ffd60a)" ${E}/><path d="M8.500 12.500h11l-2 5h-7z" fill="#4a5059" ${E}/><path d="M10.500 17.500h7v5l-7 3.500z" fill="var(--tc,#ffd60a)" ${E}/>`),
  eraser: tilt(`<path d="M8-1h12v9H8z" fill="#f2b544" ${E}/><path d="M11 -1v9M17 -1v9" stroke="#c98a1b" stroke-width="1"/><path d="M8 8h12v5.500H8z" fill="#cfd5dc" ${E}/><path d="M8 10.700h12" stroke="#8b939e" stroke-width="1"/><path d="M8 13.500h12V21a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4z" fill="#ff7d8c" ${E}/>`),
  shapes: s(`<path d="M9.500 2.500l6.800 11.500H2.700z" fill="#2a9d3a" stroke="none"/><rect x="3.500" y="16" width="10" height="10" rx="1.200" fill="#1f5bd8" stroke="none"/><circle cx="20" cy="17.500" r="6" fill="#e5383b" stroke="none"/>`),
  text: s(`<path d="M4.500 4h19v6h-2.600c-.3-2-.9-2.900-3-2.900h-1.700v14.300c0 1.300.6 1.700 2.600 1.800V25h-9.600v-1.800c2-.1 2.600-.5 2.600-1.800V7.100H10.100c-2.100 0-2.700.9-3 2.900H4.500z" fill="var(--tc,#1d1d1f)" stroke="none"/>`),
  // a can tipped over, with paint running out
  fill: s(`<path d="M8.500 11C5.500 5 13.500-.5 17 6" stroke="#3b4048" stroke-width="1.500"/><path d="M3.500 14.500L14.500 5l8.500 9.800-9.300 8.800a2.200 2.200 0 0 1-3.100-.1l-7.200-7.200a1.300 1.300 0 0 1 .1-1.800z" fill="#e6eaef" ${E}/><path d="M6.500 12L14.500 5l8.500 9.800c-4 1.600-6.500-2.300-10-1.300-2.800.8-4.500.500-6.500-1.500z" fill="#1f7af0" ${E}/><path d="M23 14.500c2.600 2.700 3.600 5.300 3.600 7.200a2.700 2.700 0 0 1-5.400 0c0-2 .3-4.300 1.800-7.200z" fill="#1f7af0" ${E}/>`),
  sticky: s(`<path d="M4 4h20v13.500L17.500 24H4z" fill="#ffd84d" ${E}/><path d="M24 17.500h-6.500V24z" fill="#e0ab12" ${E}/><path d="M8 9.500h12M8 13.500h9" stroke="#8a6a08" stroke-width="1.500"/>`),
  connector: s(`<path d="M12 8h4.500a4 4 0 0 1 4 4v3" stroke="#3b4048" stroke-width="2"/><path d="M17.300 14h6.400l-3.200 4z" fill="#3b4048" stroke="none"/><rect x="2" y="3.500" width="10" height="9" rx="1.500" fill="#8ec5ff" ${E}/><rect x="15" y="18" width="11" height="8" rx="1.500" fill="#9be3a7" ${E}/>`),
  laser: s(`<g transform="rotate(45 14 14)"><rect x="10.500" y="12" width="7" height="17" rx="1.500" fill="#4a5059" ${E}/><rect x="12.500" y="17" width="3" height="4" rx="1" fill="#ff5a5f" stroke="none"/></g><circle cx="20" cy="8" r="6.500" fill="#ff2d2d" opacity=".25" stroke="none"/><circle cx="20" cy="8" r="3.300" fill="#ff2d2d" stroke="none"/>`),
  circuit: s(`<path d="M2 22h7.500M18.500 22H26" stroke="#3b4048" stroke-width="2"/><path d="M14 3a7.500 7.500 0 0 1 4.300 13.600c-.8.700-1.100 1.400-1.100 2.400h-6.400c0-1-.3-1.700-1.100-2.400A7.500 7.500 0 0 1 14 3z" fill="#ffd84d" ${E}/><path d="M11.300 11.500l1.800 2.500 1-3 1 3 1.800-2.500" stroke="#b36b00" stroke-width="1.200"/><path d="M10.500 19h7v4.500a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2z" fill="#9aa2ad" ${E}/>`),
  wire: s(`<path d="M5 22c9 1 3-16 18-16" stroke="#d62828" stroke-width="3"/><circle cx="5" cy="22" r="3" fill="#fff" stroke="#3b4048" stroke-width="1.800"/><circle cx="23" cy="6" r="3" fill="#fff" stroke="#3b4048" stroke-width="1.800"/>`),
};
