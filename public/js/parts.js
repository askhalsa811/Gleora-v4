// Parts library management

export const partsManifest = {
  weapons: [
    { id: 'longsword', name: 'Longsword', icon: '🗡️', boneTarget: 'mixamorigRightHand', color: '#8ca3b8' },
    { id: 'battleaxe', name: 'Battle Axe', icon: '🪓', boneTarget: 'mixamorigRightHand', color: '#8ca3b8' },
    { id: 'staff', name: 'Wizard Staff', icon: '🪄', boneTarget: 'mixamorigRightHand', color: '#9b5de5' },
    { id: 'dagger', name: 'Dagger', icon: '🗡️', boneTarget: 'mixamorigRightHand', color: '#c0c0c0' },
    { id: 'hammer', name: 'War Hammer', icon: '🔨', boneTarget: 'mixamorigRightHand', color: '#8ca3b8' }
  ],
  helmets: [
    { id: 'knight_helm', name: 'Knight Helm', icon: '⛑️', boneTarget: 'mixamorigHead', color: '#8ca3b8' },
    { id: 'wizard_hat', name: 'Wizard Hat', icon: '🎩', boneTarget: 'mixamorigHead', color: '#9b5de5' },
    { id: 'viking_helm', name: 'Viking Helm', icon: '🪖', boneTarget: 'mixamorigHead', color: '#8ca3b8' },
    { id: 'elven_crown', name: 'Elven Crown', icon: '👑', boneTarget: 'mixamorigHead', color: '#d4a843' }
  ],
  shields: [
    { id: 'round_shield', name: 'Round Shield', icon: '🛡️', boneTarget: 'mixamorigLeftHand', color: '#8ca3b8' },
    { id: 'tower_shield', name: 'Tower Shield', icon: '🛡️', boneTarget: 'mixamorigLeftHand', color: '#5a5a5a' }
  ]
};

export function getPartById(id) {
  for (const category of Object.values(partsManifest)) {
    const part = category.find(p => p.id === id);
    if (part) return part;
  }
  return null;
}
