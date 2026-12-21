// Which ChalkLab this is. `version` is set by hand when a release is made (see CHANGELOG);
// the deploy job fills in the build number, commit and time. In a local copy they stay empty.
export const BUILD = { version: '0.9.0', number: '', commit: 'dev', built: '' };

export function buildText(b = BUILD) {
  if (b.commit === 'dev') return `ChalkLab ${b.version} · development copy`;
  const when = b.built ? new Date(b.built).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  return `ChalkLab ${b.version} · build ${b.number || '?'} (${b.commit})${when ? ' · built ' + when : ''}`;
}
