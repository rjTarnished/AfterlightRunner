const lessons = {
  katana: {title: 'Katana charge earned', body: 'You reached 2 km and earned a katana charge. Wait for the katana icon to light up near an officer. A successful strike restores one missing heart.', controls: 'Tap the katana icon or press K'},
  officer: {title: 'Parry the officer', body: 'Wait for Throw Now, then counter the baton strike. You can also slide past the attack.', controls: 'Swipe right or press Right / V'},
  sniper: {title: 'Dodge the shot', body: 'Wait for the dodge prompt, then slide to roll out of the shot.', controls: 'Swipe down or press Down'},
  'drone-shot': {title: 'Dodge drone fire', body: 'Jump over low shots. Slide under higher shots or jump over them. Land on the drone to destroy it.', controls: 'Jump / swipe up or Slide / swipe down'},
};

const cues = {
  'cue-vault': {label: 'Vault', arrow: '\u2192', action: 'vault'},
  'cue-slide': {label: 'Slide', arrow: '\u2193', action: 'slide'},
  'cue-climb': {label: 'Jump to climb', arrow: '\u2191', action: 'jump'},
  'cue-kick': {label: 'Kick off the wall', arrow: '\u2191', action: 'jump'},
  'cue-shaft-cross': {label: 'Jump to the opposite wall', arrow: '\u2191', action: 'jump'},
  'cue-shaft-exit': {label: 'Kick back to the ledge', arrow: '\u2191', action: 'jump'},
};

export const CUE_SECONDS = 1.25;
export const CUE_TIME_SCALE = 0.2;

export function nextTutorial(run, seen, {next, face, counter, grounded}) {
  if (run.katanaMilestoneGranted&&(!run.districtTransition||run.districtTransition.landed)&&!run.katana&&!seen.has('katana')) return {key:'katana',...lessons.katana};
  const air = run.airThreats?.active;
  const droneShot = air?.kind === 'drone' && air.phase === 'shot' && air.shot && air.shot.x - run.x <= 450 && air.shot.x > run.x;
  const popup = run.sniper?.phase === 'aim' && !seen.has('sniper') ? 'sniper'
    : counter && !seen.has('officer') ? 'officer'
    : droneShot && !seen.has('drone-shot') ? 'drone-shot' : null;
  if (popup) return {key: popup, ...lessons[popup]};
  if (counter || ['aim', 'window'].includes(run.sniper?.phase) || run.districtTransition ||
      run.takedown || run.roll || run.flowRoll || run.roughLanding || run.vault || run.dodgeRoll) return null;

  const near = (x, seconds) => x > run.x && x - run.x <= run.speed * seconds;
  const key = [
    run.traversal?.kind === 'wall' && (run.traversal.shaftSide === 'entry' ? 'cue-shaft-cross'
      : run.traversal.shaftSide === 'opposite' ? 'cue-shaft-exit' : 'cue-kick'),
    grounded && !run.traversal && !run.slide && (
      next?.type === 'vault' && near(next.x, 0.33) && 'cue-vault' ||
      next?.type === 'slide' && near(next.x, 0.29) && run.time >= run.slideReadyAt && 'cue-slide' ||
      face && near(face.x, 0.31) && 'cue-climb'
    ),
  ].find(candidate => candidate && !seen.has(candidate));
  return key ? {key, ...cues[key]} : null;
}
