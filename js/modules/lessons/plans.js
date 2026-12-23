// Ready-made lesson plans for any subject. build() returns pages: [{ bg, objects }]. Pure.
import { uuid } from '../../core/scene.js';
const INK = '#1d1d1f', SOFT = '#6b7480', BLUE = '#1f5bd8', LINE = '#9aa4b2';
const text = (t, x, y, size = 26, color = INK) => ({ id: uuid(), type: 'text', x, y, text: t, size, color });
const box = (x, y, w, h, fill, color = LINE) => ({ id: uuid(), type: 'shape', kind: 'rect', x, y, w, h, rot: 0, color, sw: 2, ...(fill ? { fill } : {}) });
const oval = (x, y, w, h, fill) => ({ id: uuid(), type: 'shape', kind: 'ellipse', x, y, w, h, rot: 0, color: LINE, sw: 2.5, ...(fill ? { fill } : {}) });
const line = (x1, y1, x2, y2) => ({ id: uuid(), type: 'shape', kind: 'line', x1, y1, x2, y2, color: LINE, w: 2 });
const cover = (x, y, w, h) => ({ id: uuid(), type: 'cover', x, y, w, h, color: '#d9dee6' });
const page = (title, tip, objects) => ({ bg: 'plain', objects: [text(title, 0, 0, 40, BLUE), text(tip, 0, 54, 20, SOFT), ...objects] });
const panel = (label, x, y, w, h, fill) => [box(x, y, w, h, fill), text(label, x + 16, y + 12, 22, SOFT)];

export const PLANS = [
  { id: 'plan-lesson', title: 'Full lesson', about: 'Warm-up, explain, practise, exit quiz', build: () => [
    page('Warm-up', '5 minutes: a question from last time', [...panel('Question', 0, 100, 960, 200, '#eef4ff'), ...panel('Your ideas', 0, 324, 960, 240)]),
    page('Today', 'By the end you can…', [...panel('Goals', 0, 100, 400, 464, '#fff8e1'), ...panel('Explain', 424, 100, 536, 464)]),
    page('Practice', 'Try it, then compare answers', [...panel('1', 0, 100, 468, 220), ...panel('2', 492, 100, 468, 220), ...panel('3', 0, 344, 468, 220), ...panel('4', 492, 344, 468, 220)]),
    page('Exit quiz', 'Write a question and its answer, then cover the answer again. Or use Insert > Exit quiz.', [0, 1, 2].flatMap((i) => [text(`${i + 1}.`, 0, 116 + i * 156, 28), box(52, 104 + i * 156, 600, 124), cover(676, 104 + i * 156, 284, 124)])),
  ] },
  { id: 'plan-worked', title: 'Worked example', about: 'I do, we do, you do', build: () => [
    page('I do', 'Watch and listen', [...panel('Problem', 0, 100, 960, 130, '#eef4ff'), ...panel('Steps', 0, 254, 640, 330), ...panel('Why?', 664, 254, 296, 330, '#fff8e1')]),
    page('We do', 'Tell me the next step', [...panel('Problem', 0, 100, 960, 130, '#eef4ff'), ...panel('Steps', 0, 254, 960, 330)]),
    page('You do', 'On your own, 5 minutes', [...panel('Problem', 0, 100, 960, 130, '#e8f6ea'), ...panel('Your working', 0, 254, 640, 330), text('Answer', 680, 266, 22, SOFT), cover(664, 304, 296, 280)]),
  ] },
  { id: 'plan-word', title: 'New word or idea', about: 'Meaning, facts, examples, non-examples', build: () => [
    page('New word', 'Fill it in together', [...panel('What it means', 0, 100, 480, 240, '#eef4ff'), ...panel('Facts about it', 480, 100, 480, 240, '#fff8e1'), box(0, 340, 480, 240, '#e8f6ea'), text('Examples', 16, 540, 22, SOFT), box(480, 340, 480, 240, '#fdecea'), text('Not examples', 780, 540, 22, SOFT), oval(350, 285, 260, 110, '#ffffff')]),
  ] },
  { id: 'plan-compare', title: 'Compare two things', about: 'What is the same, what is different', build: () => [
    page('Compare', 'Different on the outside, the same in the middle', [oval(0, 120, 580, 440), oval(380, 120, 580, 440), text('Only A', 150, 170, 24, SOFT), text('Both', 453, 240, 24, SOFT), text('Only B', 740, 170, 24, SOFT)]),
  ] },
  { id: 'plan-kwl', title: 'Start a new topic', about: 'What we know, want to know, learned', build: () => [
    page('New topic', 'Fill in the first two now and the last one at the end', [...panel('What we know', 0, 100, 304, 470, '#eef4ff'), ...panel('What we want to know', 328, 100, 304, 470, '#fff8e1'), ...panel('What we learned', 656, 100, 304, 470, '#e8f6ea')]),
  ] },
  { id: 'plan-notes', title: 'Notes page', about: 'Key points, notes, summary', build: () => [
    page('Topic', 'Date', [box(0, 100, 960, 500), line(280, 100, 280, 470), line(0, 470, 960, 470), text('Key words and questions', 16, 112, 20, SOFT), text('Notes', 296, 112, 20, SOFT), text('Summary in two sentences', 16, 482, 20, SOFT)]),
  ] },
];
