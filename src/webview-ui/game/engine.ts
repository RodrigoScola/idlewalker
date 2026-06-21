import { Archer, GameState, GROUND_Y, Monster, WORLD_WIDTH } from "./types";

function findNearestTarget(state: GameState): Monster | undefined {
  const alive = state.monsters.filter((m) => m.alive);
  if (alive.length === 0) {
    return undefined;
  }
  return alive.reduce((closest, m) => (m.x < closest.x ? m : closest));
}

function createMonster(state: GameState): Monster {
  return {
    id: state.nextMonsterId,
    x: WORLD_WIDTH - 20,
    y: GROUND_Y,
    hp: state.config.MONSTER_BASE_HP + Math.floor(state.stage / 2),
    maxHp: state.config.MONSTER_BASE_HP + Math.floor(state.stage / 2),
    speed: state.config.MONSTER_SPEED,
    alive: true,
  };
}

function createArcher(): Archer {
  return {
    x: 30,
    y: GROUND_Y,
    range: 280,
    fireIntervalMs: 700,
    canAttack: function (self, state): boolean {
      return state.now() - self.lastShotTime >= self.fireIntervalMs;
    },
    lastShotTime: 0,
    attack: function (self: Archer, state: GameState): void {
      const target = findNearestTarget(state);
      if (target && target.x - self.x <= self.range) {
        self.lastShotTime = state.now();
        state = {
          ...state,
          bullets: [
            ...state.bullets,
            {
              id: state.nextBulletId,
              x: self.x,
              y: self.y,
              targetId: target.id,
              speed: state.config.BULLET_SPEED,
            },
          ],
          nextBulletId: state.nextBulletId + 1,
        };
      }
    },
  };
}

export function spawnArcher(state: GameState): GameState {
  const archer = createArcher();

  state.characters.push(archer);

  return state;
}

function spawnMonster(state: GameState): GameState {
  const aliveCount = state.monsters.filter((m) => m.alive).length;
  if (aliveCount >= state.config.MAX_ALIVE_MONSTERS) {
    return state;
  }
  const monster: Monster = createMonster(state);

  return {
    ...state,
    monsters: [...state.monsters, monster],
    nextMonsterId: state.nextMonsterId + 1,
  };
}

export function damageMonster(
  state: GameState,
  monsterId: number,
  amount: number,
): GameState {
  let killed = false;
  const monsters = state.monsters.map((m) => {
    if (m.id !== monsterId || !m.alive) {
      return m;
    }
    const hp = m.hp - amount;
    if (hp <= 0) {
      killed = true;
      return { ...m, hp: 0, alive: false };
    }
    return { ...m, hp };
  });
  return {
    ...state,
    monsters,
    kills: killed ? state.kills + 1 : state.kills,
  };
}

export function tick(state: GameState, dtMs: number, now: number): GameState {
  let next = state;

  if (now - next.lastSpawnTime >= state.config.MONSTER_SPAWN_INTERVAL_MS) {
    next = spawnMonster(next);
    next = { ...next, lastSpawnTime: now };
  }

  const dtSec = dtMs / 1000;
  next = {
    ...next,
    monsters: next.monsters.map((m) => {
      if (!m.alive || m.x <= state.config.MONSTER_STOP_X) {
        return m;
      }
      return { ...m, x: m.x - m.speed * dtSec };
    }),
  };

  state.characters.forEach((element) => {
    if (element.canAttack(element, next)) {
      element.attack(element, next);
    }
  });

  const remainingBullets: typeof next.bullets = [];
  for (const bullet of next.bullets) {
    const target = next.monsters.find(
      (m) => m.id === bullet.targetId && m.alive,
    );
    if (!target) {
      continue;
    }
    const newX = bullet.x + bullet.speed * dtSec;
    if (Math.abs(target.x - newX) <= state.config.BULLET_HIT_RADIUS) {
      next = damageMonster(next, target.id, 1);
      continue;
    }
    remainingBullets.push({ ...bullet, x: newX });
  }
  next = { ...next, bullets: remainingBullets };

  next = { ...next, monsters: next.monsters.filter((m) => m.alive) };

  return next;
}
