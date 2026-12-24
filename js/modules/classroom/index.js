// Classroom tools: covers to reveal, spotlight, replay, lesson summary, and (class.js) a timer, a name picker and teams.
import { Covers, coverType, CoverTool, coverSelection, COVER_ICON, COVER_COLORS } from './cover.js';
import { installClassTools } from './class.js';
import { Spotlight, SPOT_ICON } from './spotlight.js';
import { Replay, REPLAY_ICON } from './replay.js';
import { openSummary, SUM_ICON } from './lessonsum.js';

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
    app.spotlight = new Spotlight(app); app.replay = new Replay(app); app.lessonSummary = () => openSummary(app);
    app.inserts.push(
      { id: 'spotlight', group: 'In class', label: 'Spotlight', hint: 'Darken all but one part of the board', icon: SPOT_ICON, run: () => app.spotlight.toggle() },
      { id: 'replay', group: 'In class', label: 'Replay this page', hint: 'Watch it being drawn again, step by step', icon: REPLAY_ICON, run: () => app.replay.start() },
      { id: 'summary', group: 'In class', label: 'Lesson summary', hint: 'What we covered, key points and homework', icon: SUM_ICON, run: () => app.lessonSummary() });
  },
};
