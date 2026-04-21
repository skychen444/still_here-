/*
Interactive single-screen work about attention capture, variable reward,
and repeated clicking.

JSON stores:
- rarity categories
- per-image word pools
- interruption texts
- empty-state texts

Images are manually preloaded for stability in p5 Web Editor.
*/

let data;
let images = [];

let commonPool = [];
let rarePool = [];
let ultraRarePool = [];

let currentItem = null;
let currentMode = "common"; // common / rare / ultraRare / empty1 / empty2 / empty3 / interruption

let clickCount = 0;

// Interaction timing
let lastInteractionTime = 0;
let currentCooldown = 260;
let holdUntil = 0;

// Scheduled rarity
let nextRareAt = 30;
let nextUltraRareAt = 80;

// Interruption sequence
let interruptionIndex = 0;
let interruptionFullText = "";
let interruptionVisibleText = "";
let interruptionStartTime = 0;
let interruptionCharInterval = 55;
let interruptionHoldAfterFinish = 900;
let interruptionCooldown = 0;

// Display frame
let frameW, frameH;

// Image display parameters
let viewState = {
  cropX: 0,
  cropY: 0,
  cropW: 0,
  cropH: 0,
  zoom: 1,
  darkAlpha: 0,
  brightAlpha: 0,
  offsetX: 0,
  offsetY: 0,
  borderAlpha: 70,
  borderWeight: 1.5
};

// Fragment text shown in the upper-left area
let fragmentWord = "";
let fragmentTimer = 0;
let fragmentDuration = 100;

// Text used by empty states
let emptyText = "";

// Short-term memory for repetition control
let lastCommonIndex = -1;
let recentRareIndices = [];
let recentUltraRareIndices = [];

// Basic app status
let appReady = false;
let appMessage = "loading...";
let hasEnteredFullscreen = false;
let recentCommonIndices = [];

// ---------- PRELOAD ----------
function preload() {
  data = loadJSON("data.json");

  // Manual preloading keeps the browser version more stable.
  images[0] = loadImage("img01.JPG");
  images[1] = loadImage("img02.JPG");
  images[2] = loadImage("img03.JPG");
  images[3] = loadImage("img04.JPG");
  images[4] = loadImage("img05.JPG");
  images[5] = loadImage("img06.JPG");
  images[6] = loadImage("img07.JPG");
  images[7] = loadImage("img08.JPG");
  images[8] = loadImage("img09.JPG");
  images[9] = loadImage("img10.JPG");
  images[10] = loadImage("img11.JPG");
  images[11] = loadImage("img12.JPG");
  images[12] = loadImage("img13.JPG");
  images[13] = loadImage("img14.JPG");
  images[14] = loadImage("img15.JPG");
  images[15] = loadImage("img16.JPG");
  images[16] = loadImage("img17.JPG");
  images[17] = loadImage("img18.JPG");
  images[18] = loadImage("img19.JPG");
  images[19] = loadImage("img20.JPG");
  images[20] = loadImage("img21.JPG");
  images[21] = loadImage("img22.JPG");
}

// ---------- SETUP ----------
function setup() {
  createCanvas(windowWidth, windowHeight);
  imageMode(CENTER);
  rectMode(CENTER);
  textAlign(CENTER, CENTER);

  frameW = width * 0.68;
  frameH = height * 0.72;

  if (!data || !Array.isArray(data.images) || data.images.length === 0) {
    appMessage = "data.json missing or empty";
    return;
  }

  buildPools();

  if (commonPool.length === 0 && rarePool.length === 0 && ultraRarePool.length === 0) {
    appMessage = "no valid image entries";
    return;
  }

  appReady = true;
  chooseNextState(true);
}

function buildPools() {
  commonPool = [];
  rarePool = [];
  ultraRarePool = [];

  let count = min(data.images.length, images.length);

  // Each JSON entry is paired with an image of the same index.
  for (let i = 0; i < count; i++) {
    if (!images[i]) continue;

    let item = {
      index: i,
      img: images[i],
      meta: data.images[i]
    };

    if (item.meta.rarity === "ultraRare") ultraRarePool.push(item);
    else if (item.meta.rarity === "rare") rarePool.push(item);
    else commonPool.push(item);
  }
}

