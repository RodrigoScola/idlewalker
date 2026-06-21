import {
  Archer,
  Bullet,
  createInitialGameState,
  GameState,
  GROUND_Y,
  Monster,
  WORLD_WIDTH,
} from "./types";

function findNearestTarget(state: GameState): Monster | undefined {
  const alive = state.monsters.filter((m) => m.health.alive(m.health));
  if (alive.length === 0) {
    return undefined;
  }
  return alive.reduce((closest, m) =>
    m.position.x < closest.position.x ? m : closest,
  );
}

function createMonster(state: GameState): Monster {
  return {
    id: state.nextMonsterId,
    position: {
      x: WORLD_WIDTH - 20,
      y: GROUND_Y,
    },
    health: {
      currentHealth:
        state.config.MONSTER_BASE_HP(state) + Math.floor(state.stage / 2),
      maxHealth:
        state.config.MONSTER_BASE_HP(state) + Math.floor(state.stage / 2),
      alive: () => true,
    },
    speed: state.config.MONSTER_SPEED(state),
    attackDamage: state.config.MONSTER_DAMAGE(state),
    attackIntervalMs: state.config.MONSTER_ATTACK_INTERVAL_MS(state),
    lastAttackTime: 0,
  };
}

function createBullet(state: GameState): Bullet {
  return {
    id: state.nextBulletId,
    health: {
      currentHealth: 1,
      maxHealth: 1,
      alive: () => true,
    },
    position: {
      x: 0,
      y: 0,
    },
    targetId: 0,
    speed: state.config.BULLET_SPEED(state),
  };
}

function createArcher(): Archer {
  return {
    position: {
      x: 30,
      y: GROUND_Y,
    },
    id: 0,
    health: {
      currentHealth: 10,
      maxHealth: 10,
      alive: (self) => self.currentHealth > (self.minHealth || 0),
    },
    range: 280,
    fireIntervalMs: 700,
    canAttack: function (self, state): boolean {
      return (
        self.health.alive(self.health) &&
        state.now() - self.lastShotTime >= self.fireIntervalMs &&
        state.monsters.length > 0
      );
    },
    lastShotTime: 0,
    display: {
      color: "yellow",
    },
    attack: function (self: Archer, state: GameState): GameState {
      const target = findNearestTarget(state);
      if (target && target.position.x - self.position.x <= self.range) {
        self.lastShotTime = state.now();

        const bullet = createBullet(state);

        bullet.position.x = self.position.x;
        bullet.position.y = self.position.y;
        bullet.targetId = target.id;

        return {
          ...state,
          bullets: [...state.bullets, bullet],
          nextBulletId: state.nextBulletId + 1,
        };
      }
      return state;
    },
  };
}

export function spawnArcher(state: GameState): GameState {
  const archer = createArcher();

  state.characters.push(archer);

  return state;
}

function spawnMonster(state: GameState): GameState {
  const aliveCount = state.monsters.filter((m) =>
    m.health.alive(m.health),
  ).length;
  if (aliveCount >= state.config.MAX_ALIVE_MONSTERS(state)) {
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
    if (m.id !== monsterId || !m.health.alive) {
      return m;
    }
    const currentHealth = m.health.currentHealth - amount;
    if (currentHealth <= 0) {
      killed = true;
      return {
        ...m,
        health: { ...m.health, currentHealth: 0, alive: () => false },
      };
    }
    return { ...m, health: { ...m.health, currentHealth } };
  });
  return {
    ...state,
    monsters,
    kills: killed ? state.kills + 1 : state.kills,
  };
}

export function damageCharacter(
  state: GameState,
  characterId: number,
  amount: number,
): GameState {
  const characters = state.characters.map((c) => {
    if (c.id !== characterId) {
      return c;
    }

    if (!c.health.alive(c.health)) {
      state = createInitialGameState(state.now);
    }
    return {
      ...c,
      health: { ...c.health, currentHealth: c.health.currentHealth - amount },
    };
  });
  return { ...state, characters };
}

function monsterAttacks(state: GameState, now: number): GameState {
  const stopX = state.config.MONSTER_STOP_X(state);
  let next = state;
  const monsters = next.monsters.map((m) => {
    if (!m.health.alive(m.health) || m.position.x > stopX) {
      return m;
    }
    if (now - m.lastAttackTime < m.attackIntervalMs) {
      return m;
    }
    const target = next.characters.find((c) => c.health.alive(c.health));
    if (!target) {
      return m;
    }
    next = damageCharacter(next, target.id, m.attackDamage);
    return { ...m, lastAttackTime: now };
  });
  return { ...next, monsters };
}

export function tick(state: GameState, dtMs: number, now: number): GameState {
  let next = state;

  if (
    now - next.lastSpawnTime >=
    state.config.MONSTER_SPAWN_INTERVAL_MS(state)
  ) {
    next = spawnMonster(next);
    next = { ...next, lastSpawnTime: now };
  }

  if (state.kills >= state.killsToBoss) {
    nextStage(next);
  }

  const dtSec = dtMs / 1000;
  next = {
    ...next,
    monsters: next.monsters.map((m) => {
      if (
        !m.health.alive ||
        m.position.x <= state.config.MONSTER_STOP_X(state)
      ) {
        return m;
      }
      return {
        ...m,
        position: { ...m.position, x: m.position.x - m.speed * dtSec },
      };
    }),
  };

  next = monsterAttacks(next, now);

  state.characters.forEach((element) => {
    if (element.canAttack(element, next)) {
      element.display.color = "red";
      next = element.attack(element, next);
    }
  });

  const remainingBullets: typeof next.bullets = [];
  for (const bullet of next.bullets) {
    const target = next.monsters.find(
      (m) => m.id === bullet.targetId && m.health.alive,
    );
    if (!target) {
      continue;
    }
    const newX = bullet.position.x + bullet.speed * dtSec;
    if (
      Math.abs(target.position.x - newX) <=
      state.config.BULLET_HIT_RADIUS(state)
    ) {
      next = damageMonster(next, target.id, 1);
      continue;
    }
    remainingBullets.push({
      ...bullet,
      position: { x: newX, y: bullet.position.y },
    });
  }
  next = { ...next, bullets: remainingBullets };

  next = {
    ...next,
    monsters: next.monsters.filter((m) => m.health.alive(m.health)),
    characters: next.characters.filter((c) => c.health.alive(c.health)),
  };

  return next;
}

function nextStage(state: GameState) {
  state.stage += 1;

  state.killsToBoss = state.killsToBoss + 5;

  state.kills = 0;
}
