import { PlanePreset } from '../foldTypes';
import { classicDartPreset } from './classicDart';
import { basicGliderPreset } from './basicGlider';
import { nakamuraLockPreset } from './nakamuraLock';
import { suzannePreset } from './suzanne';
import { concordeJetPreset } from './concordeJet';

export const ALL_PRESETS: Record<string, PlanePreset> = {
  classicDart: classicDartPreset,
  basicGlider: basicGliderPreset,
  nakamuraLock: nakamuraLockPreset,
  suzanne: suzannePreset,
  concordeJet: concordeJetPreset,
};

export const DEFAULT_PRESET = classicDartPreset;

export function getPresetById(id: string): PlanePreset {
  return ALL_PRESETS[id] || DEFAULT_PRESET;
}
