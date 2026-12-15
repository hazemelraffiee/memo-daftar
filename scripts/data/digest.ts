import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import frozen from './synthetic.json';

export function verifyDigest(bytes: Uint8Array) {
  const actual = createHash('sha256').update(bytes).digest('hex');
  assert.equal(actual, frozen.sha256, 'Synthetic database SHA-256 mismatch');
  return actual;
}
