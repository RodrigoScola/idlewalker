export interface Vec2 {
  x: number;
  y: number;
}

export interface Monster extends Component {
  speed: number;
  attackDamage: number;
  attackIntervalMs: number;
  lastAttackTime: number;
}

export interface Bullet extends Component {
  targetId: number;
  speed: number;
}

export type Position = Vec2;

export type Health = {
  currentHealth: number;
  maxHealth: number;
  minHealth?: number;
  alive: (self: Health) => boolean;
};

export interface Component {
  position: Position;
  id: number;
  health: Health;
}

export interface Archer extends Component {
  range: number;
  fireIntervalMs: number;
  lastShotTime: number;
  display: {
    color: string;
  };
  canAttack: (self: Archer, state: GameState) => boolean;
  attack: (self: Archer, state: GameState) => GameState;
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
    MONSTER_SPAWN_INTERVAL_MS: (state: GameState) => number;
    MAX_ALIVE_MONSTERS: (state: GameState) => number;
    MONSTER_BASE_HP: (state: GameState) => number;
    MONSTER_SPEED: (state: GameState) => number; // px/sec
    MONSTER_STOP_X: (state: GameState) => number; // monsters stop before reaching the archer
    MONSTER_DAMAGE: (state: GameState) => number;
    MONSTER_ATTACK_INTERVAL_MS: (state: GameState) => number;
    BULLET_SPEED: (state: GameState) => number; // px/sec
    BULLET_HIT_RADIUS: (state: GameState) => number;
  };
}

export const WORLD_WIDTH = 320;
export const WORLD_HEIGHT = 160;
export const GROUND_Y = 120;

const monsterSpanMs = (state: GameState) => state.stage * 120 + 1800;

const MELEE_DISTANCE = 16;

const monsterStopX = (state: GameState) => {
  const archer = state.characters[0];
  return (archer ? archer.position.x : 30) + MELEE_DISTANCE;
};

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
      MONSTER_SPAWN_INTERVAL_MS: monsterSpanMs,
      MAX_ALIVE_MONSTERS: () => 4,
      MONSTER_BASE_HP: () => 12,
      MONSTER_SPEED: () => 14,
      MONSTER_STOP_X: monsterStopX,
      MONSTER_DAMAGE: () => 1,
      MONSTER_ATTACK_INTERVAL_MS: () => 1000,
      BULLET_SPEED: () => 220,
      BULLET_HIT_RADIUS: () => 10,
    },
  };
}
