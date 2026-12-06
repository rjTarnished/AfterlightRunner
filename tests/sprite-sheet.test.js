import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('animation frame grid matches the supplied PNG dimensions', () => {
  const folder = new URL('../Assets/Sprites/', import.meta.url);
  const config = JSON.parse(readFileSync(new URL('runner-animation.json', folder), 'utf8'));
  const png = readFileSync(new URL(config.image, folder));
  assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), config.columns * config.frameWidth, 'Update frame width when replacing the sheet');
  assert.equal(png.readUInt32BE(20), config.rows * config.frameHeight, 'Update frame height when replacing the sheet');
  assert.equal(config.frameCount, config.columns * config.rows);
  assert.equal(config.animations.run.from, 0);
  assert.equal(config.animations.run.to, config.frameCount - 1);
});
