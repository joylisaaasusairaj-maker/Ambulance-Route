(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const app = document.querySelector(".app");
  const overlay = document.getElementById("game-overlay");
  const startButton = document.getElementById("start-button");
  const destinationNameDisplay = document.getElementById("destination-name");
  const destinationMapName = document.getElementById("destination-map-name");
  const menuDestination = document.getElementById("menu-destination");
  const menuTimeWindow = document.getElementById("menu-time-window");
  const menuLevelCode = document.getElementById("menu-level-code");
  const missionLabel = document.getElementById("mission-label");
  const readyLevel = document.getElementById("ready-level");
  const readyDescription = document.getElementById("ready-description");
  const readyInstructions = document.getElementById("ready-instructions");
  const timerDisplay = document.getElementById("timer");
  const scoreDisplay = document.getElementById("score");
  const currentLevelDisplay = document.getElementById("current-level");
  const levelNameDisplay = document.getElementById("level-name");
  const collisionStatus = document.getElementById("collision-status");
  const collisionStatusIcon = document.getElementById("collision-status-icon");
  const collisionStatusValue = document.getElementById("collision-status-value");
  const nextLevelButton = document.getElementById("next-level-button");
  const resultRetryButton = document.getElementById("result-retry");
  const resultFinalScore = document.getElementById("result-final-score");
  const resultRemainingTime = document.getElementById("result-remaining-time");
  const resultMissionStatus = document.getElementById("result-mission-status");
  const finalTotalScore = document.getElementById("final-total-score");
  const finalCompletedLevels = document.getElementById("final-completed-levels");
  const finalMissionTime = document.getElementById("final-mission-time");
  const finalVictoryMessage = document.getElementById("final-victory-message");
  const distanceDisplay = document.getElementById("distance");
  const speedDisplay = document.getElementById("speed");
  const progressBar = document.getElementById("progress-bar");
  const progressValue = document.getElementById("progress-value");
  const progressTrack = document.getElementById("progress-track");
  const criticalGuidance = document.getElementById("critical-guidance");
  const criticalGuidanceKicker = document.getElementById("critical-guidance-kicker");
  const criticalGuidanceTurn = document.getElementById("critical-guidance-turn");
  const criticalGuidanceNote = document.getElementById("critical-guidance-note");
  const toast = document.getElementById("toast");
  const soundToggle = document.getElementById("sound-toggle");
  const hudSoundToggle = document.getElementById("hud-sound-toggle");
  const hudSoundStatus = document.getElementById("hud-sound-status");
  const soundStatus = document.getElementById("sound-status");
  const soundVolumeInput = document.getElementById("sound-volume");
  const volumeValue = document.getElementById("volume-value");

  const WIDTH = 1200;
  const HEIGHT = 700;
  const roadXs = [110, 360, 610, 860, 1110];
  const roadYs = [110, 350, 590];
  const AMBULANCE_COLLISION_SIZE = Object.freeze({ length: 58, width: 32 });
  const DESTINATION_MARKER_SIZE = Object.freeze({ length: 42, width: 44 });
  const SAME_LANE_COLLISION_TOLERANCE = 12;
  const COLLISION_GRACE_PERIOD = 1.25;
  const COLLISION_PENALTY_SECONDS = 3;
  const COLLISION_SCORE_PENALTY = 100;
  const COLLISION_REPEAT_DELAY = 0.75;
  const COLLISION_FEEDBACK_DURATION = 0.65;
  const COLLISION_STATUS_DURATION = 2.2;
  const MAX_FRAME_DELTA = 0.25;
  const SIMULATION_STEP = 1 / 60;
  const MISSION_REWARD_POINTS = 1000;
  const EFFICIENCY_BONUS_PER_SECOND = 25;
  const LEVEL_PROGRESS_KEY = "ambulance-route-highest-unlocked-level";
  const MAX_SPEED = 210;
  const ACCELERATION = 135;
  const BRAKING = 280;
  const COAST_DECELERATION = 24;
  const STEERING_RESPONSE = 8;
  const MAX_LANE_SHIFT = 13;
  const levels = [
    { name: "Training Road", start: { x: 110, y: 350 }, destination: { x: 1110, y: 350 }, destinationName: "Northside Hospital", mapLabel: "NORTHSIDE", seconds: 120, trainingRoad: true, trafficLimit: 4, trafficSpeed: [38, 54], trafficSpawnInterval: [10, 14] },
    { name: "City Traffic", start: { x: 1110, y: 110 }, startDirection: "left", destination: { x: 610, y: 110 }, destinationName: "Central City Hospital", mapLabel: "CENTRAL CITY", seconds: 60, cityTraffic: true, trafficLimit: 80, initialTrafficPerLane: 2, trafficSpeedMultiplier: 1.4, trafficSpawnInterval: [2.2, 3.8], trafficSpawnClearance: 200 },
    { name: "Emergency Rush", start: { x: 110, y: 590 }, destination: { x: 860, y: 110 }, destinationName: "Riverside Emergency Center", mapLabel: "RIVERSIDE", seconds: 38, cityTraffic: true, emergencyRush: true, trafficLimit: 88, initialTrafficPerLane: 1, trafficSpeedMultiplier: 1.65, trafficSpawnInterval: [1.6, 2.4], trafficSpawnClearance: 230 },
    { name: "Critical Mission", start: { x: 1110, y: 110 }, startDirection: "down", destination: { x: 360, y: 590 }, destinationName: "Central Trauma Center", mapLabel: "TRAUMA", seconds: 30, cityTraffic: true, finalRoute: true, criticalMission: true, routeHints: [{ x: 1110, y: 350, direction: "left", turn: "RIGHT" }, { x: 860, y: 350, direction: "down", turn: "LEFT" }, { x: 860, y: 590, direction: "left", turn: "RIGHT" }], trafficLimit: 96, initialTrafficPerLane: 2, trafficSpeedMultiplier: 1.82, trafficSpawnInterval: [1.15, 1.7], trafficSpawnClearance: 210 }
  ];
  const campaignLevelScores = levels.map(() => 0);
  function loadHighestUnlockedLevelIndex() {
    try {
      const savedIndex = Number(window.localStorage.getItem(LEVEL_PROGRESS_KEY));
      return Number.isInteger(savedIndex) && savedIndex >= 1
        ? Math.min(savedIndex, levels.length - 1)
        : 1;
    } catch (error) {
      console.error("Could not load unlocked level progress.", error);
      return 1;
    }
  }
  let highestUnlockedLevelIndex = loadHighestUnlockedLevelIndex();
  const GAME_STATES = Object.freeze({
    MAIN_MENU: "main-menu",
    READY: "ready",
    PLAYING: "playing",
    PAUSED: "paused",
    LEVEL_COMPLETED: "level-completed",
    FINAL_VICTORY: "final-victory",
    GAME_OVER: "game-over"
  });
  const MAIN_MENU_SCREENS = ["home", "levels", "instructions", "settings"];
  let selectedLevel = 0;
  let criticalRouteStep = 0;
  let start = levels[selectedLevel].start;
  let destination = levels[selectedLevel].destination;
  let destinationName = levels[selectedLevel].destinationName;
  let initialDistance = Math.abs(destination.x - start.x) + Math.abs(destination.y - start.y);
  const traffic = [];
  const trafficLanes = [];
  const buildings = [];
  const player = {
    x: start.x,
    y: start.y,
    axis: "horizontal",
    direction: "right",
    angle: 0,
    speed: 0,
    steering: 0,
    lateralOffset: 0,
    turnRequest: 0,
    turnLock: null
  };
  const controls = { left: false, right: false, accelerate: false, brake: false };
  const activeTouchPointers = new Map();
  const directions = {
    up: { x: 0, y: -1, axis: "vertical" },
    down: { x: 0, y: 1, axis: "vertical" },
    left: { x: -1, y: 0, axis: "horizontal" },
    right: { x: 1, y: 0, axis: "horizontal" }
  };
  const TRAFFIC_LIMIT = 54;
  const TRAFFIC_SPAWN_CLEARANCE = 150;
  const TRAFFIC_MIN_GAP = 34;
  const vehicleSpecs = {
    car: { width: 40, height: 19, speed: [56, 94], colors: ["#e9b46b", "#7098ad", "#d78068", "#697b84"] },
    van: { width: 49, height: 21, speed: [48, 78], colors: ["#e6e1d1", "#a9b5b1", "#d5a866", "#78999b"] },
    truck: { width: 64, height: 23, speed: [38, 63], colors: ["#c18a61", "#71878e", "#c5b88e"] },
    bus: { width: 68, height: 23, speed: [34, 57], colors: ["#d9b766", "#78978f", "#c97a67"] }
  };
  const directionAngles = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };

  let gameState = GAME_STATES.MAIN_MENU;
  let remaining = levels[selectedLevel].seconds;
  let score = 0;
  let missionElapsed = 0;
  let lastFrame = 0;
  let collisionCooldown = 0;
  let collisionLatched = false;
  let collisionEffect = 0;
  let collisionStatusTimer = 0;
  let lastCountdownSecond = Math.ceil(remaining);
  let toastTimer = 0;
  let frameHandle = 0;
  let soundEnabled = true;
  let soundVolume = Number(soundVolumeInput.value) / 100;
  let audioContext = null;
  let masterGain = null;
  let sirenSound = null;
  let engineSound = null;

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

    createTrafficLanes();
    resetTraffic();
  }

  function createTrafficLanes() {
    trafficLanes.length = 0;
    const spawnInterval = levels[selectedLevel].trafficSpawnInterval || [2.5, 6.5];
    if (levels[selectedLevel].trainingRoad) {
      [
        { offset: -17, direction: 1 },
        { offset: 17, direction: -1 }
      ].forEach(({ offset, direction }) => {
        trafficLanes.push({
          axis: "horizontal",
          coordinate: levels[selectedLevel].start.y + offset,
          direction,
          length: WIDTH,
          nextSpawn: randomBetween(...spawnInterval)
        });
      });
      return;
    }

    const laneOffsets = [-29, -11, 11, 29];
    roadYs.forEach((roadY) => {
      laneOffsets.forEach((offset, laneIndex) => {
        trafficLanes.push({
          axis: "horizontal",
          coordinate: roadY + offset,
          direction: laneIndex < 2 ? -1 : 1,
          length: WIDTH,
          nextSpawn: randomBetween(...spawnInterval)
        });
      });
    });
    roadXs.forEach((roadX) => {
      laneOffsets.forEach((offset, laneIndex) => {
        trafficLanes.push({
          axis: "vertical",
          coordinate: roadX + offset,
          direction: laneIndex < 2 ? 1 : -1,
          length: HEIGHT,
          nextSpawn: randomBetween(...spawnInterval)
        });
      });
    });
  }

  function randomBetween(minimum, maximum) {
    return minimum + Math.random() * (maximum - minimum);
  }

  function chooseVehicleType() {
    const level = levels[selectedLevel];
    if (level.trainingRoad) return Math.random() < 0.8 ? "car" : "van";
    const choice = Math.random();
    if (level.criticalMission) {
      if (choice < 0.12) return "car";
      if (choice < 0.3) return "van";
      if (choice < 0.64) return "truck";
      return "bus";
    }
    if (level.emergencyRush) {
      if (choice < 0.2) return "car";
      if (choice < 0.43) return "van";
      if (choice < 0.74) return "truck";
      return "bus";
    }
    if (level.cityTraffic) {
      if (choice < 0.36) return "car";
      if (choice < 0.58) return "van";
      if (choice < 0.82) return "truck";
      return "bus";
    }
    if (choice < 0.5) return "car";
    if (choice < 0.72) return "van";
    if (choice < 0.88) return "truck";
    return "bus";
  }

  function createTrafficVehicle(lane, coordinate) {
    const level = levels[selectedLevel];
    const type = chooseVehicleType();
    const spec = vehicleSpecs[type];
    const vehicle = {
      lane,
      axis: lane.axis,
      direction: lane.direction,
      type,
      width: spec.width,
      height: spec.height,
      speed: randomBetween(...(level.trafficSpeed || spec.speed)) * (level.trafficSpeedMultiplier || 1),
      speedPhase: level.emergencyRush || level.criticalMission ? randomBetween(0, Math.PI * 2) : 0,
      speedWaveRate: level.emergencyRush || level.criticalMission ? randomBetween(0.7, 1.7) : 0,
      color: spec.colors[Math.floor(Math.random() * spec.colors.length)],
      cargoColor: type === "truck" ? ["#d4c7a6", "#9aa7a2", "#b8a283"][Math.floor(Math.random() * 3)] : null
    };
    if (lane.axis === "horizontal") {
      vehicle.x = coordinate;
      vehicle.y = lane.coordinate;
    } else {
      vehicle.x = lane.coordinate;
      vehicle.y = coordinate;
    }
    return vehicle;
  }

  function isSafeTrafficSpawn(vehicle) {
    const coordinate = vehicle.axis === "horizontal" ? vehicle.x : vehicle.y;
    const playerPosition = getPlayerPosition();
    const spawnClearance = levels[selectedLevel].trafficSpawnClearance || TRAFFIC_SPAWN_CLEARANCE;
    if (Math.hypot(vehicle.x - playerPosition.x, vehicle.y - playerPosition.y) < spawnClearance + vehicle.width / 2) {
      return false;
    }
    const vehicleBounds = getCollisionBounds(
      { x: vehicle.x, y: vehicle.y },
      vehicle.axis,
      vehicle.width,
      vehicle.height
    );
    return !traffic.some((existing) => {
      const existingCoordinate = existing.axis === "horizontal" ? existing.x : existing.y;
      const existingBounds = getCollisionBounds(
        { x: existing.x, y: existing.y },
        existing.axis,
        existing.width,
        existing.height
      );
      if (overlaps(vehicleBounds, existingBounds)) return true;
      if (existing.lane !== vehicle.lane) return false;
      const safeGap = (existing.width + vehicle.width) / 2 + TRAFFIC_MIN_GAP;
      return Math.abs(existingCoordinate - coordinate) < safeGap;
    });
  }

  function resetTraffic() {
    traffic.length = 0;
    const level = levels[selectedLevel];
    trafficLanes.forEach((lane) => {
      lane.nextSpawn = randomBetween(...(level.trafficSpawnInterval || [2.5, 6.5]));
      const initialCount = level.initialTrafficPerLane || (level.trainingRoad ? 1 : (Math.random() < 0.4 ? 2 : 1));
      for (let count = 0; count < initialCount; count += 1) {
        for (let attempt = 0; attempt < 24 && traffic.length < (level.trafficLimit || TRAFFIC_LIMIT); attempt += 1) {
          const vehicle = createTrafficVehicle(lane, Math.random() * lane.length);
          if (isSafeTrafficSpawn(vehicle)) {
            traffic.push(vehicle);
            break;
          }
        }
      }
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

  function drawTrainingGround() {
    ctx.fillStyle = "#a9b99a";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "rgba(239,239,209,.1)";
    for (let x = 14; x < WIDTH; x += 44) {
      for (let y = 16 + (x % 3) * 7; y < HEIGHT; y += 45) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    const trainingBuildings = [
      { x: 34, y: 82, width: 138, height: 150, tone: "#c5c0ae" },
      { x: 214, y: 112, width: 160, height: 122, tone: "#b9c1b2" },
      { x: 428, y: 77, width: 155, height: 157, tone: "#d0c3aa" },
      { x: 657, y: 107, width: 165, height: 127, tone: "#b6c2b1" },
      { x: 890, y: 80, width: 150, height: 154, tone: "#c5c0ae" },
      { x: 1048, y: 120, width: 122, height: 114, tone: "#b9c1b2" },
      { x: 48, y: 466, width: 152, height: 146, tone: "#b9c1b2" },
      { x: 256, y: 478, width: 166, height: 134, tone: "#d0c3aa" },
      { x: 481, y: 456, width: 142, height: 156, tone: "#c5c0ae" },
      { x: 677, y: 475, width: 174, height: 137, tone: "#b6c2b1" },
      { x: 910, y: 457, width: 155, height: 155, tone: "#d0c3aa" }
    ];
    trainingBuildings.forEach((building) => {
      ctx.fillStyle = "rgba(43,57,51,.23)";
      roundedRect(building.x + 3, building.y + 5, building.width, building.height, 5);
      ctx.fill();
      ctx.fillStyle = building.tone;
      roundedRect(building.x, building.y, building.width, building.height, 5);
      ctx.fill();
      ctx.fillStyle = "rgba(255,244,215,.42)";
      ctx.strokeStyle = "rgba(255,244,215,.42)";
      ctx.lineWidth = 1;
      roundedRect(building.x + 5, building.y + 5, building.width - 10, building.height - 10, 3);
      ctx.stroke();
      ctx.fillStyle = "rgba(76,88,77,.36)";
      ctx.fillRect(building.x + 10, building.y + 10, building.width - 20, 4);
      ctx.fillStyle = "rgba(113,131,117,.5)";
      for (let wx = building.x + 13; wx < building.x + building.width - 10; wx += 19) {
        for (let wy = building.y + 25; wy < building.y + building.height - 12; wy += 21) {
          ctx.fillRect(wx, wy, 7, 7);
        }
      }
      ctx.fillStyle = "rgba(94,112,104,.58)";
      ctx.fillRect(building.x + building.width * .45, building.y + building.height - 21, 16, 16);
    });

    for (let x = 95; x < WIDTH; x += 190) {
      drawTree(x, 292, 8);
      drawTree(x + 76, 407, 8);
    }
  }

  function drawShippingContainer(x, y, width, height, color) {
    ctx.fillStyle = "rgba(7,15,20,.4)";
    ctx.fillRect(x + 2, y + 3, width, height);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = "rgba(217,231,226,.45)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);
    ctx.strokeStyle = "rgba(12,26,32,.4)";
    for (let ribX = x + 5; ribX < x + width - 2; ribX += 5) {
      ctx.beginPath();
      ctx.moveTo(ribX, y + 3);
      ctx.lineTo(ribX, y + height - 3);
      ctx.stroke();
    }
  }

  function drawCriticalYard(block) {
    ctx.fillStyle = "#263740";
    roundedRect(block.x, block.y, block.width, block.height, 3);
    ctx.fill();
    ctx.strokeStyle = "rgba(154,190,197,.35)";
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(block.x + 3, block.y + 3, block.width - 6, block.height - 6);
    ctx.setLineDash([]);

    const containerWidth = (block.width - 15) / 2;
    const containerHeight = (block.height - 18) / 2;
    drawShippingContainer(block.x + 4, block.y + 4, containerWidth, containerHeight, "#b95943");
    drawShippingContainer(block.x + 7 + containerWidth, block.y + 4, containerWidth, containerHeight, "#537d87");
    drawShippingContainer(block.x + 4, block.y + 10 + containerHeight, containerWidth, containerHeight, "#bd8a4b");
    drawShippingContainer(block.x + 7 + containerWidth, block.y + 10 + containerHeight, containerWidth, containerHeight, "#50636e");
  }

  function drawGround() {
    const level = levels[selectedLevel];
    const criticalMission = level.criticalMission;
    if (level.trainingRoad) {
      drawTrainingGround();
      return;
    }

    ctx.fillStyle = criticalMission ? "#1b2b35" : "#a9b99a";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = criticalMission ? "rgba(148,185,197,.08)" : "rgba(239,239,209,.1)";
    for (let x = 14; x < WIDTH; x += 44) {
      for (let y = 16 + (x % 3) * 7; y < HEIGHT; y += 45) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    buildings.forEach((block) => {
      if (block.park) {
        if (criticalMission) {
          drawCriticalYard(block);
          return;
        }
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
      const shades = criticalMission
        ? ["#344955", "#3c515d", "#405461", "#304550"]
        : ["#c5c0ae", "#b9c1b2", "#d0c3aa", "#b6c2b1"];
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
      ctx.fillStyle = criticalMission ? "rgba(220,169,100,.62)" : "rgba(113,131,117,.5)";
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
    const level = levels[selectedLevel];
    const criticalMission = level.criticalMission;
    if (level.trainingRoad) {
      const roadY = level.start.y;
      ctx.fillStyle = criticalMission ? "#69777b" : "#c5c1ad";
      ctx.fillRect(0, roadY - 48, WIDTH, 96);
      ctx.fillStyle = "#ebe3ce";
      ctx.fillRect(0, roadY - 35, WIDTH, 3);
      ctx.fillRect(0, roadY + 32, WIDTH, 3);
      ctx.fillStyle = criticalMission ? "#202f38" : "#3e4b50";
      ctx.fillRect(0, roadY - 32, WIDTH, 64);
      ctx.strokeStyle = "rgba(232,236,222,.78)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, roadY - 30);
      ctx.lineTo(WIDTH, roadY - 30);
      ctx.moveTo(0, roadY + 30);
      ctx.lineTo(WIDTH, roadY + 30);
      ctx.stroke();
      ctx.strokeStyle = "#e7c86d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, roadY - 2);
      ctx.lineTo(WIDTH, roadY - 2);
      ctx.moveTo(0, roadY + 2);
      ctx.lineTo(WIDTH, roadY + 2);
      ctx.stroke();
      return;
    }

    ctx.fillStyle = "#c5c1ad";
    roadXs.forEach((x) => ctx.fillRect(x - 52, 0, 104, HEIGHT));
    roadYs.forEach((y) => ctx.fillRect(0, y - 52, WIDTH, 104));
    ctx.fillStyle = "#3e4b50";
    roadXs.forEach((x) => ctx.fillRect(x - 44, 0, 88, HEIGHT));
    roadYs.forEach((y) => ctx.fillRect(0, y - 44, WIDTH, 88));

    ctx.strokeStyle = criticalMission ? "rgba(123,158,168,.32)" : "rgba(92,99,94,.42)";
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
    ctx.strokeStyle = criticalMission ? "rgba(191,218,219,.64)" : "rgba(232,236,222,.57)";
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

    ctx.strokeStyle = criticalMission ? "#f29d58" : "#e7c86d";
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
        ctx.fillStyle = criticalMission ? "#202f38" : "#3e4b50";
        ctx.fillRect(x - 44, y - 44, 88, 88);
        ctx.fillStyle = criticalMission ? "rgba(192,219,224,.78)" : "rgba(236,238,222,.72)";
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
    if (criticalMission) drawCriticalLaneMarkings();
  }

  function drawCriticalLaneArrow(x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = "rgba(187,221,222,.78)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(6, 0);
    ctx.lineTo(1, -4);
    ctx.moveTo(6, 0);
    ctx.lineTo(1, 4);
    ctx.stroke();
    ctx.restore();
  }

  function drawCriticalLaneMarkings() {
    const horizontalMidpoints = roadXs.slice(0, -1).map((x, index) => (x + roadXs[index + 1]) / 2);
    const verticalMidpoints = roadYs.slice(0, -1).map((y, index) => (y + roadYs[index + 1]) / 2);
    roadYs.forEach((y) => {
      horizontalMidpoints.forEach((x) => {
        drawCriticalLaneArrow(x, y - 30, Math.PI);
        drawCriticalLaneArrow(x, y + 30, 0);
      });
    });
    roadXs.forEach((x) => {
      verticalMidpoints.forEach((y) => {
        drawCriticalLaneArrow(x - 30, y, Math.PI / 2);
        drawCriticalLaneArrow(x + 30, y, -Math.PI / 2);
      });
    });
  }

  function drawRoadsideBarrier(x, y) {
    ctx.fillStyle = "#445258";
    roundedRect(x - 18, y - 4, 36, 8, 2);
    ctx.fill();
    ctx.fillStyle = "#e48a59";
    for (let stripe = -13; stripe <= 12; stripe += 13) {
      ctx.beginPath();
      ctx.moveTo(x + stripe - 3, y - 3);
      ctx.lineTo(x + stripe + 2, y - 3);
      ctx.lineTo(x + stripe - 1, y + 3);
      ctx.lineTo(x + stripe - 6, y + 3);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawTrafficCone(x, y) {
    ctx.fillStyle = "#dd8055";
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x + 4, y + 4);
    ctx.lineTo(x - 4, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f3e7d0";
    ctx.fillRect(x - 2, y, 4, 2);
  }

  function drawTrafficSignal(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#2d3b40";
    roundedRect(-5, -10, 10, 20, 2);
    ctx.fill();
    ["#e36e62", "#d9b85c", "#79a275"].forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, -6 + index * 6, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawEmergencyBeacon(x, y, time, phase) {
    const redActive = (Math.floor(time / 180) + phase) % 2 === 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#293b40";
    roundedRect(-10, -7, 20, 14, 4);
    ctx.fill();
    ctx.shadowBlur = 9;
    ctx.shadowColor = redActive ? "#f45158" : "#4387ff";
    ctx.fillStyle = redActive ? "#f45158" : "#4387ff";
    ctx.beginPath();
    ctx.arc(-4, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = redActive ? "#4387ff" : "#f45158";
    ctx.fillStyle = redActive ? "#4387ff" : "#f45158";
    ctx.beginPath();
    ctx.arc(4, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEmergencyRoadside(time, criticalMission = false) {
    const hazards = criticalMission ? [
      { x: 235, y: 62, rotation: 0 },
      { x: 485, y: 638, rotation: 0 },
      { x: 735, y: 62, rotation: 0 },
      { x: 985, y: 638, rotation: 0 },
      { x: 62, y: 230, rotation: Math.PI / 2 },
      { x: 1138, y: 470, rotation: Math.PI / 2 },
      { x: 312, y: 470, rotation: Math.PI / 2 },
      { x: 888, y: 230, rotation: Math.PI / 2 },
      { x: 485, y: 302, rotation: 0 },
      { x: 735, y: 398, rotation: 0 }
    ] : [
      { x: 235, y: 638, rotation: 0 },
      { x: 312, y: 470, rotation: Math.PI / 2 },
      { x: 485, y: 302, rotation: 0 },
      { x: 658, y: 230, rotation: Math.PI / 2 },
      { x: 735, y: 638, rotation: 0 },
      { x: 918, y: 62, rotation: 0 }
    ];
    hazards.forEach((hazard, index) => {
      ctx.save();
      ctx.translate(hazard.x, hazard.y);
      ctx.rotate(hazard.rotation);
      drawRoadsideBarrier(0, 0);
      drawTrafficCone(-24, 0);
      drawTrafficCone(24, 0);
      ctx.restore();
      drawEmergencyBeacon(hazard.x, hazard.y - 14, time, index);
    });
  }

  function drawCriticalRain(time) {
    ctx.save();
    ctx.strokeStyle = "rgba(164,198,207,.2)";
    ctx.lineWidth = 1;
    for (let streak = 0; streak < 46; streak += 1) {
      const x = (streak * 179 + time * 0.07) % WIDTH;
      const y = (streak * 97 + time * 0.22) % HEIGHT;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCityDetails(time = 0) {
    const level = levels[selectedLevel];
    if (level.trainingRoad) return;
    const horizontalMidpoints = roadXs.slice(0, -1).map((x, index) => (x + roadXs[index + 1]) / 2);
    const verticalMidpoints = roadYs.slice(0, -1).map((y, index) => (y + roadYs[index + 1]) / 2);
    if (level.criticalMission) {
      roadYs.forEach((y, row) => {
        horizontalMidpoints.forEach((x, column) => {
          if ((row + column) % 3 !== 1) {
            const obstacleY = y + ((row + column) % 2 === 0 ? -49 : 49);
            drawRoadsideBarrier(x, obstacleY);
            drawTrafficCone(x - 23, obstacleY);
            drawTrafficCone(x + 23, obstacleY);
          }
        });
      });
      roadXs.forEach((x, column) => {
        verticalMidpoints.forEach((y, row) => {
          if ((column + row) % 2 === 0) {
            const obstacleX = x + (column % 2 === 0 ? -49 : 49);
            ctx.save();
            ctx.translate(obstacleX, y);
            ctx.rotate(Math.PI / 2);
            drawRoadsideBarrier(0, 0);
            ctx.restore();
            drawTrafficCone(obstacleX, y - 22);
            drawEmergencyBeacon(obstacleX, y + 12, time, column + row);
          }
        });
      });
      roadYs.forEach((y, row) => {
        roadXs.forEach((x, column) => {
          drawTrafficSignal(x + (column % 2 === 0 ? -49 : 49), y + (row % 2 === 0 ? -49 : 49));
        });
      });
      drawEmergencyRoadside(time, true);
      drawCriticalRain(time);
      return;
    }
    roadYs.forEach((y, row) => {
      horizontalMidpoints.forEach((x, column) => {
        if (level.cityTraffic && (row + column) % 2 === 0) {
          const obstacleOffset = (row + column) % 4 === 0 ? -49 : 49;
          const obstacleY = y + obstacleOffset;
          drawRoadsideBarrier(x, obstacleY);
          drawTrafficCone(x - 23, obstacleY);
          drawTrafficCone(x + 23, obstacleY);
          drawTree(x, y - obstacleOffset, 7);
        } else {
          drawTree(x, y - 49, 7);
          drawTree(x, y + 49, 7);
        }
      });
    });
    roadXs.forEach((x) => {
      verticalMidpoints.forEach((y) => {
        drawTree(x - 49, y, 7);
        drawTree(x + 49, y, 7);
      });
    });
    if (level.cityTraffic) {
      roadYs.forEach((y, row) => {
        roadXs.forEach((x, column) => {
          drawTrafficSignal(x + (column % 2 === 0 ? -49 : 49), y + (row % 2 === 0 ? -49 : 49));
        });
      });
    }
    if (level.emergencyRush) drawEmergencyRoadside(time);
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

  function drawCar(car, rotation = 0) {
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
    ctx.fillStyle = car.color;
    roundedRect(-width / 2, -height / 2, width, height, car.type === "truck" ? 3 : 6);
    ctx.fill();
    if (car.type === "bus") {
      ctx.fillStyle = "rgba(232,222,183,.8)";
      ctx.fillRect(-width / 2 + 3, -height * .22, width - 6, 2);
      ctx.fillStyle = "rgba(38,59,68,.82)";
      for (let windowX = -width * .38; windowX < width * .2; windowX += width * .17) {
        roundedRect(windowX, -height * .31, width * .12, height * .62, 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(206,221,220,.9)";
      roundedRect(width * .29, -height * .32, width * .15, height * .64, 3);
      ctx.fill();
      ctx.fillStyle = "rgba(247,249,230,.75)";
      ctx.fillRect(-width * .35, height * .29, width * .65, 1.5);
    } else if (car.type === "truck") {
      ctx.fillStyle = car.cargoColor;
      roundedRect(-width * .43, -height * .32, width * .62, height * .64, 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(49,62,63,.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-width * .2, -height * .28);
      ctx.lineTo(-width * .2, height * .28);
      ctx.moveTo(-width * .05, -height * .28);
      ctx.lineTo(-width * .05, height * .28);
      ctx.stroke();
      ctx.fillStyle = "rgba(38,59,68,.84)";
      roundedRect(width * .2, -height * .32, width * .22, height * .64, 3);
      ctx.fill();
    } else if (car.type === "van") {
      ctx.fillStyle = "rgba(38,59,68,.8)";
      roundedRect(-width * .24, -height * .3, width * .25, height * .6, 3);
      ctx.fill();
      ctx.fillStyle = "rgba(206,221,220,.9)";
      roundedRect(width * .16, -height * .32, width * .2, height * .64, 3);
      ctx.fill();
      ctx.fillStyle = "rgba(247,249,230,.55)";
      ctx.fillRect(-width * .16, height * .32, width * .3, 1.5);
    } else {
      ctx.fillStyle = "rgba(206,221,220,.88)";
      roundedRect(-width * .24, -height * .34, width * .46, height * .68, 4);
      ctx.fill();
      ctx.fillStyle = "rgba(38,59,68,.78)";
      roundedRect(width * .24, -height * .34, width * .18, height * .68, 3);
      ctx.fill();
      ctx.fillStyle = "rgba(247,249,230,.55)";
      ctx.fillRect(-width * .19, -height * .27, width * .35, 1.5);
    }
    ctx.fillStyle = "#fff0bc";
    ctx.fillRect(width / 2 - 2, -height / 2 + 3, 2, 4);
    ctx.fillRect(width / 2 - 2, height / 2 - 7, 2, 4);
    ctx.fillStyle = "#e87762";
    ctx.fillRect(-width / 2, -height / 2 + 3, 2, 4);
    ctx.fillRect(-width / 2, height / 2 - 7, 2, 4);
    ctx.restore();
  }

  function drawAmbulance(time) {
    const position = getPlayerPosition();
    const length = 50;
    const width = 28;
    const flash = Math.floor(time / 160) % 2 === 0;

    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.rotate(player.angle);
    ctx.scale(1.16, 1.16);

    ctx.fillStyle = "rgba(16,26,30,.4)";
    roundedRect(-length / 2 + 2, -width / 2 + 4, length, width, 7);
    ctx.fill();

    ctx.fillStyle = "#1c272c";
    [-1, 1].forEach((side) => {
      ctx.fillRect(-16, side * 11, 10, 4);
      ctx.fillRect(10, side * 11, 10, 4);
    });

    const bodyGradient = ctx.createLinearGradient(-24, -14, 24, 14);
    bodyGradient.addColorStop(0, "#ffffff");
    bodyGradient.addColorStop(1, "#e4ece8");
    roundedRect(-length / 2, -width / 2, length, width, 6);
    ctx.fillStyle = bodyGradient;
    ctx.fill();
    ctx.strokeStyle = "rgba(30,53,60,.55)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#d64849";
    ctx.fillRect(-17, -10, 34, 2.5);
    ctx.fillRect(-17, 7.5, 34, 2.5);

    ctx.fillStyle = "#c9d9d8";
    roundedRect(-13, -9, 25, 18, 4);
    ctx.fill();
    ctx.fillStyle = "#365968";
    roundedRect(-11, -7, 11, 14, 3);
    ctx.fill();
    ctx.fillStyle = "#527380";
    roundedRect(1, -7, 8, 14, 3);
    ctx.fill();
    ctx.fillStyle = "rgba(230,245,243,.56)";
    ctx.fillRect(-9, -5, 7, 1.5);
    ctx.fillRect(3, -5, 5, 1.5);

    ctx.fillStyle = "#d64849";
    ctx.fillRect(-7, -2, 12, 4);
    ctx.fillRect(-3, -6, 4, 12);
    ctx.fillStyle = "#a93b40";
    ctx.font = "700 6px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("EMS", 10, 1);

    ctx.strokeStyle = "rgba(55,78,82,.6)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, -9);
    ctx.lineTo(12, 9);
    ctx.moveTo(-14, -8);
    ctx.lineTo(-14, 8);
    ctx.stroke();

    roundedRect(14, -9, 7, 18, 3);
    ctx.fillStyle = "#243d49";
    ctx.fill();
    ctx.fillStyle = "rgba(226,241,239,.58)";
    ctx.fillRect(16, -6, 4, 1.5);
    ctx.fillStyle = "#303c40";
    ctx.fillRect(21, -6, 4, 2);
    ctx.fillRect(21, 4, 4, 2);

    ctx.fillStyle = "#e8d7a1";
    ctx.fillRect(23, -10, 2, 4);
    ctx.fillRect(23, 6, 2, 4);
    ctx.fillStyle = "#536168";
    ctx.fillRect(22, -5, 2, 10);
    ctx.fillStyle = "#dc5b55";
    ctx.fillRect(-25, -10, 2, 4);
    ctx.fillRect(-25, 6, 2, 4);
    ctx.fillStyle = "#65777a";
    ctx.fillRect(-23, -4, 2, 8);

    ctx.save();
    ctx.shadowBlur = flash ? 10 : 4;
    ctx.shadowColor = flash ? "#fb5356" : "#4985ff";
    ctx.fillStyle = flash ? "#fa5555" : "#4387ff";
    roundedRect(4, -10, 6, 4, 1.5);
    ctx.fill();
    ctx.shadowColor = flash ? "#4387ff" : "#fb5356";
    ctx.fillStyle = flash ? "#4387ff" : "#fa5555";
    roundedRect(4, 6, 6, 4, 1.5);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(225,74,67,.85)";
    for (let stripe = 0; stripe < 3; stripe += 1) {
      ctx.beginPath();
      ctx.moveTo(-24 + stripe * 3, -9);
      ctx.lineTo(-22 + stripe * 3, -9);
      ctx.lineTo(-24 + stripe * 3, -6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-24 + stripe * 3, 9);
      ctx.lineTo(-22 + stripe * 3, 9);
      ctx.lineTo(-24 + stripe * 3, 6);
      ctx.closePath();
      ctx.fill();
    }

    if (collisionEffect > 0) {
      ctx.strokeStyle = `rgba(255,84,76,${collisionEffect / COLLISION_FEEDBACK_DURATION})`;
      ctx.lineWidth = 2.5;
      roundedRect(-length / 2 - 2, -width / 2 - 2, length + 4, width + 4, 8);
      ctx.stroke();
    }

    ctx.restore();
  }

  function getPlayerPosition() {
    const horizontalLaneOffset = levels[selectedLevel].trainingRoad ? 17 : 14;
    const laneOffset = player.axis === "horizontal"
      ? (player.direction === "right" ? horizontalLaneOffset : -horizontalLaneOffset)
      : (player.direction === "down" ? -14 : 14);
    const movement = directions[player.direction];
    return {
      x: player.x + (player.axis === "vertical" ? laneOffset + movement.y * player.lateralOffset : 0),
      y: player.y + (player.axis === "horizontal" ? laneOffset - movement.x * player.lateralOffset : 0)
    };
  }

  function distanceToDestination(position) {
    return levels[selectedLevel].trainingRoad
      ? Math.abs(destination.x - position.x)
      : Math.abs(destination.x - position.x) + Math.abs(destination.y - position.y);
  }

  function getCollisionBounds(position, axis, length, width) {
    const halfLength = length / 2;
    const halfWidth = width / 2;
    return axis === "horizontal"
      ? { left: position.x - halfLength, right: position.x + halfLength, top: position.y - halfWidth, bottom: position.y + halfWidth }
      : { left: position.x - halfWidth, right: position.x + halfWidth, top: position.y - halfLength, bottom: position.y + halfLength };
  }

  function overlaps(first, second) {
    return first.left < second.right && first.right > second.left && first.top < second.bottom && first.bottom > second.top;
  }

  function getOrientedBox(position, length, width, angle) {
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    return {
      x: position.x,
      y: position.y,
      halfLength: length / 2,
      halfWidth: width / 2,
      forward: { x: cosine, y: sine },
      side: { x: -sine, y: cosine }
    };
  }

  function orientedBoxesOverlap(first, second) {
    const centerX = second.x - first.x;
    const centerY = second.y - first.y;
    const axes = [first.forward, first.side, second.forward, second.side];
    return axes.every((axis) => {
      const centerDistance = Math.abs(centerX * axis.x + centerY * axis.y);
      const firstRadius = first.halfLength * Math.abs(first.forward.x * axis.x + first.forward.y * axis.y)
        + first.halfWidth * Math.abs(first.side.x * axis.x + first.side.y * axis.y);
      const secondRadius = second.halfLength * Math.abs(second.forward.x * axis.x + second.forward.y * axis.y)
        + second.halfWidth * Math.abs(second.side.x * axis.x + second.side.y * axis.y);
      return centerDistance <= firstRadius + secondRadius;
    });
  }

  function getTrafficAngle(vehicle) {
    if (vehicle.axis === "horizontal") return vehicle.direction < 0 ? Math.PI : 0;
    return vehicle.direction < 0 ? -Math.PI / 2 : Math.PI / 2;
  }

  function ambulanceHitsTraffic(position) {
    const ambulanceBounds = getOrientedBox(
      position,
      AMBULANCE_COLLISION_SIZE.length,
      AMBULANCE_COLLISION_SIZE.width,
      player.angle
    );
    return traffic.some((car) => {
      const carBounds = getOrientedBox(
        { x: car.x, y: car.y },
        car.width,
        car.height,
        getTrafficAngle(car)
      );
      if (car.axis === player.axis) {
        const laneDifference = player.axis === "horizontal"
          ? Math.abs(car.y - position.y)
          : Math.abs(car.x - position.x);
        if (laneDifference > SAME_LANE_COLLISION_TOLERANCE) return false;
      }
      return orientedBoxesOverlap(ambulanceBounds, carBounds);
    });
  }

  function ambulanceReachedDestination(position) {
    const ambulanceBounds = getOrientedBox(
      position,
      AMBULANCE_COLLISION_SIZE.length,
      AMBULANCE_COLLISION_SIZE.width,
      player.angle
    );
    const destinationBounds = getOrientedBox(
      destination,
      DESTINATION_MARKER_SIZE.length,
      DESTINATION_MARKER_SIZE.width,
      0
    );
    return orientedBoxesOverlap(ambulanceBounds, destinationBounds);
  }

  function draw(time = 0) {
    if (!ctx) return;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawGround();
    drawRoads();
    drawCityDetails(time);
    drawDestination(time);
    traffic.forEach((car) => {
      const rotation = car.axis === "vertical" ? (car.direction < 0 ? -Math.PI / 2 : Math.PI / 2) : 0;
      drawCar(car, rotation);
    });
    drawAmbulance(time);
    if (collisionEffect > 0) {
      ctx.fillStyle = `rgba(209,57,51,${0.12 * collisionEffect / COLLISION_FEEDBACK_DURATION})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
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

  function clearToast() {
    toastTimer = 0;
    toast.textContent = "";
    toast.classList.remove("visible");
  }

  function formatTime(seconds) {
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }

  function updateLevelMenu() {
    const level = levels[selectedLevel];
    const mapRoad = document.getElementById("mini-map-road");
    const mapRoute = document.getElementById("mini-map-route");
    const mapGlow = document.getElementById("mini-map-glow");
    const mapOrigin = document.getElementById("mini-map-origin");
    const mapDestination = document.getElementById("mini-map-destination");
    const mapCross = document.getElementById("mini-map-cross");
    if (level.trainingRoad) {
      mapRoad.setAttribute("d", "M14 66h272M14 74h272");
      mapRoute.setAttribute("d", "M46 70h206");
      mapGlow.setAttribute("d", "M46 70h206");
      mapOrigin.setAttribute("cx", "46");
      mapOrigin.setAttribute("cy", "70");
      mapDestination.setAttribute("cx", "252");
      mapDestination.setAttribute("cy", "70");
      mapCross.setAttribute("d", "M252 66v8m-4-4h8");
    } else if (level.finalRoute) {
      mapRoad.setAttribute("d", "M14 24h272M14 70h272M14 116h272M46 8v130M112 8v130M180 8v130M252 8v130");
      mapRoute.setAttribute("d", "M252 24v46h-72v46h-68");
      mapGlow.setAttribute("d", "M252 24v46h-72v46h-68");
      mapOrigin.setAttribute("cx", "252");
      mapOrigin.setAttribute("cy", "24");
      mapDestination.setAttribute("cx", "112");
      mapDestination.setAttribute("cy", "116");
      mapCross.setAttribute("d", "M112 112v8m-4-4h8");
    } else if (level.emergencyRush) {
      mapRoad.setAttribute("d", "M14 24h272M14 70h272M14 116h272M46 8v130M112 8v130M180 8v130M252 8v130");
      mapRoute.setAttribute("d", "M46 116h66V70h68V24h72");
      mapGlow.setAttribute("d", "M46 116h66V70h68V24h72");
      mapOrigin.setAttribute("cx", "46");
      mapOrigin.setAttribute("cy", "116");
      mapDestination.setAttribute("cx", "252");
      mapDestination.setAttribute("cy", "24");
      mapCross.setAttribute("d", "M252 20v8m-4-4h8");
    } else {
      mapRoad.setAttribute("d", "M14 24h272M14 70h272M14 116h272M46 8v130M112 8v130M180 8v130M252 8v130");
      mapRoute.setAttribute("d", "M46 116v-46h66V24h140");
      mapGlow.setAttribute("d", "M46 116v-46h66V24h140");
      mapOrigin.setAttribute("cx", "46");
      mapOrigin.setAttribute("cy", "116");
      mapDestination.setAttribute("cx", "252");
      mapDestination.setAttribute("cy", "24");
      mapCross.setAttribute("d", "M252 20v8m-4-4h8");
    }
    menuLevelCode.textContent = `CALL ${String(selectedLevel + 1).padStart(2, "0")}`;
    menuDestination.textContent = level.destinationName;
    menuTimeWindow.textContent = formatTime(level.seconds);
    missionLabel.textContent = `EMERGENCY RESPONSE · MISSION ${String(selectedLevel + 1).padStart(2, "0")}`;
    document.getElementById("area-map-name").textContent = level.trainingRoad
      ? "TRAINING ROAD"
      : (level.criticalMission ? "CRITICAL RESPONSE ZONE" : (level.emergencyRush ? "EMERGENCY CORRIDOR" : (level.cityTraffic ? "CITY CENTER" : "DOWNTOWN")));
    document.getElementById("selected-level-name").textContent = level.name;
    destinationNameDisplay.textContent = level.destinationName;
    destinationMapName.textContent = level.mapLabel;
    canvas.setAttribute("aria-label", `Top-down city map. Use left and right to steer, up to accelerate, and down to brake to ${level.destinationName}.`);

    document.querySelectorAll("[data-level-card]").forEach((card) => {
      const levelIndex = Number(card.dataset.levelCard);
      const selected = levelIndex === selectedLevel;
      const unlocked = levelIndex <= highestUnlockedLevelIndex;
      card.classList.toggle("is-selected", selected);
      card.classList.toggle("is-locked", !unlocked);
      card.querySelector(".level-selection-label").textContent = selected ? "SELECTED" : (unlocked ? "AVAILABLE" : "LOCKED");
      const button = card.querySelector(".level-select-button");
      button.disabled = !unlocked;
      button.setAttribute("aria-disabled", String(!unlocked));
      button.setAttribute("aria-pressed", String(selected));
      button.innerHTML = selected
        ? 'Selected <span aria-hidden="true">✓</span>'
        : (unlocked ? 'Select route <span aria-hidden="true">→</span>' : "Locked");
    });
  }

  function setLevel(index) {
    if (!Number.isInteger(index) || index < 0 || index >= levels.length || index > highestUnlockedLevelIndex) return;
    selectedLevel = index;
    criticalRouteStep = 0;
    start = levels[index].start;
    destination = levels[index].destination;
    destinationName = levels[index].destinationName;
    collisionStatusTimer = 0;
    remaining = levels[index].seconds;
    score = 0;
    resetPlayer(start);
    initialDistance = distanceToDestination(getPlayerPosition());
    createTrafficLanes();
    resetTraffic();
    updateLevelMenu();
    updateHud();
    draw(performance.now());
  }

  function unlockNextLevel() {
    const nextLevelIndex = selectedLevel + 1;
    if (nextLevelIndex >= levels.length || nextLevelIndex <= highestUnlockedLevelIndex) return;

    highestUnlockedLevelIndex = nextLevelIndex;
    try {
      window.localStorage.setItem(LEVEL_PROGRESS_KEY, String(highestUnlockedLevelIndex));
    } catch (error) {
      console.error("Could not save unlocked level progress.", error);
      showToast("Level progress could not be saved in this browser.");
    }
    updateLevelMenu();
  }

  function resetPlayer(position) {
    const direction = levels[selectedLevel].startDirection || "right";
    player.x = position.x;
    player.y = position.y;
    player.axis = directions[direction].axis;
    player.direction = direction;
    player.angle = directionAngles[direction];
    player.speed = 0;
    player.steering = 0;
    player.lateralOffset = 0;
    player.turnRequest = 0;
    player.turnLock = null;
    clearControls();
  }

  function clearControls() {
    controls.left = false;
    controls.right = false;
    controls.accelerate = false;
    controls.brake = false;
    activeTouchPointers.forEach(({ button }) => button.classList.remove("is-active"));
    activeTouchPointers.clear();
    player.turnRequest = 0;
    player.steering = 0;
  }

  function showMenuScreen(name) {
    document.querySelectorAll("[data-menu-screen]").forEach((screen) => {
      screen.classList.toggle("is-active", screen.dataset.menuScreen === name);
    });
    app.classList.toggle("is-menu-mode", MAIN_MENU_SCREENS.includes(name));
    overlay.classList.remove("is-hidden");
  }

  function setGameState(state, screen) {
    gameState = state;
    app.dataset.gameState = state;
    app.classList.toggle("is-playing", state === GAME_STATES.PLAYING);
    if (screen) showMenuScreen(screen);
  }

  function updateSoundControls() {
    soundStatus.textContent = soundEnabled ? "On" : "Off";
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    soundToggle.setAttribute("aria-label", soundEnabled ? "Mute sound" : "Unmute sound");
    soundToggle.classList.toggle("is-on", soundEnabled);
    hudSoundToggle.setAttribute("aria-pressed", String(soundEnabled));
    hudSoundToggle.setAttribute("aria-label", soundEnabled ? "Mute sound" : "Unmute sound");
    hudSoundToggle.classList.toggle("is-on", soundEnabled);
    hudSoundStatus.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
    volumeValue.value = `${Math.round(soundVolume * 100)}%`;
    if (masterGain && audioContext && audioContext.state !== "closed") {
      masterGain.gain.setTargetAtTime(soundEnabled ? soundVolume : 0, audioContext.currentTime, 0.035);
    }
  }

  function getAudioContext() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return null;

    try {
      if (audioContext && audioContext.state === "closed") {
        audioContext = null;
        masterGain = null;
      }
      if (!audioContext) audioContext = new AudioContextConstructor();
      if (!masterGain) {
        masterGain = audioContext.createGain();
        masterGain.gain.value = soundEnabled ? soundVolume : 0;
        masterGain.connect(audioContext.destination);
      }
    } catch (error) {
      console.error("Could not initialize browser audio.", error);
      return null;
    }

    if (audioContext.state !== "running" && audioContext.state !== "closed") {
      audioContext.resume().catch((error) => {
        console.error("Could not resume browser audio.", error);
        disableSound("Audio could not be started.");
      });
    }
    return audioContext;
  }

  function disableSound(message) {
    soundEnabled = false;
    stopGameAudio();
    updateSoundControls();
    showToast(message);
  }

  function stopAudioLoop(loop) {
    if (!loop || !audioContext) return;
    const now = audioContext.currentTime;
    loop.gain.gain.cancelScheduledValues(now);
    loop.gain.gain.setTargetAtTime(0.0001, now, 0.025);
    loop.oscillators.forEach((oscillator) => oscillator.stop(now + 0.12));
  }

  function stopGameAudio() {
    stopAudioLoop(sirenSound);
    stopAudioLoop(engineSound);
    sirenSound = null;
    engineSound = null;
  }

  function playTone(frequency, duration, waveform = "sine", delay = 0) {
    if (!soundEnabled || soundVolume === 0) return;
    const context = getAudioContext();
    if (!context || !masterGain) {
      disableSound("Sound is unavailable in this browser.");
      return;
    }

    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const startAt = context.currentTime + delay;
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(0.12, startAt + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration);
  }

  function startSirenSound() {
    if (!soundEnabled || sirenSound) return;
    const context = getAudioContext();
    if (!context || !masterGain) return;

    const siren = context.createOscillator();
    const modulation = context.createOscillator();
    const modulationDepth = context.createGain();
    const gain = context.createGain();
    siren.type = "triangle";
    siren.frequency.value = 720;
    modulation.type = "sine";
    modulation.frequency.value = 0.78;
    modulationDepth.gain.value = 190;
    gain.gain.value = 0.0001;
    modulation.connect(modulationDepth);
    modulationDepth.connect(siren.frequency);
    siren.connect(gain);
    gain.connect(masterGain);
    const now = context.currentTime;
    gain.gain.setTargetAtTime(0.035, now, 0.12);
    siren.start(now);
    modulation.start(now);
    sirenSound = { gain, oscillators: [siren, modulation] };
  }

  function updateEngineSound() {
    if (!soundEnabled || gameState !== GAME_STATES.PLAYING || soundVolume === 0 || player.speed < 8) {
      if (engineSound) {
        stopAudioLoop(engineSound);
        engineSound = null;
      }
      return;
    }

    const context = getAudioContext();
    if (!context || !masterGain) return;
    if (!engineSound) {
      const oscillator = context.createOscillator();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      oscillator.type = "sawtooth";
      oscillator.frequency.value = 70;
      filter.type = "lowpass";
      filter.frequency.value = 260;
      gain.gain.value = 0.0001;
      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      oscillator.start();
      engineSound = { gain, oscillator, oscillators: [oscillator], lastTune: 0 };
    }

    if (context.currentTime - engineSound.lastTune >= 0.1) {
      engineSound.lastTune = context.currentTime;
      engineSound.oscillator.frequency.setTargetAtTime(58 + player.speed * 0.52, context.currentTime, 0.08);
      engineSound.gain.gain.setTargetAtTime(0.045, context.currentTime, 0.08);
    }
  }

  function startGameAudio() {
    if (!soundEnabled || soundVolume === 0) return;
    const context = getAudioContext();
    if (!context) {
      disableSound("Sound is unavailable in this browser.");
      return;
    }
    startSirenSound();
    updateEngineSound();
  }

  function playCollisionSound() {
    playTone(122, 0.16, "triangle");
    playTone(72, 0.22, "sawtooth", 0.025);
  }

  function playCountdownSound(seconds) {
    playTone(seconds <= 5 ? 960 : 760, 0.085, "sine");
    if (seconds <= 3) playTone(520, 0.07, "triangle", 0.11);
  }

  function playLevelCompleteSound() {
    playTone(620, 0.2, "sine");
    playTone(790, 0.22, "sine", 0.12);
    playTone(990, 0.32, "sine", 0.26);
  }

  function playGameOverSound() {
    playTone(190, 0.3, "triangle");
    playTone(130, 0.38, "sine", 0.12);
  }

  function setSoundEnabled(enabled) {
    if (soundEnabled === enabled) return;
    soundEnabled = enabled;
    if (!enabled) {
      stopGameAudio();
      updateSoundControls();
      return;
    }

    const context = getAudioContext();
    if (!context) {
      disableSound("Sound is unavailable in this browser.");
      return;
    }
    updateSoundControls();
    if (gameState === GAME_STATES.PLAYING) startGameAudio();
    else playTone(640, 0.1);
  }

  function updateHud() {
    const position = getPlayerPosition();
    const distance = distanceToDestination(position);
    const progress = Math.max(0, Math.min(100, Math.round((1 - distance / initialDistance) * 100)));
    distanceDisplay.textContent = `${(distance / 1000).toFixed(2)} km`;
    speedDisplay.textContent = `${Math.round(player.speed * 0.48)} km/h`;
    scoreDisplay.textContent = score.toLocaleString();
    scoreDisplay.classList.toggle("score-negative", score < 0);
    currentLevelDisplay.textContent = `LEVEL ${String(selectedLevel + 1).padStart(2, "0")} / ${String(levels.length).padStart(2, "0")}`;
    levelNameDisplay.textContent = levels[selectedLevel].name;
    currentLevelDisplay.setAttribute("aria-label", `Level ${selectedLevel + 1} of ${levels.length}`);
    updateCollisionStatus();
    progressBar.style.width = `${progress}%`;
    progressValue.textContent = `${progress}%`;
    progressTrack.setAttribute("aria-valuenow", String(progress));
    const seconds = Math.max(0, Math.ceil(remaining));
    timerDisplay.textContent = formatTime(seconds);
    timerDisplay.classList.toggle("time-critical", seconds <= 15);
    updateCriticalGuidance(position);
  }

  function updateCollisionStatus() {
    const status = collisionStatusTimer > 0 ? "impact" : "clear";
    if (collisionStatus.dataset.status === status) return;
    collisionStatus.dataset.status = status;
    collisionStatusIcon.textContent = status === "impact" ? "!" : "✓";
    collisionStatusValue.textContent = status === "impact" ? "IMPACT" : "CLEAR";
  }

  function updateCriticalGuidance(position) {
    const level = levels[selectedLevel];
    if (!level.criticalMission || gameState !== GAME_STATES.PLAYING) {
      criticalGuidance.hidden = true;
      return;
    }

    criticalGuidance.hidden = false;
    while (criticalRouteStep < level.routeHints.length) {
      const hint = level.routeHints[criticalRouteStep];
      const atTurn = Math.abs(position.x - hint.x) <= 24 && Math.abs(position.y - hint.y) <= 24;
      if (!atTurn || player.direction !== hint.direction) break;
      criticalRouteStep += 1;
    }

    if (criticalRouteStep >= level.routeHints.length) {
      criticalGuidanceKicker.textContent = "FINAL APPROACH";
      criticalGuidanceTurn.textContent = "STRAIGHT";
      criticalGuidanceNote.textContent = `TO ${destinationName.toUpperCase()}`;
      return;
    }

    const nextTurn = level.routeHints[criticalRouteStep];
    criticalGuidanceKicker.textContent = "NEXT JUNCTION";
    criticalGuidanceTurn.textContent = nextTurn.turn;
    criticalGuidanceNote.textContent = "FOLLOW THE ROUTE";
  }

  function finish(won) {
    if (gameState !== GAME_STATES.PLAYING) return;
    const finalVictory = won && selectedLevel === levels.length - 1;
    setGameState(finalVictory ? GAME_STATES.FINAL_VICTORY : (won ? GAME_STATES.LEVEL_COMPLETED : GAME_STATES.GAME_OVER));
    criticalGuidance.hidden = true;
    clearControls();
    stopGameAudio();
    cancelAnimationFrame(frameHandle);
    clearToast();
    const efficiencyBonus = won ? Math.floor(remaining) * EFFICIENCY_BONUS_PER_SECOND : 0;
    if (won) {
      score += MISSION_REWARD_POINTS + efficiencyBonus;
      campaignLevelScores[selectedLevel] = score;
      updateHud();
      distanceDisplay.textContent = "0.00 km";
      progressBar.style.width = "100%";
      progressValue.textContent = "100%";
      unlockNextLevel();
    }
    if (finalVictory) {
      const campaignTotal = campaignLevelScores.reduce((total, levelScore) => total + levelScore, 0);
      finalTotalScore.textContent = campaignTotal.toLocaleString();
      finalCompletedLevels.textContent = `${String(selectedLevel + 1).padStart(2, "0")} / ${String(levels.length).padStart(2, "0")}`;
      finalMissionTime.textContent = formatTime(Math.ceil(missionElapsed));
      finalVictoryMessage.textContent = `Congratulations! You completed all ${levels.length} levels and delivered the patient to ${destinationName}.`;
      playLevelCompleteSound();
      showMenuScreen("final-victory");
      return;
    }
    document.getElementById("result-kicker").textContent = won ? "LEVEL COMPLETED · MISSION SUCCESS" : "GAME OVER · RESPONSE WINDOW CLOSED";
    document.getElementById("result-title").innerHTML = won ? "Level <span>completed.</span>" : "Game <span>over.</span>";
    resultFinalScore.textContent = score.toLocaleString();
    resultRemainingTime.textContent = formatTime(Math.max(0, Math.ceil(remaining)));
    resultMissionStatus.textContent = won ? "COMPLETED" : "FAILED";
    document.getElementById("result-description").textContent = won
      ? `You reached ${destinationName}. Rescue award: ${MISSION_REWARD_POINTS.toLocaleString()} points; efficiency bonus: ${efficiencyBonus.toLocaleString()} points.`
      : `The route took too long to reach ${destinationName}.`;
    const hasNextLevel = won && selectedLevel < highestUnlockedLevelIndex;
    nextLevelButton.hidden = !hasNextLevel;
    resultRetryButton.classList.toggle("start-button", !hasNextLevel);
    resultRetryButton.classList.toggle("text-button", hasNextLevel);
    resultRetryButton.innerHTML = hasNextLevel
      ? "Retry Level"
      : 'Retry Level <span aria-hidden="true">→</span>';
    document.getElementById("result-emblem").textContent = won ? "✚" : "◷";
    if (won) playLevelCompleteSound();
    else playGameOverSound();
    showMenuScreen("result");
  }

  function startGame() {
    if (gameState !== GAME_STATES.MAIN_MENU) return;
    campaignLevelScores.fill(0);
    prepareMission();
  }

  function prepareMission() {
    clearToast();
    criticalRouteStep = 0;
    missionElapsed = 0;
    start = levels[selectedLevel].start;
    destination = levels[selectedLevel].destination;
    destinationName = levels[selectedLevel].destinationName;
    resetPlayer(start);
    initialDistance = distanceToDestination(getPlayerPosition());
    remaining = levels[selectedLevel].seconds;
    score = 0;
    collisionCooldown = COLLISION_GRACE_PERIOD;
    collisionLatched = false;
    collisionEffect = 0;
    collisionStatusTimer = 0;
    lastCountdownSecond = Math.ceil(remaining);
    resetTraffic();
    readyLevel.textContent = `LEVEL ${String(selectedLevel + 1).padStart(2, "0")} · ${levels[selectedLevel].name.toUpperCase()}`;
    readyDescription.textContent = `Reach ${destinationName} within ${formatTime(remaining)}.`;
    readyInstructions.textContent = levels[selectedLevel].trainingRoad
      ? "Two-lane road: ↑/W accelerate, ↓/S brake, ←/A or →/D steer. Stay in lane and avoid traffic; collisions cost 3 seconds."
      : (levels[selectedLevel].criticalMission
        ? "Critical response: follow the live turn prompts through three junctions. Watch for roadworks, flashing detours, buses, and trucks; brake before turns. Collisions cost 3 seconds."
        : (levels[selectedLevel].emergencyRush
          ? "Follow four tight turns to Riverside Emergency Center. Accelerate between junctions, brake before turns, and steer through faster stop-go traffic and roadwork barriers."
          : (levels[selectedLevel].cityTraffic
            ? "Steer through tight lanes and brake for congestion. Watch signals, buses, and trucks; collisions cost 3 seconds."
            : "↑/W accelerate, ↓/S brake, ←/A or →/D steer. Avoid traffic; collisions cost 3 seconds.")));
    updateHud();
    setGameState(GAME_STATES.READY, "ready");
  }

  function beginMission() {
    if (gameState !== GAME_STATES.READY) return;
    setGameState(GAME_STATES.PLAYING);
    lastFrame = performance.now();
    overlay.classList.add("is-hidden");
    startGameAudio();
    cancelAnimationFrame(frameHandle);
    frameHandle = requestAnimationFrame(loop);
    canvas.focus({ preventScroll: true });
  }

  function pauseGame() {
    if (gameState !== GAME_STATES.PLAYING) return;
    setGameState(GAME_STATES.PAUSED, "pause");
    clearControls();
    stopGameAudio();
    cancelAnimationFrame(frameHandle);
    clearToast();
  }

  function resumeGame() {
    if (gameState !== GAME_STATES.PAUSED) return;
    setGameState(GAME_STATES.PLAYING);
    overlay.classList.add("is-hidden");
    lastFrame = performance.now();
    startGameAudio();
    frameHandle = requestAnimationFrame(loop);
    canvas.focus({ preventScroll: true });
  }

  function restartGame() {
    if (![GAME_STATES.PAUSED, GAME_STATES.LEVEL_COMPLETED, GAME_STATES.GAME_OVER].includes(gameState)) return;
    prepareMission();
    beginMission();
  }

  function loadNextLevel() {
    if (gameState !== GAME_STATES.LEVEL_COMPLETED || selectedLevel >= highestUnlockedLevelIndex) return;
    setLevel(selectedLevel + 1);
    prepareMission();
  }

  function playAgain() {
    if (gameState !== GAME_STATES.FINAL_VICTORY) return;
    campaignLevelScores.fill(0);
    setLevel(0);
    prepareMission();
    beginMission();
  }

  function exitToMainMenu() {
    setGameState(GAME_STATES.MAIN_MENU, "home");
    stopGameAudio();
    cancelAnimationFrame(frameHandle);
    clearToast();
    resetPlayer(start);
    collisionCooldown = 0;
    collisionLatched = false;
    collisionEffect = 0;
    collisionStatusTimer = 0;
    remaining = levels[selectedLevel].seconds;
    score = 0;
    missionElapsed = 0;
    updateHud();
    draw(performance.now());
  }

  function tryTurn() {
    if (levels[selectedLevel].trainingRoad) return;
    if (player.turnLock) {
      const position = player.turnLock.axis === "horizontal" ? player.x : player.y;
      if (Math.abs(position - player.turnLock.coordinate) > 24) player.turnLock = null;
    }
    if (player.turnRequest === 0 || player.turnLock) return;

    const intersections = player.axis === "horizontal" ? roadXs : roadYs;
    const coordinate = player.axis === "horizontal" ? player.x : player.y;
    let crossing = nearest(intersections, coordinate);
    if (Math.abs(crossing - coordinate) > 12) {
      const movement = player.axis === "horizontal" ? directions[player.direction].x : directions[player.direction].y;
      const ahead = intersections.filter((candidate) => (candidate - coordinate) * movement > 0);
      if (ahead.length === 0) return;
      crossing = nearest(ahead, coordinate);
    }
    if (Math.abs(crossing - coordinate) <= 12) {
      const turnOptions = {
        right: { left: "up", right: "down" },
        down: { left: "right", right: "left" },
        left: { left: "down", right: "up" },
        up: { left: "left", right: "right" }
      };
      const oldAxis = player.axis;
      player.direction = turnOptions[player.direction][player.turnRequest < 0 ? "left" : "right"];
      player.axis = directions[player.direction].axis;
      if (oldAxis === "horizontal") player.x = crossing;
      else player.y = crossing;
      player.lateralOffset = 0;
      player.turnRequest = 0;
      player.turnLock = {
        axis: player.axis,
        coordinate: player.axis === "horizontal" ? player.x : player.y
      };
    }
  }

  function updateTraffic(delta) {
    const level = levels[selectedLevel];
    const trafficLimit = level.trafficLimit || TRAFFIC_LIMIT;
    for (let index = traffic.length - 1; index >= 0; index -= 1) {
      const vehicle = traffic[index];
      const coordinateKey = vehicle.axis === "horizontal" ? "x" : "y";
      const speedVariation = level.criticalMission
        ? 0.92 + 0.18 * Math.sin(vehicle.speedPhase)
        : (level.emergencyRush ? 0.975 + 0.1 * Math.sin(vehicle.speedPhase) : 1);
      if (level.emergencyRush || level.criticalMission) vehicle.speedPhase += delta * vehicle.speedWaveRate;
      vehicle[coordinateKey] += vehicle.direction * vehicle.speed * speedVariation * delta;
      const coordinate = vehicle[coordinateKey];
      const hasExited = vehicle.direction > 0
        ? coordinate - vehicle.width / 2 > vehicle.lane.length
        : coordinate + vehicle.width / 2 < 0;
      if (hasExited) traffic.splice(index, 1);
    }

    let spawnedThisUpdate = false;
    trafficLanes.forEach((lane) => {
      lane.nextSpawn -= delta;
      if (lane.nextSpawn > 0) return;
      if (traffic.length >= trafficLimit) {
        lane.nextSpawn = randomBetween(0.25, 0.7);
        return;
      }
      if (spawnedThisUpdate) {
        lane.nextSpawn = Math.max(lane.nextSpawn, randomBetween(0.15, 0.45));
        return;
      }

      const vehicle = createTrafficVehicle(lane, 0);
      const spawnCoordinate = lane.direction > 0
        ? -vehicle.width / 2
        : lane.length + vehicle.width / 2;
      if (lane.axis === "horizontal") vehicle.x = spawnCoordinate;
      else vehicle.y = spawnCoordinate;

      if (isSafeTrafficSpawn(vehicle)) {
        traffic.push(vehicle);
        spawnedThisUpdate = true;
        lane.nextSpawn = randomBetween(...(level.trafficSpawnInterval || [5.5, 10.5]));
      } else {
        lane.nextSpawn = randomBetween(0.65, 1.4);
      }
    });
  }

  function updateMissionClock(delta) {
    missionElapsed += delta;
    remaining -= delta;
    if (remaining <= 0) {
      remaining = 0;
      updateHud();
      finish(false);
      return false;
    }

    const countdownSecond = Math.ceil(remaining);
    if (countdownSecond < lastCountdownSecond) {
      lastCountdownSecond = countdownSecond;
      if (countdownSecond > 0 && countdownSecond <= 10) playCountdownSound(countdownSecond);
    }
    return true;
  }

  function update(delta) {
    if (remaining <= 0) {
      updateHud();
      finish(false);
      return;
    }
    collisionCooldown = Math.max(0, collisionCooldown - delta);
    collisionEffect = Math.max(0, collisionEffect - delta);
    collisionStatusTimer = Math.max(0, collisionStatusTimer - delta);
    if (toastTimer > 0) {
      toastTimer -= delta;
      if (toastTimer <= 0) toast.classList.remove("visible");
    }

    updateTraffic(delta);

    if (controls.brake) {
      player.speed = Math.max(0, player.speed - BRAKING * delta);
    } else if (controls.accelerate) {
      player.speed = Math.min(MAX_SPEED, player.speed + ACCELERATION * delta);
    } else {
      player.speed = Math.max(0, player.speed - COAST_DECELERATION * delta);
    }

    const steeringTarget = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
    player.steering += (steeringTarget - player.steering) * Math.min(1, STEERING_RESPONSE * delta);
    player.lateralOffset = Math.max(-MAX_LANE_SHIFT, Math.min(MAX_LANE_SHIFT, player.lateralOffset + player.steering * 30 * delta));

    tryTurn();
    const movement = directions[player.direction];
    const targetAngle = directionAngles[player.direction] + player.steering * 0.08;
    const angleDifference = ((targetAngle - player.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    player.angle += angleDifference * Math.min(1, delta * 10);
    const travel = player.speed * delta;
    if (player.axis === "horizontal") {
      const nextX = player.x + movement.x * travel;
      player.x = Math.max(52, Math.min(WIDTH - 52, nextX));
      if (player.x === 52 || player.x === WIDTH - 52) player.speed = 0;
    } else {
      const nextY = player.y + movement.y * travel;
      player.y = Math.max(52, Math.min(HEIGHT - 52, nextY));
      if (player.y === 52 || player.y === HEIGHT - 52) player.speed = 0;
    }

    const position = getPlayerPosition();
    const isColliding = ambulanceHitsTraffic(position);
    if (!isColliding) {
      collisionLatched = false;
    } else if (!collisionLatched) {
      collisionLatched = true;
      if (collisionCooldown === 0) {
        collisionCooldown = COLLISION_REPEAT_DELAY;
        collisionEffect = COLLISION_FEEDBACK_DURATION;
        collisionStatusTimer = COLLISION_STATUS_DURATION;
        remaining = Math.max(0, remaining - COLLISION_PENALTY_SECONDS);
        score -= COLLISION_SCORE_PENALTY;
        showToast(`COLLISION · −${COLLISION_PENALTY_SECONDS} SEC · −${COLLISION_SCORE_PENALTY} PTS`);
        playCollisionSound();
      }
    }

    updateEngineSound();
    updateHud();
    if (remaining <= 0) {
      remaining = 0;
      finish(false);
      return;
    }
    if (ambulanceReachedDestination(position)) finish(true);
  }

  function loop(now) {
    if (gameState !== GAME_STATES.PLAYING) return;
    const wallElapsed = Math.max((now - lastFrame) / 1000, 0);
    let elapsed = Math.min(wallElapsed, MAX_FRAME_DELTA);
    lastFrame = now;
    let simulatedElapsed = 0;
    while (elapsed > 0 && gameState === GAME_STATES.PLAYING) {
      const step = Math.min(elapsed, SIMULATION_STEP);
      if (!updateMissionClock(step)) break;
      update(step);
      elapsed -= step;
      simulatedElapsed += step;
    }
    if (gameState === GAME_STATES.PLAYING && wallElapsed > simulatedElapsed) {
      updateMissionClock(wallElapsed - simulatedElapsed);
    }
    draw(now);
    if (gameState === GAME_STATES.PLAYING) frameHandle = requestAnimationFrame(loop);
  }

  function setControl(control, isPressed) {
    if (isPressed && gameState !== GAME_STATES.PLAYING) return;
    controls[control] = isPressed;
    if (isPressed && (control === "left" || control === "right")) {
      player.turnRequest = control === "left" ? -1 : 1;
    }
  }

  function releaseTouchPointer(event) {
    const active = activeTouchPointers.get(event.pointerId);
    if (!active) return;
    activeTouchPointers.delete(event.pointerId);
    if (!Array.from(activeTouchPointers.values()).some((pointer) => pointer.control === active.control)) {
      setControl(active.control, false);
    }
    if (!Array.from(activeTouchPointers.values()).some((pointer) => pointer.button === active.button)) {
      active.button.classList.remove("is-active");
    }
    if (event.cancelable) event.preventDefault();
  }

  const keyControls = {
    ArrowUp: "accelerate", w: "accelerate", W: "accelerate",
    ArrowDown: "brake", s: "brake", S: "brake",
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right"
  };
  const touchControls = { up: "accelerate", down: "brake", left: "left", right: "right" };

  window.addEventListener("keydown", (event) => {
    const control = keyControls[event.key];
    if (!control || gameState !== GAME_STATES.PLAYING) return;
    event.preventDefault();
    if (event.repeat) return;
    setControl(control, true);
  });

  window.addEventListener("keyup", (event) => {
    const control = keyControls[event.key];
    if (!control) return;
    if (gameState === GAME_STATES.PLAYING) event.preventDefault();
    setControl(control, false);
  });

  window.addEventListener("blur", clearControls);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && gameState === GAME_STATES.PLAYING) pauseGame();
  });

  document.querySelectorAll(".touch-controls button").forEach((button) => {
    const control = touchControls[button.dataset.direction];
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      activeTouchPointers.set(event.pointerId, { control, button });
      setControl(control, true);
      button.classList.add("is-active");
      if (event.isTrusted && button.setPointerCapture) button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("pointerup", releaseTouchPointer);
    button.addEventListener("pointercancel", releaseTouchPointer);
    button.addEventListener("lostpointercapture", releaseTouchPointer);
  });
  window.addEventListener("pointerup", releaseTouchPointer);
  window.addEventListener("pointercancel", releaseTouchPointer);

  startButton.addEventListener("click", startGame);
  document.getElementById("start-selected").addEventListener("click", startGame);
  document.getElementById("instructions-play").addEventListener("click", startGame);
  document.getElementById("ready-start").addEventListener("click", beginMission);
  document.getElementById("ready-menu").addEventListener("click", exitToMainMenu);
  document.getElementById("resume-button").addEventListener("click", resumeGame);
  document.getElementById("pause-button").addEventListener("click", pauseGame);
  document.getElementById("restart-button").addEventListener("click", restartGame);
  document.getElementById("exit-to-menu").addEventListener("click", exitToMainMenu);
  document.getElementById("result-retry").addEventListener("click", restartGame);
  document.getElementById("final-play-again").addEventListener("click", playAgain);
  document.getElementById("final-main-menu").addEventListener("click", exitToMainMenu);
  nextLevelButton.addEventListener("click", loadNextLevel);
  document.getElementById("result-menu").addEventListener("click", exitToMainMenu);
  document.querySelectorAll("[data-open-screen]").forEach((button) => {
    button.addEventListener("click", () => {
      setGameState(GAME_STATES.MAIN_MENU, button.dataset.openScreen);
    });
  });
  document.querySelectorAll("[data-select-level]").forEach((button) => {
    button.addEventListener("click", () => setLevel(Number(button.dataset.selectLevel)));
  });
  soundToggle.addEventListener("click", () => {
    setSoundEnabled(!soundEnabled);
  });
  hudSoundToggle.addEventListener("click", () => {
    setSoundEnabled(!soundEnabled);
  });
  soundVolumeInput.addEventListener("input", () => {
    soundVolume = Number(soundVolumeInput.value) / 100;
    updateSoundControls();
    if (soundVolume === 0) stopGameAudio();
    else if (soundEnabled && gameState === GAME_STATES.PLAYING) startGameAudio();
  });
  window.addEventListener("resize", resizeCanvas);
  setGameState(GAME_STATES.MAIN_MENU);
  createCity();
  resizeCanvas();
  updateLevelMenu();
  updateSoundControls();
  updateHud();
})();