import {Container, Graphics, Sprite} from 'pixi.js';
import {DRONE_HEIGHT, droneTop, grenadePosition} from './air-threats.js';

import {drawPixelExplosion} from './pixel-explosion.js';

export function createAirThreatScene(droneTexture, guardAtlas, secondary=false) {
  const layer = new Container();
  const backdrop = new Graphics();
  const effects = new Graphics();
  const drone = new Sprite(droneTexture);
  const guard = new Sprite(guardAtlas.ready.frames[0]);
  drone.anchor.set(0.5);
  drone.scale.set(-DRONE_HEIGHT / droneTexture.height, DRONE_HEIGHT / droneTexture.height);
  guard.anchor.set(0.5, 1);
  guard.scale.set(94 / guardAtlas.referenceHeight);
  layer.addChild(backdrop, drone, guard, effects);

  const followup=secondary?null:createAirThreatScene(droneTexture,guardAtlas,true);
  if(followup)layer.addChild(followup.layer);
  return {
    layer,
    update(threat, {px, scroll, ground, clock}) {
      followup?.update(threat?.followup,{px,scroll,ground,clock});
      backdrop.clear();
      effects.clear();
      drone.visible = guard.visible = false;
      if (!threat) return;
      const x = px + threat.x - scroll;
      const sourceX = px + threat.sourceX - scroll;
      const floor = ground - threat.base;
      const pulse = (1 + Math.sin(clock * 15)) / 2;

      if (threat.kind === 'drone') {
        const droneY = ground - droneTop(threat) + DRONE_HEIGHT / 2;
        if (threat.phase === 'destroyed') {
          drawPixelExplosion(effects,sourceX,droneY,threat.elapsed,true);
          return;
        }
        drone.visible = true;
        drone.position.set(sourceX, droneY);
        if (threat.shot) {
          const shotX = px + threat.shot.x - scroll;
          const y = ground - threat.shot.y;
          effects.rect(shotX - 4, y - 3, 29, 6).fill({color: 0xff724a, alpha: 0.45});
          effects.poly([shotX - 13,y,shotX - 6,y - 7,shotX + 12,y - 5,shotX + 12,y + 5,shotX - 6,y + 7]).fill(0xffac63);
          effects.rect(shotX - 8,y - 3,15,6).fill(0xfff0bd);
        }
        return;
      }

      const deckY = floor - 199;
      backdrop.rect(sourceX - 71,deckY,142,13).fill(0x182a3c);
      backdrop.rect(sourceX - 71,deckY,142,3).fill(0x7cb7b4);
      backdrop.poly([sourceX-60,deckY+13,sourceX+60,deckY+13,sourceX+42,deckY+26,sourceX-42,deckY+26]).fill(0x263b50);
      for (const offset of [-45,45]) {
        backdrop.rect(sourceX + offset - 10,deckY + 21,20,5).fill(0x9de8d5);
        backdrop.rect(sourceX + offset - 4,deckY + 27,8,6 + pulse * 5).fill({color:0x6bdbc9,alpha:0.38});
      }
      guard.visible = true;
      const throwing = threat.phase === 'thrown';
      const clip = throwing ? guardAtlas.attack : guardAtlas.ready;
      const frame = throwing ? Math.min(5, 2 + Math.floor(threat.elapsed * 10)) : 0;
      guard.texture = clip.frames[frame];
      guard.anchor.set(clip.anchors[frame].x, 1);
      guard.position.set(sourceX,deckY);
      if (threat.phase === 'thrown' || threat.phase === 'fuse') {
        const position = grenadePosition(threat);
        const gx = px + position.x - scroll;
        const gy = ground - position.y - 7;
        effects.rect(x-34,floor-5,68,5).fill({color:0xff9959,alpha:0.65+pulse*0.35});
        if (threat.phase === 'fuse') {
          for (const edge of [-32,32]) {
            effects.rect(x+edge-2,floor-13,4,8).fill({color:0xffc081,alpha:0.60+pulse*0.4});
          }
        }
        effects.rect(gx-7,gy-7,14,14).fill(0x35233a);
        effects.rect(gx-4,gy-4,8,8).fill(pulse > 0.5 ? 0xffe0a4 : 0xd56d47);
      } else if (threat.phase === 'blast') {
        drawPixelExplosion(effects,x,floor,threat.elapsed,false);
      }
    },
  };
}
