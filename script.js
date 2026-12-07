(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("game-overlay");
  const startButton = document.getElementById("start-button");
  const timerDisplay = document.getElementById("timer");
  const distanceDisplay = document.getElementById("distance");
  const progressBar = document.getElementById("progress-bar");
  const progressValue = document.getElementById("progress-value");
  const toast = document.getElementById("toast");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayEyebrow = document.getElementById("overlay-eyebrow");
  const overlayDescription = document.getElementById("overlay-description");

  const WIDTH = 1200;
  const HEIGHT = 700;
  const roadXs = [110, 360, 610, 860, 1110];
  const roadYs = [110, 350, 590];
  const start = { x: 110, y: 590 };
  const destination = { x: 1110, y: 110 };
  const initialDistance = Math.abs(destination.x - start.x) + Math.abs(destination.y - start.y);
  const traffic = [];
  const buildings = [];
  const player = { x: start.x, y: start.y, axis: "horizontal", direction: "right", requested: "right", distance: 0 };
  const directions = {
    up: { x: 0, y: -1, axis: "vertical" },
    down: { x: 0, y: 1, axis: "vertical" },
    left: { x: -1, y: 0, axis: "horizontal" },
    right: { x: 1, y: 0, axis: "horizontal" }
  };
  const trafficColors = ["#e9b46b", "#7098ad", "#a9b5b1", "#d78068", "#697b84"];

  let running = false;
  let remaining = 75;
  let lastFrame = 0;
  let hitCooldown = 0;
  let toastTimer = 0;
  let frameHandle = 0;

  function resizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WIDTH * ratio;
    canvas.height = HEIGHT * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }

  function roundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
  }

  function createCity() {
    for (let row = 0; row < roadYs.length - 1; row += 1) {
      for (let col = 0; col < roadXs.length - 1; col += 1) {
        const left = roadXs[col] + 45;
        const right = roadXs[col + 1] - 45;
        const top = roadYs[row] + 45;
        const bottom = roadYs[row + 1] - 45;
        const width = (right - left - 22) / 2;
        const height = (bottom - top - 18) / 2;
        for (let r = 0; r < 2; r += 1) {
          for (let c = 0; c < 2; c += 1) {
            const x = left + 10 + c * (width + 2);
            const y = top + 8 + r * (height + 2);
            const park = (row * 3 + col * 2 + r + c) % 7 === 0;
            buildings.push({ x, y, width, height, park, tone: (row * 4 + col * 3 + r + c) % 4 });
          }
        }
      }
    }

    roadYs.forEach((roadY, row) => {
      for (let lane = 0; lane < 2; lane += 1) {
        const direction = lane === 0 ? 1 : -1;
        for (let i = 0; i < 3; i += 1) {
          traffic.push({
            x: (i * 371 + row * 173 + lane * 205) % WIDTH,
            y: roadY + (lane === 0 ? -19 : 19),
            direction,
            speed: 58 + ((row * 19 + i * 13 + lane * 11) % 32),
            color: trafficColors[(row * 2 + i + lane) % trafficColors.length],
            width: 37,
            height: 19,
            phase: (row + i) % 3
          });
        }
      }
    });
  }

  function drawGround() {
    ctx.fillStyle = "#b6c4a4";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "rgba(255,255,255,.09)";
    for (let x = 14; x < WIDTH; x += 38) {
      for (let y = 16 + (x % 3) * 7; y < HEIGHT; y += 42) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    buildings.forEach((block) => {
      if (block.park) {
        roundedRect(block.x, block.y, block.width, block.height, 7);
        ctx.fillStyle = "#9bb18d";
        ctx.fill();
        ctx.fillStyle = "rgba(231,239,210,.48)";
        ctx.fillRect(block.x + 12, block.y + block.height / 2, block.width - 24, 2);
        ctx.fillRect(block.x + block.width / 2, block.y + 12, 2, block.height - 24);
        for (let t = 0; t < 5; t += 1) {
          const tx = block.x + 15 + ((t * 37 + block.y) % Math.max(20, block.width - 30));
          const ty = block.y + 15 + ((t * 23 + block.x) % Math.max(20, block.height - 30));
          ctx.beginPath();
          ctx.arc(tx, ty, 5 + (t % 2), 0, Math.PI * 2);
          ctx.fillStyle = t % 2 ? "#688968" : "#7e9d72";
          ctx.fill();
        }
        return;
      }
      const shades = ["#d0c8b3", "#c5c6b3", "#d8cbb2", "#bec8b5"];
      ctx.fillStyle = "rgba(57,71,58,.17)";
      roundedRect(block.x + 3, block.y + 4, block.width, block.height, 5);
      ctx.fill();
      roundedRect(block.x, block.y, block.width, block.height, 5);
      ctx.fillStyle = shades[block.tone];
      ctx.fill();
      ctx.fillStyle = "rgba(83,101,82,.35)";
      ctx.fillRect(block.x + 10, block.y + 10, block.width - 20, 4);
      ctx.fillStyle = "rgba(112,126,104,.45)";
      for (let wx = block.x + 13; wx < block.x + block.width - 8; wx += 17) {
        for (let wy = block.y + 22; wy < block.y + block.height - 8; wy += 16) {
          ctx.fillRect(wx, wy, 6, 5);
        }
      }
      if (block.tone === 2) {
        ctx.fillStyle = "rgba(81,112,96,.7)";
        ctx.fillRect(block.x + block.width * .42, block.y + 14, 15, block.height - 28);
      }
    });
  }

  function drawRoads() {
    ctx.fillStyle = "#d0d0bd";
    roadXs.forEach((x) => ctx.fillRect(x - 45, 0, 90, HEIGHT));
    roadYs.forEach((y) => ctx.fillRect(0, y - 45, WIDTH, 90));

    ctx.fillStyle = "#69757a";
    roadXs.forEach((x) => ctx.fillRect(x - 37, 0, 74, HEIGHT));
    roadYs.forEach((y) => ctx.fillRect(0, y - 37, WIDTH, 74));

    ctx.save();
    ctx.setLineDash([16, 15]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(233,231,203,.58)";
    roadXs.forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
      ctx.stroke();
    });
    roadYs.forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
      ctx.stroke();
    });
    ctx.restore();

    roadXs.forEach((x) => {
      roadYs.forEach((y) => {
        ctx.fillStyle = "rgba(223,225,199,.58)";
        for (let stripe = -2; stripe <= 2; stripe += 1) {
          ctx.fillRect(x - 52 + stripe * 7, y - 48, 4, 13);
          ctx.fillRect(x - 52 + stripe * 7, y + 35, 4, 13);
          ctx.fillRect(x - 48, y - 52 + stripe * 7, 13, 4);
          ctx.fillRect(x + 35, y - 52 + stripe * 7, 13, 4);
        }
      });
    });
  }

  function drawDestination(time) {
    const pulse = 1 + Math.sin(time / 300) * .1;
    ctx.save();
    ctx.translate(destination.x, destination.y);
    ctx.fillStyle = "rgba(236,111,91,.16)";
    ctx.beginPath();
    ctx.arc(0, 0, 30 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4ede0";
    roundedRect(-21, -22, 42, 44, 8);
    ctx.fill();
    ctx.fillStyle = "#df6f60";
    roundedRect(-15, -16, 30, 32, 5);
    ctx.fill();
    ctx.fillStyle = "#fff8ec";
    ctx.fillRect(-3, -11, 6, 22);
    ctx.fillRect(-11, -3, 22, 6);
    ctx.fillStyle = "#f4ede0";
    ctx.fillRect(-17, 25, 34, 3);
    ctx.restore();
  }

  function drawCar(car, isAmbulance, rotation = 0) {
    ctx.save();
    ctx.translate(car.x, car.y);
    if (rotation) ctx.rotate(rotation);
    else if (car.direction < 0) ctx.scale(-1, 1);
    const width = car.width;
    const height = car.height;
    ctx.fillStyle = "rgba(24,33,36,.28)";
    roundedRect(-width / 2 + 2, -height / 2 + 3, width, height, 5);
    ctx.fill();
    ctx.fillStyle = isAmbulance ? "#f5f5e9" : car.color;
    roundedRect(-width / 2, -height / 2, width, height, 5);
    ctx.fill();
    ctx.fillStyle = isAmbulance ? "#cbd8d1" : "rgba(226,234,225,.72)";
    roundedRect(-width / 2 + 8, -height / 2 + 3, width * .42, height - 6, 3);
    ctx.fill();
    ctx.fillStyle = "rgba(34,53,61,.64)";
    ctx.fillRect(-width / 2 + 10, -height / 2 + 4, 7, height - 8);
    if (isAmbulance) {
      ctx.fillStyle = "#e66f62";
      ctx.fillRect(-3, -height / 2, 4, height);
      ctx.fillRect(-8, -2, 14, 4);
      ctx.fillStyle = "#e1ecce";
      ctx.fillRect(7, -height / 2 - 2, 8, 3);
    }
    ctx.fillStyle = "#fff3c9";
    ctx.fillRect(width / 2 - 2, -height / 2 + 3, 2, 4);
    ctx.fillRect(width / 2 - 2, height / 2 - 7, 2, 4);
    ctx.fillStyle = "#29363a";
    ctx.fillRect(-width / 2 + 7, -height / 2 - 1, 8, 3);
    ctx.fillRect(-width / 2 + 7, height / 2 - 2, 8, 3);
    ctx.restore();
  }

  function draw(time = 0) {
    if (!ctx) return;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawGround();
    drawRoads();
    drawDestination(time);
    traffic.forEach((car) => drawCar(car, false));
    const verticalRotation = player.direction === "up" ? -Math.PI / 2 : player.direction === "down" ? Math.PI / 2 : 0;
    drawCar({ x: player.x, y: player.y, direction: directions[player.direction].x || 1, width: 43, height: 22 }, true, verticalRotation);
  }

  function nearest(values, value) {
    let result = values[0];
    values.forEach((candidate) => {
      if (Math.abs(candidate - value) < Math.abs(result - value)) result = candidate;
    });
    return result;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    toastTimer = 1.7;
  }

  function updateHud() {
    const distance = Math.abs(destination.x - player.x) + Math.abs(destination.y - player.y);
    const progress = Math.max(0, Math.min(100, Math.round((1 - distance / initialDistance) * 100)));
    distanceDisplay.textContent = `${(distance / 1000).toFixed(2)} km`;
    progressBar.style.width = `${progress}%`;
    progressValue.textContent = `${progress}%`;
    const seconds = Math.max(0, Math.ceil(remaining));
    timerDisplay.textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    timerDisplay.classList.toggle("time-critical", seconds <= 15);
  }

  function finish(won) {
    running = false;
    overlayTitle.innerHTML = won ? "Patient <span>delivered.</span>" : "Time <span>is up.</span>";
    overlayEyebrow.textContent = won ? "MISSION COMPLETE · WELL DONE" : "DISPATCH CALL · TRY AGAIN";
    overlayDescription.textContent = won
      ? "You made it to St. Mary's. Your quick response made all the difference."
      : "The route took too long. Reset and try a faster route to the hospital.";
    startButton.innerHTML = `${won ? "Run it again" : "Try again"} <span aria-hidden="true">→</span>`;
    overlay.classList.remove("is-hidden");
  }

  function startGame() {
    player.x = start.x;
    player.y = start.y;
    player.axis = "horizontal";
    player.direction = "right";
    player.requested = "right";
    player.distance = 0;
    remaining = 75;
    hitCooldown = 0;
    traffic.forEach((car, index) => {
      car.x = (index * 173 + Math.floor(index / 6) * 97) % WIDTH;
    });
    running = true;
    lastFrame = performance.now();
    overlay.classList.add("is-hidden");
    updateHud();
    cancelAnimationFrame(frameHandle);
    frameHandle = requestAnimationFrame(loop);
    canvas.focus({ preventScroll: true });
  }

  function tryTurn() {
    const desired = directions[player.requested];
    if (desired.axis === player.axis) {
      player.direction = player.requested;
      return;
    }
    const intersections = player.axis === "horizontal" ? roadXs : roadYs;
    const coordinate = player.axis === "horizontal" ? player.x : player.y;
    let crossing = nearest(intersections, coordinate);
    if (Math.abs(crossing - coordinate) > 11) {
      const movement = player.axis === "horizontal"
        ? directions[player.direction].x
        : directions[player.direction].y;
      const ahead = intersections.filter((candidate) => (candidate - coordinate) * movement > 0);
      if (ahead.length === 0) return;
      crossing = nearest(ahead, coordinate);
    }
    if (Math.abs(crossing - coordinate) <= 11) {
      if (player.axis === "horizontal") {
        player.x = crossing;
      } else {
        player.y = crossing;
      }
      player.axis = desired.axis;
      player.direction = player.requested;
    }
  }

  function update(delta) {
    remaining -= delta;
    if (remaining <= 0) {
      remaining = 0;
      updateHud();
      finish(false);
      return;
    }

    hitCooldown = Math.max(0, hitCooldown - delta);
    if (toastTimer > 0) {
      toastTimer -= delta;
      if (toastTimer <= 0) toast.classList.remove("visible");
    }

    traffic.forEach((car) => {
      car.x += car.direction * car.speed * delta;
      if (car.x > WIDTH + 35) car.x = -35;
      if (car.x < -35) car.x = WIDTH + 35;
    });

    tryTurn();
    const movement = directions[player.direction];
    const speed = 168;
    if (player.axis === "horizontal") {
      const nextX = player.x + movement.x * speed * delta;
      player.x = Math.max(52, Math.min(WIDTH - 52, nextX));
    } else {
      const nextY = player.y + movement.y * speed * delta;
      player.y = Math.max(52, Math.min(HEIGHT - 52, nextY));
    }

    player.distance += speed * delta;
    if (hitCooldown === 0) {
      const collision = traffic.some((car) => Math.abs(car.x - player.x) < 29 && Math.abs(car.y - player.y) < 25);
      if (collision) {
        hitCooldown = 1.1;
        remaining = Math.max(0, remaining - 3);
        showToast("Traffic delay  ·  −3 seconds");
      }
    }

    updateHud();
    if (Math.abs(destination.x - player.x) < 27 && Math.abs(destination.y - player.y) < 27) finish(true);
  }

  function loop(now) {
    if (!running) return;
    const delta = Math.min((now - lastFrame) / 1000, .04);
    lastFrame = now;
    update(delta);
    draw(now);
    if (running) frameHandle = requestAnimationFrame(loop);
  }

  function setDirection(direction) {
    if (!running) return;
    player.requested = direction;
  }

  const keyDirections = {
    ArrowUp: "up", w: "up", W: "up",
    ArrowDown: "down", s: "down", S: "down",
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right"
  };

  window.addEventListener("keydown", (event) => {
    const direction = keyDirections[event.key];
    if (!direction) return;
    event.preventDefault();
    if (event.repeat) return;
    setDirection(direction);
  });

  document.querySelectorAll(".touch-controls button").forEach((button) => {
    const direction = button.dataset.direction;
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      setDirection(direction);
    });
  });

  startButton.addEventListener("click", startGame);
  window.addEventListener("resize", resizeCanvas);
  createCity();
  resizeCanvas();
  updateHud();
})();