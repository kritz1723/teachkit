// Material: books and resources, with links into the board. M1 sets up the tab; the library
// (M3) and marks/clips (M4) come next. Books stay on this device and are never uploaded.
import { icons } from '../../core/icons.js';

export default {
  id: 'material',
  tab: {
    label: 'Material',
    icon: icons.book,
    mount(el) {
      el.innerHTML = `
        <div class="empty">
          <div class="empty-icon">${icons.book}</div>
          <h2>Your books and material</h2>
          <p>Coming next: add PDF books from a folder on this PC or import them, read and search them,
          mark a diagram, problem or section, and drop it onto the board. Tap it there to jump back to the page.</p>
          <p class="tip">Books stay on this device. They are never uploaded.</p>
        </div>`;
    },
  },
};