// ---------- DRAW ----------
function draw() {
  background(0);

  if (!appReady) {
    drawStatusScreen();
    return;
  }

  if (currentMode === "interruption") {
    drawInterruptionScreen();
    drawTopInfo();
    return;
  }

  if (
    currentMode === "empty1" ||
    currentMode === "empty2" ||
    currentMode === "empty3"
  ) {
    drawEmptyScreen();
    drawTopInfo();
    return;
  }

  drawCurrentImage();
  drawFrame();
  drawFragmentWord();
  drawTopInfo();
  drawHint();
}

// ---------- INTERACTION ----------
function mousePressed() {
  if (!hasEnteredFullscreen) {
  fullscreen(true);
  hasEnteredFullscreen = true;
}
  
  if (!appReady) return;
  if (millis() < holdUntil) return;
  if (currentMode === "interruption") return;

  clickCount++;

  // Rapid clicking increases the likelihood of absence or loss.
  if (millis() - lastInteractionTime < currentCooldown) {
  let r = random();

  if (r < 0.15) setEmpty1();
  else if (r < 0.28) setEmpty2();
  else if (r < 0.38) setEmpty3();
  else setCommon();

  lastInteractionTime = millis();
  return;
}

  lastInteractionTime = millis();
  chooseNextState(false);
}

// ---------- STATE FLOW ----------
function chooseNextState(isFirst = false) {
  clearTextLayers();

  if (interruptionCooldown > 0) interruptionCooldown--;

  if (isFirst) {
    setCommon();
    return;
  }

  // Interruption texts appear sequentially rather than randomly.
  if (shouldTriggerInterruption()) {
    setInterruption();
    return;
  }

  // Rare and ultra-rare events are scheduled across total clicks.
  if (clickCount >= nextUltraRareAt && ultraRarePool.length > 0) {
    setUltraRare();
    nextUltraRareAt += 80;
    return;
  }

  if (clickCount >= nextRareAt && rarePool.length > 0) {
    setRare();
    nextRareAt += 40;
    return;
  }

  // Most states remain common; absence still appears intermittently.
  let r = random();

  if (r < 0.05) setEmpty1();
  else if (r < 0.10) setEmpty2();
  else if (r < 0.14) setEmpty3();
  else setCommon();
}

function shouldTriggerInterruption() {
  if (!Array.isArray(data.interruptionTexts) || data.interruptionTexts.length === 0) return false;
  if (interruptionCooldown > 0) return false;
  if (interruptionIndex >= data.interruptionTexts.length) return false;

  // Interruption becomes slightly more likely over time.
  let chance = 0;
  if (clickCount >= 18 && clickCount < 40) chance = 0.07;
  else if (clickCount >= 40 && clickCount < 80) chance = 0.11;
  else if (clickCount >= 80) chance = 0.15;

  return random() < chance;
}

// ---------- PICK HELPERS ----------
function pickCommon() {
  if (commonPool.length === 0) return fallbackPick();

  let candidates = commonPool.filter(
    item => !recentCommonIndices.includes(item.index)
  );

  if (candidates.length === 0) {
    candidates = commonPool;
    recentCommonIndices = [];
  }

  let chosen = random(candidates);

  if (chosen) {
    recentCommonIndices.push(chosen.index);
    while (recentCommonIndices.length > 4) {
      recentCommonIndices.shift();
    }
    lastCommonIndex = chosen.index;
  }

  return chosen;
}

function pickRare() {
  if (rarePool.length === 0) return fallbackPick();

  // Keep rare images from repeating too quickly.
  let candidates = rarePool.filter(item => !recentRareIndices.includes(item.index));
  if (candidates.length === 0) {
    candidates = rarePool;
    recentRareIndices = [];
  }

  let chosen = random(candidates);
  if (chosen) {
    recentRareIndices.push(chosen.index);
    while (recentRareIndices.length > 2) recentRareIndices.shift();
  }
  return chosen;
}

