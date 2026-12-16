import { getRandomValues } from 'expo-crypto';
import { v7 } from 'uuid';

export function newId(): string {
  return v7({ random: getRandomValues(new Uint8Array(16)) });
}
