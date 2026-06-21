import React, { useEffect, useRef, useState } from "react";
import { damageMonster, spawnArcher, tick } from "./game/engine";
import {
  createInitialGameState,
  GameState,
  GROUND_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from "./game/types";

const STYLES = `
.game-root {
	font-family: var(--vscode-font-family, sans-serif);
	color: var(--vscode-foreground, #ccc);
	padding: 8px;
}
.game-hud {
	display: flex;
	flex-direction: column;
	gap: 2px;
	margin-bottom: 8px;
	font-size: 12px;
}
.game-world {
	position: relative;
	width: 100%;
	height: ${WORLD_HEIGHT}px;
	background: #1b1f2a;
	border: 1px solid #444;
	overflow: hidden;
}
.ground-line {
	position: absolute;
	left: 0;
	right: 0;
	top: ${GROUND_Y + 20}px;
	height: 1px;
	background: #3a3f4d;
}
.archer {
	position: absolute;
	width: 18px;
	height: 18px;
	background: #d9a066;
	border: 1px solid #8a5a2b;
}
.monster {
	position: absolute;
	width: 18px;
	height: 18px;
	background: #c0392b;
	border: 1px solid #7b241c;
	cursor: pointer;
}
.monster-hp {
	position: absolute;
	top: -6px;
	left: 0;
	width: 18px;
	height: 3px;
	background: #333;
}
.monster-hp-fill {
	height: 100%;
	background: #2ecc71;
}
.bullet {
	position: absolute;
	width: 5px;
	height: 5px;
	background: #f1c40f;
}
`;

export function App(): React.ReactElement {
  const [state, setState] = useState<GameState>(() => {
    const st = createInitialGameState(() => performance.now());
    return spawnArcher(st);
  });
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let lastFrame = performance.now();
    let rafId: number;

    const loop = (now: number) => {
      const dtMs = now - lastFrame;
      lastFrame = now;
      setState((prev) => tick(prev, dtMs, now));
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleMonsterClick = (monsterId: number) => {
    setState((prev) => damageMonster(prev, monsterId, 1));
  };

  return (
    <div className="game-root">
      <style>{STYLES}</style>
      <div className="game-hud">
        <span>Stage: {state.stage}</span>
        <span>
          Kills: {state.kills} / {state.killsToBoss}
        </span>
      </div>
      <div className="game-world">
        <div className="ground-line" />
        {state.characters.map((character) => {
          return (
            <div
              key={character.id}
              className="archer"
              style={{
                left: `${(character.position.x / WORLD_WIDTH) * 100}%`,
                backgroundColor: character.display.color,
                top: character.position.y,
              }}
              title={`Archer (${character.health.currentHealth}/${character.health.maxHealth} HP)`}
            >
              <div className="monster-hp">
                <div
                  className="monster-hp-fill"
                  style={{
                    width: `${(character.health.currentHealth / character.health.maxHealth) * 100}%`,
                  }}
                />
              </div>
            </div>
          );
        })}
        {state.monsters.map((m) => (
          <div
            key={m.id}
            className="monster"
            style={{
              left: `${(m.position.x / WORLD_WIDTH) * 100}%`,
              top: m.position.y,
            }}
            onClick={() => handleMonsterClick(m.id)}
            title={`Monster (${m.health.currentHealth}/${m.health.maxHealth} HP)`}
          >
            <div className="monster-hp">
              <div
                className="monster-hp-fill"
                style={{
                  width: `${(m.health.currentHealth / m.health.maxHealth) * 100}%`,
                }}
              />
            </div>
          </div>
        ))}
        {state.bullets.map((b) => (
          <div
            key={b.id}
            className="bullet"
            style={{
              left: `${(b.position.x / WORLD_WIDTH) * 100}%`,
              top: b.position.y + 6,
            }}
          />
        ))}
      </div>
    </div>
  );
}
