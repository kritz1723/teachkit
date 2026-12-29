// Classroom tools: covers to reveal, spotlight, replay, lesson summary, and (class.js) a timer, a name picker and teams.
import { Covers, coverType, CoverTool, coverSelection, coverWords, wordsIn, WORDS_ICON, COVER_ICON, COVER_COLORS } from './cover.js';
import { installClassTools } from './class.js';
import { Spotlight, SPOT_ICON } from './spotlight.js';
import { Replay, REPLAY_ICON, DRAW_ICON } from './replay.js';
import { openSummary, SUM_ICON } from './lessonsum.js';
import { StudentView, VIEW_ICON } from './studentview.js';
import { Notes, NOTES_ICON } from './notes.js';
import { openStudentCopy, COPY_ICON } from './studentcopy.js';
import { MAGIC_ICON } from '../whiteboard/laser.js';

export default {
  id: 'classroom',
  install(app) {
    app.covers = new Covers(app);
    app.registerType('cover', coverType);
    app.style.cover = { color: COVER_COLORS[0] };
    app.registerTool(new CoverTool(app, { id: 'cover', label: 'Cover', icon: COVER_ICON, colors: COVER_COLORS }));
    app.inserts.push({ id: 'cover', group: 'In class', label: 'Cover to reveal', hint: 'Hide an answer, then tap to show it', icon: COVER_ICON, run: () => app.setTool('cover') });
    app.selectionActions.push({ act: 'draw-it', label: 'Draw it step by step', icon: DRAW_ICON, when: (o) => o.some((q) => q.type !== 'cover'), run: (o) => app.replay.draw(o.map((q) => q.id)) });
    app.insertToggles.push({ key: 'drawIn', label: 'Draw it line by line as it goes on the board' });
    app.bus.on('inserted', (ids) => { if (app.settings.get().drawIn) app.replay.draw(ids); });
    app.selectionActions.push({ act: 'cover', label: 'Cover this', icon: COVER_ICON, when: (o) => o.some((q) => q.type !== 'cover'), run: coverSelection });
    app.selectionActions.push({ act: 'cover-words', label: 'Cover the words', icon: WORDS_ICON, when: (o) => o.length > 2 && !o.some((q) => q.type === 'cover') && wordsIn(o).length > 1 && o.some((q) => q.type !== 'text'), run: coverWords });
    installClassTools(app);
    app.spotlight = new Spotlight(app); app.replay = new Replay(app); app.lessonSummary = () => openSummary(app);
    app.studentView = new StudentView(app); app.notes = new Notes(app); app.studentCopy = () => openStudentCopy(app);
    app.inserts.push(
      { id: 'studentview', group: 'In class', label: 'Student view', hint: 'A clean window to share: board only', icon: VIEW_ICON, run: () => app.studentView.toggle() },
      { id: 'notes', group: 'In class', label: 'Teacher notes', hint: 'Private notes for this page', icon: NOTES_ICON, run: () => app.notes.toggle() },
      { id: 'magic', group: 'In class', label: 'Magic ink', hint: 'Writing that fades away by itself', icon: MAGIC_ICON, run: () => { app.style.laser.kind = 'magic'; app.setTool('laser'); } },
      { id: 'studentcopy', group: 'In class', label: 'Copy for students', hint: 'One file to send, opens on any phone', icon: COPY_ICON, run: () => app.studentCopy() },
      { id: 'spotlight', group: 'In class', label: 'Spotlight', hint: 'Darken all but one part of the board', icon: SPOT_ICON, run: () => app.spotlight.toggle() },
      { id: 'replay', group: 'In class', label: 'Replay this page', hint: 'Watch it being drawn again, step by step', icon: REPLAY_ICON, run: () => app.replay.start() },
      { id: 'drawpage', group: 'In class', label: 'Draw this page step by step', hint: 'Every diagram is drawn line by line', icon: DRAW_ICON, run: () => app.replay.draw() },
      { id: 'summary', group: 'In class', label: 'Lesson summary', hint: 'What we covered, key points and homework', icon: SUM_ICON, run: () => app.lessonSummary() });
  },
};
