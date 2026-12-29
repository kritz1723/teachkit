// Lessons: question bank, exit quiz, and lesson plans to start from (built in, or the teacher's own).
import { Bank } from './bank.js';
import { PLANS } from './plans.js';
import { plans, questions } from './store.js';
import { uuid } from '../../core/scene.js';

const i = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const BANK = i('<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M10 9.500a2 2 0 1 1 2.600 1.900c-.4.200-.6.500-.6 1.100M12 15v.01"/>'), QUIZ = i('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.500 8.500l1.200 1.200 2-2.200M14 8.500h2M8.500 14.500l1.200 1.200 2-2.200M14 14.500h2"/>');

export default {
  id: 'lessons',
  install(app) {
    const bank = app.bank = new Bank(app);
    app.backups?.push({ key: 'questions', ...questions }, { key: 'plans', ...plans });
    for (const [id, label, icon, hint] of [['quiz', 'Exit quiz', QUIZ, 'Pick questions for the end of the lesson'], ['bank', 'Question bank', BANK, 'Keep your own questions and reuse them']]) app.inserts.push({ id, group: 'In class', label, hint, icon, run: () => bank.open() });
    app.selectionActions.push({ act: 'to-bank', label: 'Save as a question', icon: BANK, when: (o) => o.some((q) => q.type !== 'cover'), run: (o) => bank.fromSelection(o) });

    app.templates.push(...PLANS.map((p) => ({ ...p, plan: true })));
    const own = (p) => ({ id: 'own-' + p.id, title: p.title, about: 'Your lesson plan', plan: true, own: p.id, v: p.v, assets: p.assets, build: () => structuredClone(p.pages) });
    const read = async () => { const l = await plans.list().catch(() => []); app.templates = [...l.sort((a, b) => a.created - b.created).map(own), ...app.templates.filter((t) => !t.own)]; app.bus.emit('templates'); };
    app.lessonPlans = {
      async save() {
        const name = prompt('Name this lesson plan. It will be on Home, to start new lessons from:', app.note.title);
        if (!name?.trim()) return;
        const n = app.note;
        app.pruneAssets(n);
        try { await plans.put({ id: uuid(), title: name.trim().slice(0, 80), v: n.v, pages: n.pages, assets: n.assets, created: Date.now() }); } catch { app.toast('Could not save the lesson plan in this browser.', 5000); return; }
        await read(); app.toast(`"${name.trim()}" is on Home, under Start from a lesson plan.`, 4000);
      },
      async remove(id) { await plans.remove(id); await read(); },
    };
    read();
  },
};
