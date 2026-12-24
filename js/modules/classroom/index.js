// Classroom tools: covers to reveal, and (class.js) a timer, a name picker and teams.
import { Covers, coverType, CoverTool, coverSelection, COVER_ICON, COVER_COLORS } from './cover.js';
import { installClassTools } from './class.js';

export default {
  id: 'classroom',
  install(app) {
    app.covers = new Covers(app);
    app.registerType('cover', coverType);
    app.style.cover = { color: COVER_COLORS[0] };
    app.registerTool(new CoverTool(app, { id: 'cover', label: 'Cover', icon: COVER_ICON, colors: COVER_COLORS }));
    app.inserts.push({ id: 'cover', group: 'In class', label: 'Cover to reveal', hint: 'Hide an answer, then tap to show it', icon: COVER_ICON, run: () => app.setTool('cover') });
    app.selectionActions.push({ act: 'cover', label: 'Cover this', icon: COVER_ICON, when: (o) => o.some((q) => q.type !== 'cover'), run: coverSelection });
    installClassTools(app);
  },
};
