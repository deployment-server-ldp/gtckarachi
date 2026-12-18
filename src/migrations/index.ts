import * as migration_20261218_113107_initial from './20261218_113107_initial';

export const migrations = [
  {
    up: migration_20261218_113107_initial.up,
    down: migration_20261218_113107_initial.down,
    name: '20261218_113107_initial'
  },
];