function pickUltraRare() {
  if (ultraRarePool.length === 0) return fallbackPick();

  let candidates = ultraRarePool.filter(item => !recentUltraRareIndices.includes(item.index));
  if (candidates.length === 0) {
    candidates = ultraRarePool;
    recentUltraRareIndices = [];
  }

  let chosen = random(candidates);
  if (chosen) {
    recentUltraRareIndices.push(chosen.index);
    while (recentUltraRareIndices.length > 1) recentUltraRareIndices.shift();
  }
  return chosen;
}

function fallbackPick() {
  let merged = [...commonPool, ...rarePool, ...ultraRarePool];
  if (merged.length === 0) return null;
  return random(merged);
}

// ---------- TEXT HELPERS ----------
function clearTextLayers() {
  fragmentWord = "";
  fragmentTimer = 0;
  emptyText = "";
}

function randomLabelFrom(item) {
  if (!item || !item.meta) return "";
  let pool = item.meta.labelPool;
  if (!Array.isArray(pool) || pool.length === 0) return "";
  return random(pool);
}

function maybeShowCommonFragment() {
  if (!currentItem) return;

  // Common images may reveal a brief textual fragment.
  let chance = 0.10;
  if (clickCount > 15) chance = 0.14;
  if (clickCount > 40) chance = 0.18;

  if (random() < chance) {
    let w = randomLabelFrom(currentItem);
    if (w !== "") {
      fragmentWord = w;
      fragmentTimer = fragmentDuration;
    }
  }
}

function forceRareFragment() {
  // Rare states always include a word fragment.
  let w = randomLabelFrom(currentItem);
  if (w !== "") {
    fragmentWord = w;
    fragmentTimer = fragmentDuration + 20;
  }
}

function randomEmptyOops() {
  if (Array.isArray(data.emptyOops) && data.emptyOops.length > 0) return random(data.emptyOops);
  return "oops";
}

function randomEmptyWord() {
  if (Array.isArray(data.emptyWords) && data.emptyWords.length > 0) return random(data.emptyWords);
  return "void";
}

// ---------- VIEW HELPERS ----------
function resetViewState() {
  viewState.cropX = 0;
  viewState.cropY = 0;
  viewState.cropW = 0;
  viewState.cropH = 0;
  viewState.zoom = 1;
  viewState.darkAlpha = 0;
  viewState.brightAlpha = 0;
  viewState.offsetX = 0;
  viewState.offsetY = 0;
  viewState.borderAlpha = 70;
  viewState.borderWeight = 1.5;

  currentCooldown = 260;
}

function cropStrength() {
  if (clickCount <= 15) return 0.10;
  if (clickCount <= 40) return 0.26;
  return 0.42;
}

