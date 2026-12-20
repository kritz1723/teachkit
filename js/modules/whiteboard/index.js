// Whiteboard module: stroke type + pen, highlighter, eraser tools.
import { icons } from '../../core/icons.js';
import { strokeType } from './stroke.js';
import { StrokeTool, EraserTool } from './tools.js';

const PEN_COLORS = ['#1d1d1f', '#1f5bd8', '#d62828', '#2a9d3a', '#f08c00', '#7b3fe4'];
const HL_COLORS = ['#ffd60a', '#7ee15a', '#ff7eb6', '#5ac8fa'];

export default {
  id: 'whiteboard',
  install(app) {
    app.registerType('stroke', strokeType);
    app.style.pen = { color: PEN_COLORS[0], w: 3 };
    app.style.highlighter = { color: HL_COLORS[0], w: 22 };
    app.style.eraser = { w: 24 };
    app.registerTool(new StrokeTool(app, { id: 'pen', kind: 'pen', label: 'Pen', key: 'p', icon: icons.pen, colors: PEN_COLORS, widths: [1.5, 3, 6] }));
    app.registerTool(new StrokeTool(app, { id: 'highlighter', kind: 'hl', label: 'Highlighter', key: 'l', icon: icons.highlighter, colors: HL_COLORS, widths: [12, 22, 36] }));
    app.registerTool(new EraserTool(app, { id: 'eraser', label: 'Eraser', key: 'e', icon: icons.eraser, widths: [12, 24, 48] }));
    app.setTool('pen');
  },
};
