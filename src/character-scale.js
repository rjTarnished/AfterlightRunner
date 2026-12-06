// Fixed, reviewed sheet-level corrections against the approved run sprite.
// Never normalize a crouch by its bounding-box height or remeasure rotated heads per frame.
const profiles={
 'boost-skate-v1.png':{family:'skate',factor:1},
 'mantle-step-v2.png':{family:'mantle',factor:.925},
 'mantle-step-pixel-v3.png':{family:'mantle',factor:.925},
 'traversal-actions-v1.png':{family:'traversal',factor:.92},
 'landing-glass-actions-v1.png':{family:'landing',factor:.91},
 'shoulder-throw-pair-v2.png':{family:'shoulder',factor:.95},
 'hand-vault-v1.png':{family:'hand-vault',factor:.89},
 'encounter-actions-v3.png':{family:'encounter',factor:.87},
 'encounter-actions-pixel-v4.png':{family:'encounter',factor:.87},
};
export function characterScaleProfile(label=''){
 const file=String(label).split(/[?#]/)[0].replaceAll('\\','/').split('/').pop();
 return profiles[file]||{family:'original',factor:1};
}
