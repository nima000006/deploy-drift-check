export const draftKey='deploy-drift:v1';
export function recoveryDecision(page, live, enabled, attempted) {
  if (!enabled) return 'disabled';
  if (!live || page===live) return 'not-version-skew';
  if (attempted===live) return 'already-tried';
  return 'reload';
}
export function stash(storage, draft, target) {
  storage.setItem(draftKey, JSON.stringify({draft, attempted: target}));
}
export function restore(storage) {
  try {
    const parsed=JSON.parse(storage.getItem(draftKey) ?? '{}');
    return {draft: typeof parsed.draft==='string'?parsed.draft:'', attempted: typeof parsed.attempted==='string'?parsed.attempted:''};
  } catch { return {draft:'', attempted:''}; }
}
