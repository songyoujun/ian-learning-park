import { bindProfile, record } from '../public/world/progress.js';

export function connectSkills(profileId: string) {
  bindProfile(profileId);
}
export function finishSkill(node: string, item: string) {
  record('alphabet.' + node, item, 'solve');
}
