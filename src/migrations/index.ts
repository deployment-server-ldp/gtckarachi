import * as migration_20261218_113107_initial from './20261218_113107_initial';
import * as migration_20261221_160139_experience_layer from './20261221_160139_experience_layer';

export const migrations = [
  {
    up: migration_20261218_113107_initial.up,
    down: migration_20261218_113107_initial.down,
    name: '20261218_113107_initial',
  },
  {
    up: migration_20261221_160139_experience_layer.up,
    down: migration_20261221_160139_experience_layer.down,
    name: '20261221_160139_experience_layer'
  },
];
