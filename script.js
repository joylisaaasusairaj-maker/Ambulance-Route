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
        const left = roadXs[col] + 52;
        const right = roadXs[col + 1] - 52;
        const top = roadYs[row] + 52;
        const bottom = roadYs[row + 1] - 52;
        const width = (right - left - 16) / 2;
        const height = (bottom - top - 16) / 2;
        for (let r = 0; r < 2; r += 1) {
          for (let c = 0; c < 2; c += 1) {
            const x = left + 6 + c * (width + 4);
            const y = top + 6 + r * (height + 4);
            const park = (row * 3 + col * 2 + r + c) % 7 === 0;
            buildings.push({ x, y, width, height, park, tone: (row * 4 + col * 3 + r + c) % 4 });
          }
        }
      }
    }

    roadYs.forEach((roadY, row) => {
      const laneOffsets = [-29, -11, 11, 29];
      laneOffsets.forEach((offset, lane) => {
        const direction = lane < 2 ? -1 : 1;
        for (let i = 0; i < 3; i += 1) {
          traffic.push({
            axis: "horizontal",
            x: (i * 389 + row * 157 + lane * 91) % WIDTH,
            y: roadY + offset,
            direction,
            speed: 48 + ((row * 19 + i * 13 + lane * 11) % 38),
            color: trafficColors[(row * 2 + i + lane) % trafficColors.length],
            width: 39,
            height: 19,
            phase: (row + i) % 3
          });
        }
      });
    });

    roadXs.forEach((roadX, column) => {
      const laneOffsets = [-29, -11, 11, 29];
      laneOffsets.forEach((offset, lane) => {
        const direction = lane < 2 ? 1 : -1;
        for (let i = 0; i < 2; i += 1) {
          traffic.push({
            axis: "vertical",
            x: roadX + offset,
            y: (i * 341 + column * 113 + lane * 67) % HEIGHT,
            direction,
            speed: 46 + ((column * 17 + i * 19 + lane * 7) % 40),
            color: trafficColors[(column + i + lane * 2) % trafficColors.length],
            width: 39,
            height: 19,
            phase: (column + i) % 3
          });
        }
      });
    });
  }

  function drawTree(x, y, size = 8) {
    ctx.fillStyle = "rgba(36,51,43,.2)";
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 4, size * 1.08, size * .72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#765f46";
    ctx.fillRect(x - 1.5, y - 1, 3, 8);
    ctx.fillStyle = "#44694f";
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#64865b";
    ctx.beginPath();
    ctx.arc(x - size * .25, y - size * .25, size * .63, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(180,201,133,.4)";
    ctx.beginPath();
    ctx.arc(x - size * .32, y - size * .38, size * .25, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGround() {
    ctx.fillStyle = "#a9b99a";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "rgba(239,239,209,.1)";
    for (let x = 14; x < WIDTH; x += 44) {
      for (let y = 16 + (x % 3) * 7; y < HEIGHT; y += 45) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    buildings.forEach((block) => {
      if (block.park) {
        roundedRect(block.x, block.y, block.width, block.height, 7);
        ctx.fillStyle = "#92aa82";
        ctx.fill();
        ctx.strokeStyle = "rgba(228,235,202,.55)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(block.x + 6, block.y + block.height * .52);
        ctx.lineTo(block.x + block.width - 6, block.y + block.height * .52);
        ctx.moveTo(block.x + block.width * .52, block.y + 6);
        ctx.lineTo(block.x + block.width * .52, block.y + block.height - 6);
        ctx.stroke();
        drawTree(block.x + 13, block.y + 13, 7);
        drawTree(block.x + block.width - 13, block.y + 14, 7);
        drawTree(block.x + 14, block.y + block.height - 13, 7);
        drawTree(block.x + block.width - 14, block.y + block.height - 13, 7);
        ctx.fillStyle = "#d4c7a6";
        roundedRect(block.x + block.width * .45, block.y + block.height * .43, 9, 4, 2);
        ctx.fill();
        return;
      }
      const shades = ["#c5c0ae", "#b9c1b2", "#d0c3aa", "#b6c2b1"];
      ctx.fillStyle = "rgba(43,57,51,.23)";
      roundedRect(block.x + 3, block.y + 5, block.width, block.height, 5);
      ctx.fill();
      roundedRect(block.x, block.y, block.width, block.height, 5);
      ctx.fillStyle = shades[block.tone];
      ctx.fill();
      ctx.strokeStyle = "rgba(255,244,215,.42)";
      ctx.lineWidth = 1;
      roundedRect(block.x + 4, block.y + 4, block.width - 8, block.height - 8, 3);
      ctx.stroke();
      ctx.fillStyle = "rgba(76,88,77,.36)";
      ctx.fillRect(block.x + 8, block.y + 8, block.width - 16, 3);
      ctx.fillStyle = "rgba(113,131,117,.5)";
      for (let wx = block.x + 10; wx < block.x + block.width - 8; wx += 15) {
        for (let wy = block.y + 17; wy < block.y + block.height - 7; wy += 13) {
          ctx.fillRect(wx, wy, 5, 4);
        }
      }
      if (block.tone === 1 || block.tone === 3) {
        ctx.fillStyle = "rgba(79,98,91,.44)";
        roundedRect(block.x + block.width * .67, block.y + block.height * .32, 9, 8, 2);
        ctx.fill();
        ctx.fillStyle = "rgba(235,221,187,.5)";
        ctx.fillRect(block.x + 9, block.y + block.height - 10, block.width * .36, 2);
      } else {
        ctx.fillStyle = "rgba(97,112,98,.37)";
        roundedRect(block.x + block.width * .43, block.y + block.height * .29, 13, 9, 2);
        ctx.fill();
        ctx.fillStyle = "rgba(94,112,104,.36)";
        ctx.fillRect(block.x + block.width * .25, block.y + 13, 2, block.height - 25);
      }
    });
  }

  function drawRoads() {
    ctx.fillStyle = "#c5c1ad";
    roadXs.forEach((x) => ctx.fillRect(x - 52, 0, 104, HEIGHT));
    roadYs.forEach((y) => ctx.fillRect(0, y - 52, WIDTH, 104));
    ctx.fillStyle = "#3e4b50";
    roadXs.forEach((x) => ctx.fillRect(x - 44, 0, 88, HEIGHT));
    roadYs.forEach((y) => ctx.fillRect(0, y - 44, WIDTH, 88));

    ctx.strokeStyle = "rgba(92,99,94,.42)";
    ctx.lineWidth = 1;
    roadXs.forEach((x) => {
      for (let y = 12; y < HEIGHT; y += 24) {
        ctx.beginPath();
        ctx.moveTo(x - 51, y);
        ctx.lineTo(x - 45, y);
        ctx.moveTo(x + 45, y);
        ctx.lineTo(x + 51, y);
        ctx.stroke();
      }
    });
    roadYs.forEach((y) => {
      for (let x = 12; x < WIDTH; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, y - 51);
        ctx.lineTo(x, y - 45);
        ctx.moveTo(x, y + 45);
        ctx.lineTo(x, y + 51);
        ctx.stroke();
      }
    });

    ctx.save();
    ctx.setLineDash([12, 12]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(232,236,222,.57)";
    roadXs.forEach((x) => {
      [-21, 21].forEach((offset) => {
        ctx.beginPath();
        ctx.moveTo(x + offset, 0);
        ctx.lineTo(x + offset, HEIGHT);
        ctx.stroke();
      });
    });
    roadYs.forEach((y) => {
      [-21, 21].forEach((offset) => {
        ctx.beginPath();
        ctx.moveTo(0, y + offset);
        ctx.lineTo(WIDTH, y + offset);
        ctx.stroke();
      });
    });
    ctx.restore();

    ctx.strokeStyle = "#e7c86d";
    ctx.lineWidth = 2;
    roadXs.forEach((x) => {
      [-3, 3].forEach((offset) => {
        ctx.beginPath();
        ctx.moveTo(x + offset, 0);
        ctx.lineTo(x + offset, HEIGHT);
        ctx.stroke();
      });
    });
    roadYs.forEach((y) => {
      [-3, 3].forEach((offset) => {
        ctx.beginPath();
        ctx.moveTo(0, y + offset);
        ctx.lineTo(WIDTH, y + offset);
        ctx.stroke();
      });
    });

    roadXs.forEach((x) => {
      roadYs.forEach((y) => {
        ctx.fillStyle = "#3e4b50";
        ctx.fillRect(x - 44, y - 44, 88, 88);
        ctx.fillStyle = "rgba(236,238,222,.72)";
        for (let stripe = -3; stripe <= 3; stripe += 1) {
          ctx.fillRect(x - 38 + stripe * 11, y - 53, 5, 9);
          ctx.fillRect(x - 38 + stripe * 11, y + 44, 5, 9);
          ctx.fillRect(x - 53, y - 38 + stripe * 11, 9, 5);
          ctx.fillRect(x + 44, y - 38 + stripe * 11, 9, 5);
        }
        ctx.fillStyle = "rgba(239,230,190,.82)";
        ctx.fillRect(x - 43, y - 45, 86, 2);
        ctx.fillRect(x - 43, y + 43, 86, 2);
        ctx.fillRect(x - 45, y - 43, 2, 86);
        ctx.fillRect(x + 43, y - 43, 2, 86);
      });
    });
  }

  function drawCityDetails() {
    const horizontalMidpoints = roadXs.slice(0, -1).map((x, index) => (x + roadXs[index + 1]) / 2);
    const verticalMidpoints = roadYs.slice(0, -1).map((y, index) => (y + roadYs[index + 1]) / 2);
    roadYs.forEach((y) => {
      horizontalMidpoints.forEach((x) => {
        drawTree(x, y - 49, 7);
        drawTree(x, y + 49, 7);
      });
    });
    roadXs.forEach((x) => {
      verticalMidpoints.forEach((y) => {
        drawTree(x - 49, y, 7);
        drawTree(x + 49, y, 7);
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

  function drawCar(car, isAmbulance, rotation = 0, time = 0) {
    ctx.save();
    ctx.translate(car.x, car.y);
    if (rotation) ctx.rotate(rotation);
    else if (car.direction < 0) ctx.scale(-1, 1);
    const width = car.width;
    const height = car.height;
    ctx.fillStyle = "rgba(19,31,34,.34)";
    roundedRect(-width / 2 + 2, -height / 2 + 3, width, height, 6);
    ctx.fill();
    ctx.fillStyle = "#202a2d";
    ctx.fillRect(-width * .3, -height / 2 - 2, 8, 4);
    ctx.fillRect(width * .18, -height / 2 - 2, 8, 4);
    ctx.fillRect(-width * .3, height / 2 - 2, 8, 4);
    ctx.fillRect(width * .18, height / 2 - 2, 8, 4);
    ctx.fillStyle = isAmbulance ? "#f8f6e9" : car.color;
    roundedRect(-width / 2, -height / 2, width, height, 6);
    ctx.fill();
    ctx.fillStyle = isAmbulance ? "#d7e3df" : "rgba(206,221,220,.88)";
    roundedRect(-width * .24, -height * .34, width * .46, height * .68, 4);
    ctx.fill();
    ctx.fillStyle = "rgba(38,59,68,.78)";
    roundedRect(width * .24, -height * .34, width * .18, height * .68, 3);
    ctx.fill();
    ctx.fillStyle = "rgba(247,249,230,.55)";
    ctx.fillRect(-width * .19, -height * .27, width * .35, 1.5);
    if (isAmbulance) {
      ctx.fillStyle = "#d84f4d";
      ctx.fillRect(-width * .2, -height * .39, width * .42, 2);
      ctx.fillRect(-width * .2, height * .3, width * .42, 2);
      ctx.fillRect(-width * .22, -2, 8, 4);
      ctx.fillRect(-width * .19, -5, 3, 10);
      ctx.fillStyle = time % 360 < 180 ? "#f45c57" : "#4d83db";
      ctx.fillRect(width * .03, -height * .42, 5, 3);
      ctx.fillStyle = time % 360 < 180 ? "#4d83db" : "#f45c57";
      ctx.fillRect(width * .03 + 5, -height * .42, 5, 3);
    } else {
      ctx.fillStyle = "rgba(20,30,34,.7)";
      ctx.fillRect(width * .34, -height * .34, 2, height * .68);
    }
    ctx.fillStyle = "#fff0bc";
    ctx.fillRect(width / 2 - 2, -height / 2 + 3, 2, 4);
    ctx.fillRect(width / 2 - 2, height / 2 - 7, 2, 4);
    ctx.fillStyle = "#e87762";
    ctx.fillRect(-width / 2, -height / 2 + 3, 2, 4);
    ctx.fillRect(-width / 2, height / 2 - 7, 2, 4);
    ctx.restore();
  }

  function getPlayerPosition() {
    const laneOffset = 14;
    return {
      x: player.x + (player.axis === "vertical" ? (player.direction === "up" ? laneOffset : -laneOffset) : 0),
      y: player.y + (player.axis === "horizontal" ? (player.direction === "right" ? laneOffset : -laneOffset) : 0)
    };
  }

  function draw(time = 0) {
    if (!ctx) return;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawGround();
    drawRoads();
    drawCityDetails();
    drawDestination(time);
    traffic.forEach((car) => {
      const rotation = car.axis === "vertical" ? (car.direction < 0 ? -Math.PI / 2 : Math.PI / 2) : 0;
      drawCar(car, false, rotation);
    });
    const verticalRotation = player.direction === "up" ? -Math.PI / 2 : player.direction === "down" ? Math.PI / 2 : 0;
    drawCar({ ...getPlayerPosition(), direction: directions[player.direction].x || 1, width: 43, height: 22 }, true, verticalRotation, time);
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
      if (car.axis === "horizontal") {
        car.x = (index * 173 + Math.floor(index / 6) * 97) % WIDTH;
      } else {
        car.y = (index * 127 + Math.floor(index / 8) * 83) % HEIGHT;
      }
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
      if (car.axis === "horizontal") {
        car.x += car.direction * car.speed * delta;
        if (car.x > WIDTH + 35) car.x = -35;
        if (car.x < -35) car.x = WIDTH + 35;
      } else {
        car.y += car.direction * car.speed * delta;
        if (car.y > HEIGHT + 35) car.y = -35;
        if (car.y < -35) car.y = HEIGHT + 35;
      }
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
      const position = getPlayerPosition();
      const collision = traffic.some((car) => Math.abs(car.x - position.x) < 29 && Math.abs(car.y - position.y) < 25);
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