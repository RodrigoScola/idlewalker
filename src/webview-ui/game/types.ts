export interface Vec2 {
  x: number;
  y: number;
}

export interface Monster {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  alive: boolean;
}

export interface Bullet {
  id: number;
  x: number;
  y: number;
  targetId: number;
  speed: number;
}

export interface Archer {
  x: number;
  y: number;
  range: number;
  fireIntervalMs: number;
  lastShotTime: number;
  canAttack: (self: Archer, state: GameState) => boolean;
  attack: (self: Archer, state: GameState) => void;
}

export interface GameState {
  stage: number;
  kills: number;
  killsToBoss: number;
  characters: Archer[];
  monsters: Monster[];
  bullets: Bullet[];
  nextMonsterId: number;
  nextBulletId: number;
  lastSpawnTime: number;
  now: () => number;

  config: {
    MONSTER_SPAWN_INTERVAL_MS: number;
    MAX_ALIVE_MONSTERS: number;
    MONSTER_BASE_HP: number;
    MONSTER_SPEED: number; // px/sec
    MONSTER_STOP_X: number; // monsters stop before reaching the archer
    BULLET_SPEED: number; // px/sec
    BULLET_HIT_RADIUS: number;
  };
}

export const WORLD_WIDTH = 320;
export const WORLD_HEIGHT = 160;
export const GROUND_Y = 120;

export function createInitialGameState(now: () => number): GameState {
  return {
    stage: 1,
    kills: 0,
    killsToBoss: 10,
    characters: [],
    monsters: [],
    bullets: [],
    nextMonsterId: 1,
    nextBulletId: 1,
    now: now,
    lastSpawnTime: now(),
    config: {
      MONSTER_SPAWN_INTERVAL_MS: 1800,
      MAX_ALIVE_MONSTERS: 4,
      MONSTER_BASE_HP: 3,
      MONSTER_SPEED: 14,
      MONSTER_STOP_X: 70,
      BULLET_SPEED: 220,
      BULLET_HIT_RADIUS: 10,
    },
  };
}
