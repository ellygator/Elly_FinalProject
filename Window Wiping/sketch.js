/* Window Wiping by Elly
 */

let camera;
let prevImg;
let currImg;
let diffImg;

let threshold = 0.12;
let clothImg;
let foamImg;
let dirtLayer;
let grid;

let camW = 1000;
let camH = 700;
let scaleFactor = 8;

// motion
let readyForMotion = false;
let startFrame = 0;
let warmupFrames = 60;
let minMotionPoints = 8;
let maxMotionPoints = 300;

function preload() {
  clothImg = loadImage('cloth.png');
  foamImg = loadImage('foam.png');
}

function setup() {
  createCanvas(camW, camH);
  pixelDensity(1);

  camera = createCapture(VIDEO, { flipped: true });
  camera.size(camW, camH);
  camera.hide();

  grid = new Grid();

  dirtLayer = createGraphics(camW, camH);
  makeDirtyLayer();

  currImg = createImage(camW / scaleFactor, camH / scaleFactor);
  prevImg = createImage(camW / scaleFactor, camH / scaleFactor);
  diffImg = createImage(camW / scaleFactor, camH / scaleFactor);

  startFrame = frameCount;
}

function draw() {
  background(0);
  image(camera, 0, 0, camW, camH);

  let smallW = currImg.width;
  let smallH = currImg.height;

  currImg.copy(camera, 0, 0, camera.width, camera.height, 0, 0, smallW, smallH);
  currImg.filter(GRAY);
  currImg.filter(BLUR, 1);
  currImg.loadPixels();

 
  if (frameCount - startFrame < warmupFrames) {
    prevImg.copy(currImg, 0, 0, smallW, smallH, 0, 0, smallW, smallH);
    image(dirtLayer, 0, 0);
    drawGlassReflection();
    drawWindowFrame();
    return;
  }

  if (!readyForMotion) {
    prevImg.copy(currImg, 0, 0, smallW, smallH, 0, 0, smallW, smallH);
    readyForMotion = true;
    image(dirtLayer, 0, 0);
    drawGlassReflection();
    drawWindowFrame();
    return;
  }

  let motionPoints = [];

  prevImg.loadPixels();
  diffImg.loadPixels();

  for (let y = 0; y < smallH; y++) {
    for (let x = 0; x < smallW; x++) {
      let index = (x + y * smallW) * 4;

      let currVal = currImg.pixels[index];
      let prevVal = prevImg.pixels[index];
      let d = abs(currVal - prevVal);

      let v = d > threshold * 255 ? 255 : 0;

      if (v === 255) {
        let screenX = map(x, 0, smallW, 0, camW);
        let screenY = map(y, 0, smallH, 0, camH);

        if (x % 2 === 0 && y % 2 === 0) {
          motionPoints.push({ x: screenX, y: screenY });
        }
      }
    }
  }

  if (motionPoints.length > minMotionPoints && motionPoints.length < maxMotionPoints) {
    dirtLayer.erase();

    for (let i = 0; i < motionPoints.length; i += 6) {
      let p = motionPoints[i];

      dirtLayer.ellipse(p.x, p.y, 140, 140);
      grid.addFoam(p.x, p.y);
    }

    dirtLayer.noErase();
  }

  prevImg.copy(currImg, 0, 0, smallW, smallH, 0, 0, smallW, smallH);

  image(dirtLayer, 0, 0);

  grid.update();
  grid.draw();

  dirtLayer.noStroke();
  dirtLayer.fill(50, 5);
  dirtLayer.rect(0, 0, camW, camH);

  drawGlassReflection();
  drawWindowFrame();
}

function makeDirtyLayer() {
  dirtLayer.clear();
  dirtLayer.background(70, 180);

  dirtLayer.noStroke();

  for (let i = 0; i < 8000; i++) {
    dirtLayer.fill(random(120, 180), random(20, 60));
    dirtLayer.circle(random(camW), random(camH), random(1, 4));
  }

  for (let i = 0; i < 80; i++) {
    dirtLayer.fill(100, 30);
    dirtLayer.ellipse(
      random(camW),
      random(camH),
      random(30, 100),
      random(20, 60)
    );
  }
}

class Grid {
  constructor() {
    this.points = [];
    this.maxPoints = 180;
  }

  addFoam(x, y) {
    this.points.push({
      x: x,
      y: y,
      life: 255,
      size: random(80, 140)
    });

    if (this.points.length > this.maxPoints) {
      this.points.shift();
    }
  }

  update() {
    for (let i = this.points.length - 1; i >= 0; i--) {
      this.points[i].life -= 10;

      if (this.points[i].life <= 0) {
        this.points.splice(i, 1);
      }
    }
  }

  draw() {
    push();
    imageMode(CENTER);

    for (let p of this.points) {
      // cloth
      tint(255, p.life);
      image(clothImg, p.x, p.y, p.size, p.size);

      // foam
      tint(255, p.life * 0.7);
      image(foamImg, p.x, p.y, p.size * 0.6, p.size * 0.6);
    }

    noTint();
    pop();
  }
}

// window

function drawGlassReflection() {
  push();
  noStroke();
  fill(255, 25);
  quad(100, 0, 250, 0, camW - 250, camH, camW - 350, camH);
  pop();
}

function drawWindowFrame() {
  push();

  noFill();
  stroke(60, 40, 20, 120);
  strokeWeight(40);
  rect(0, 0, camW, camH);

  stroke(140, 95, 50);
  strokeWeight(28);
  rect(0, 0, camW, camH);

  stroke(140, 95, 50);
  strokeWeight(16);
  line(camW / 2, 0, camW / 2, camH);
  line(0, camH / 2, camW, camH / 2);

  pop();
}