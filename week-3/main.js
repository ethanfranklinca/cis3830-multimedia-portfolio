import { Application, Sprite, loader } from "melonjs";
import { resources } from "./resources.js";

const layout = [
  "###########",
  "#...#.....#",
  "#.#.#.###.#",
  "#.#.......#",
  "#.###.#.#.#",
  "#.....#...#",
  "###########",
];
const tile = 40;
const canvas = document.querySelector("#maze");
const ctx = canvas.getContext("2d");
const mazeStatus = document.querySelector("#maze-status");
const directions = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  ArrowUp: [0, -1], ArrowDown: [0, 1],
};
let grid;
let mazePlayer;
let crystals;

function drawMaze() {
  for (const [row, line] of grid.entries()) {
    for (const [col, cell] of line.entries()) {
      ctx.fillStyle = cell === "#" ? "#334e83" : "#18253e";
      ctx.fillRect(col * tile, row * tile, tile - 1, tile - 1);
      if (cell === ".") {
        ctx.fillStyle = "#5eead4";
        const x = col * tile + 20;
        const y = row * tile + 20;
        ctx.beginPath();
        ctx.moveTo(x, y - 6);
        ctx.lineTo(x + 6, y);
        ctx.lineTo(x, y + 6);
        ctx.lineTo(x - 6, y);
        ctx.fill();
      }
    }
  }
  ctx.fillStyle = "#fdba74";
  ctx.fillRect(mazePlayer.x * tile + 9, mazePlayer.y * tile + 9, 22, 22);
  mazeStatus.textContent = `X: ${mazePlayer.x * tile}  Y: ${mazePlayer.y * tile}  |  ${
    crystals ? `${crystals} crystals left` : "Maze cleared!"
  }`;
}

function resetMaze() {
  grid = layout.map((line) => [...line]);
  mazePlayer = { x: 1, y: 1 };
  grid[1][1] = " ";
  crystals = grid.flat().filter((cell) => cell === ".").length;
  drawMaze();
}

document.querySelector("#reset-maze").addEventListener("click", resetMaze);
resetMaze();

const keys = new Set();
let jumpRequested = false;
window.addEventListener("keydown", (event) => {
  if (Object.hasOwn(directions, event.code)) {
    event.preventDefault();
    const [dx, dy] = directions[event.code];
    const x = mazePlayer.x + dx;
    const y = mazePlayer.y + dy;
    const cell = grid[y]?.[x];
    if (cell && cell !== "#" && crystals > 0) {
      mazePlayer = { x, y };
      if (cell === ".") {
        grid[y][x] = " ";
        crystals -= 1;
      }
      drawMaze();
    }
  }
  if (["KeyA", "KeyD", "Space"].includes(event.code) &&
      !(event.code === "Space" && event.target instanceof HTMLButtonElement)) {
    event.preventDefault();
    keys.add(event.code);
    if (event.code === "Space" && !event.repeat) jumpRequested = true;
  }
});
window.addEventListener("keyup", (event) => keys.delete(event.code));
window.addEventListener("blur", () => {
  keys.clear();
  jumpRequested = false;
});

const status = document.querySelector("#platform-status");
const platforms = [
  { left: 0, right: 440, top: 250 },
  { left: 88, right: 172, top: 201 },
  { left: 201, right: 284, top: 153 },
  { left: 315, right: 403, top: 106 },
];

async function startPlatformer() {
  const app = new Application(440, 280, { parent: "platformer" });
  await app.init();
  await new Promise((resolve, reject) => {
    loader.onerror = reject;
    loader.preload(resources, resolve);
  });

  const background = new Sprite(220, 140, { image: "rooftops" });
  const robot = new Sprite(38, 238, { image: "robot" });
  app.world.addChild(background, 0);
  app.world.addChild(robot, 1);

  let verticalSpeed = 0;
  let grounded = true;
  let reachedRoof = false;
  let previousTime;

  function step(time) {
    const dt = Math.min((time - (previousTime ?? time)) / 1000, 0.032);
    previousTime = time;

    const direction = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
    robot.pos.x = Math.max(12, Math.min(428, robot.pos.x + direction * 205 * dt));
    if (jumpRequested && grounded) verticalSpeed = -405;
    jumpRequested = false;
    verticalSpeed += 920 * dt;

    const oldBottom = robot.pos.y + 12;
    robot.pos.y += verticalSpeed * dt;
    const newBottom = robot.pos.y + 12;
    grounded = false;
    if (verticalSpeed >= 0) {
      const landing = platforms
        .filter(({ left, right, top }) =>
          robot.pos.x + 10 > left && robot.pos.x - 10 < right &&
          oldBottom <= top && newBottom >= top)
        .sort((a, b) => a.top - b.top)[0];
      if (landing) {
        robot.pos.y = landing.top - 12;
        verticalSpeed = 0;
        grounded = true;
        reachedRoof ||= landing.top === 106;
      }
    }
    status.textContent = `X: ${Math.round(robot.pos.x)}  Y: ${Math.round(robot.pos.y)}  |  ${
      reachedRoof ? "Rooftop reached!" : "Reach the highest roof"
    }`;
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

startPlatformer().catch((error) => {
  status.textContent = "Platformer failed to load. Check the browser console.";
  console.error(error);
});