// ---------- MODE SETTERS ----------
function setCommon() {
  resetViewState();
  currentMode = "common";
  currentItem = pickCommon();

  if (!currentItem || !currentItem.img) return;

  let imgW = currentItem.img.width;
  let imgH = currentItem.img.height;

  // Common images are fragmented through unstable partial views.
  let modeRoll = random();

  // Near-full but unsettled
  if (modeRoll < 0.25) {
    let mX = imgW * random(0.05, 0.14);
    let mY = imgH * random(0.05, 0.14);

    viewState.cropX = mX;
    viewState.cropY = mY;
    viewState.cropW = imgW - mX * 2;
    viewState.cropH = imgH - mY * 2;

    viewState.zoom = random(1.04, 1.12);
  }

  // Half view
  else if (modeRoll < 0.50) {
    let horizontal = random() < 0.5;

    if (horizontal) {
      viewState.cropW = imgW / 2;
      viewState.cropH = imgH;
      viewState.cropX = random() < 0.5 ? 0 : imgW / 2;
      viewState.cropY = 0;
    } else {
      viewState.cropW = imgW;
      viewState.cropH = imgH / 2;
      viewState.cropX = 0;
      viewState.cropY = random() < 0.5 ? 0 : imgH / 2;
    }

    viewState.zoom = random(1.10, 1.22);
  }

  // One-third slice
  else if (modeRoll < 0.72) {
    let vertical = random() < 0.5;

    if (vertical) {
      let thirdW = imgW / 3;
      let slot = floor(random(3));
      viewState.cropW = thirdW;
      viewState.cropH = imgH;
      viewState.cropX = thirdW * slot;
      viewState.cropY = 0;
    } else {
      let thirdH = imgH / 3;
      let slot = floor(random(3));
      viewState.cropW = imgW;
      viewState.cropH = thirdH;
      viewState.cropX = 0;
      viewState.cropY = thirdH * slot;
    }

    viewState.zoom = random(1.16, 1.30);
  }

  // Quarter view
  else if (modeRoll < 0.90) {
    let halfW = imgW / 2;
    let halfH = imgH / 2;
    let col = floor(random(2));
    let row = floor(random(2));

    viewState.cropW = halfW;
    viewState.cropH = halfH;
    viewState.cropX = halfW * col;
    viewState.cropY = halfH * row;

    viewState.zoom = random(1.22, 1.38);
  }

  // Aggressive zoom crop
  else {
    let cropW = imgW * random(0.28, 0.42);
    let cropH = imgH * random(0.28, 0.42);

    viewState.cropW = cropW;
    viewState.cropH = cropH;
    viewState.cropX = random(0, imgW - cropW);
    viewState.cropY = random(0, imgH - cropH);

    viewState.zoom = random(1.30, 1.55);
  }

  viewState.darkAlpha = random(18, 70);
  viewState.brightAlpha = random(0, 10);
  viewState.offsetX = random(-24, 24);
  viewState.offsetY = random(-24, 24);
  viewState.borderAlpha = random(55, 90);
  viewState.borderWeight = random(1.2, 2.2);

  maybeShowCommonFragment();
}

function setRare() {
  resetViewState();
  currentMode = "rare";
  currentItem = pickRare();

  if (!currentItem || !currentItem.img) return;

  let imgW = currentItem.img.width;
  let imgH = currentItem.img.height;

  // Rare states restore a full image view.
  viewState.cropX = 0;
  viewState.cropY = 0;
  viewState.cropW = imgW;
  viewState.cropH = imgH;

  viewState.zoom = 1.0;
  viewState.darkAlpha = 0;
  viewState.brightAlpha = 14;
  viewState.offsetX = 0;
  viewState.offsetY = 0;
  viewState.borderAlpha = 255;
  viewState.borderWeight = 3.2;

  forceRareFragment();

  currentCooldown = 1450;
  holdUntil = millis() + 1250;
}

function setUltraRare() {
  resetViewState();
  currentMode = "ultraRare";
  currentItem = pickUltraRare();

  if (!currentItem || !currentItem.img) return;

  let imgW = currentItem.img.width;
  let imgH = currentItem.img.height;

  // Ultra-rare states remain untransformed.
  viewState.cropX = 0;
  viewState.cropY = 0;
  viewState.cropW = imgW;
  viewState.cropH = imgH;

  viewState.zoom = 1.0;
  viewState.darkAlpha = 0;
  viewState.brightAlpha = 20;
  viewState.offsetX = 0;
  viewState.offsetY = 0;
  viewState.borderAlpha = 255;
  viewState.borderWeight = 5;

  forceRareFragment();

  currentCooldown = 1900;
  holdUntil = millis() + 1700;
}

function setInterruption() {
  resetViewState();
  currentMode = "interruption";
  currentItem = null;

  interruptionFullText = data.interruptionTexts[interruptionIndex];
  interruptionVisibleText = "";
  interruptionStartTime = millis();

  interruptionIndex++;
  interruptionCooldown = 24;

  currentCooldown = 2200;
  holdUntil = millis() + 2200;
}

function setEmpty1() {
  resetViewState();
  currentMode = "empty1";
  currentItem = null;
  emptyText = randomEmptyOops();
  holdUntil = millis() + 1000;
}

function setEmpty2() {
  resetViewState();
  currentMode = "empty2";
  currentItem = null;
  emptyText = randomEmptyWord();
  holdUntil = millis() + 1000;
}

function setEmpty3() {
  resetViewState();
  currentMode = "empty3";
  currentItem = null;
  emptyText = "";
  holdUntil = millis() + 1000;
}

// ---------- DRAW HELPERS ----------
function drawCurrentImage() {
  if (!currentItem || !currentItem.img) return;

  push();
  translate(width / 2 + viewState.offsetX, height / 2 + viewState.offsetY);

  let sourceAspect = viewState.cropW / viewState.cropH;
  let frameAspect = frameW / frameH;
  let drawW, drawH;

  if (sourceAspect > frameAspect) {
    drawW = frameW * viewState.zoom;
    drawH = drawW / sourceAspect;
  } else {
    drawH = frameH * viewState.zoom;
    drawW = drawH * sourceAspect;
  }

  image(
    currentItem.img,
    0,
    0,
    drawW,
    drawH,
    viewState.cropX,
    viewState.cropY,
    viewState.cropW,
    viewState.cropH
  );

  if (viewState.brightAlpha > 0) {
    noStroke();
    fill(255, viewState.brightAlpha);
    rect(0, 0, drawW, drawH);
  }

  if (viewState.darkAlpha > 0) {
    noStroke();
    fill(0, viewState.darkAlpha);
    rect(0, 0, drawW, drawH);
  }

  pop();
}

function drawFrame() {
  push();
  translate(width / 2, height / 2);

  noFill();
  stroke(255, viewState.borderAlpha);
  strokeWeight(viewState.borderWeight);
  rect(0, 0, frameW, frameH);

  if (currentMode === "rare") {
    noFill();
    stroke(255, 55);
    strokeWeight(8);
    rect(0, 0, frameW + 10, frameH + 10);
  }

  if (currentMode === "ultraRare") {
    noFill();
    stroke(255, 80);
    strokeWeight(12);
    rect(0, 0, frameW + 16, frameH + 16);
  }

  pop();
}

function drawInterruptionScreen() {
  background(0);

  let elapsed = millis() - interruptionStartTime;
  let visibleCount = floor(elapsed / interruptionCharInterval);
  visibleCount = constrain(visibleCount, 0, interruptionFullText.length);

  interruptionVisibleText = interruptionFullText.substring(0, visibleCount);

  fill(255);
  noStroke();
  textSize(30);
  text(interruptionVisibleText, width / 2, height / 2);

  let fullyTyped = visibleCount >= interruptionFullText.length;
  let totalTypingTime = interruptionFullText.length * interruptionCharInterval;

  if (fullyTyped && elapsed > totalTypingTime + interruptionHoldAfterFinish) {
    chooseNextState(false);
  }
}

function drawEmptyScreen() {
  background(0);

  if (emptyText !== "") {
    fill(255, 220);
    noStroke();
    textSize(32);
    text(emptyText, width / 2, height / 2);
  }
}

function drawHint() {
  if (clickCount === 0) {
    fill(255, 90);
    noStroke();
    textSize(18);
    text("click to begin", width / 2, height - 34);
  }
}

function drawFragmentWord() {
  if (fragmentTimer <= 0) return;

  let alpha = map(fragmentTimer, 0, fragmentDuration, 0, 210);
  alpha = constrain(alpha, 0, 210);

  fill(255, alpha);
  noStroke();
  textSize(20);

  let x = width / 2 - frameW * 0.36;
  let y = height / 2 - frameH * 0.36;
  text(fragmentWord, x, y);

  fragmentTimer--;
}

function drawTopInfo() {
  fill(255, 120);
  noStroke();
  textSize(14);
  text("total click: " + clickCount, width - 90, 26);
}

function drawStatusScreen() {
  background(0);
  fill(255);
  noStroke();
  textSize(24);
  text("error", width / 2, height / 2 - 20);
  textSize(16);
  text(appMessage, width / 2, height / 2 + 16);
}

// ---------- RESIZE ----------
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  frameW = width * 0.68;
  frameH = height * 0.72;
} 
function keyPressed() {
  if (key === 'f' || key === 'F') {
    let fs = fullscreen();
    fullscreen(!fs);
  }
}