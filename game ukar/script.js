const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreText = document.getElementById("score");
const gameOverText = document.getElementById("gameOver");
const lagu = document.getElementById("lagu");

// SFX
let swordSFX = new Audio("sword-slice-2-393845.mp3");
let boomSFX = new Audio("explosion-sound-effect-425455.mp3");
let eatSFX = new Audio("eating-apple-81019.mp3");

let snake = [];
let head = { x: 300, y: 200 };
let dir = { x: 1, y: 0 };
let nextDir = { x: 1, y: 0 };
let food = { x: 400, y: 200 };
let score = 0;
let length = 8;
let speed = 1.5;
let gap = 6;
let running = false;

let sword = new Image();
sword.src = "sword.png";

let swordY = -200;
let showSword = false;

// Explosion particles (used for big explosion)
let particles = [];
let exploding = false;

// Small eat-particles (from apple)
let eatParticles = [];

// Head glow when eating
let headGlow = false;
let headGlowTimer = 0;

let snakeShake = false;
let shakeIntensity = 0;

window.onload = () => {
  lagu.play().catch(()=>{});
  startGame();
};

document.addEventListener("keydown", (e) => {
  if (!running) return;
  switch(e.key) {
    case "ArrowUp": if(dir.y === 0) nextDir = {x:0, y:-1}; break;
    case "ArrowDown": if(dir.y === 0) nextDir = {x:0, y:1}; break;
    case "ArrowLeft": if(dir.x === 0) nextDir = {x:-1, y:0}; break;
    case "ArrowRight": if(dir.x === 0) nextDir = {x:1, y:0}; break;
  }
  e.preventDefault();
});

function startGame() {
  head = { x: canvas.width/2, y:canvas.height/2 };
  dir = { x:1, y:0 };
  nextDir = { x:1, y:0 };
  food = randomFood();
  score = 0;
  length = 8;
  speed = 1.5;
  snake = [];
  for(let i=0;i<length*gap;i++) snake.push({x:head.x-i, y:head.y});
  
  particles = [];
  eatParticles = [];
  exploding = false;
  snakeShake = false;
  showSword = false;
  swordY = -200;
  headGlow = false;
  headGlowTimer = 0;
  
  scoreText.textContent = score;
  gameOverText.style.display = "none";
  running = true;
  
  lagu.currentTime = 0;
  lagu.play().catch(()=>{});
  
  requestAnimationFrame(loop);
}

function loop() {
  if(!running) return;
  
  // update headGlow timer (approx 60fps -> subtract ~16ms)
  if (headGlowTimer > 0) {
    headGlowTimer -= 16;
    if (headGlowTimer <= 0) {
      headGlowTimer = 0;
      headGlow = false;
    }
  }

  dir = nextDir;
  head = {x: head.x + dir.x*speed, y: head.y + dir.y*speed};
  snake.unshift({x: head.x, y: head.y});
  while(snake.length > length*gap) snake.pop();
  
  if(head.x<0||head.x>canvas.width||head.y<0||head.y>canvas.height) {
    gameOver(); return;
  }
  
  for(let i=gap*4;i<snake.length;i+=gap){
    const p = snake[i];
    if(Math.hypot(head.x-p.x, head.y-p.y)<8){
      gameOver(); return;
    }
  }
  
  // Makan apel
  if(Math.hypot(head.x-food.x, head.y-food.y)<12){
    score++;
    scoreText.textContent = score;
    length+=2;
    speed+=0.1;

    // play eat SFX and small eat effects
    try {
      eatSFX.currentTime = 0;
      eatSFX.play();
    } catch(e) {}

    // head glow 200ms
    headGlow = true;
    headGlowTimer = 200;

    // create small particles from apple
    createEatParticles(food.x, food.y);

    food = randomFood();
  }

  // update eatParticles
  for (let i = eatParticles.length - 1; i >= 0; i--) {
    const p = eatParticles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.08; // slight gravity
    p.a -= 0.03;
    p.s -= 0.06;
    if (p.a <= 0 || p.s <= 0) eatParticles.splice(i, 1);
  }

  draw();
  requestAnimationFrame(loop);
}

function draw(){
  let offsetX = 0, offsetY = 0;
  if(snakeShake){
    offsetX = (Math.random()-0.5) * shakeIntensity;
    offsetY = (Math.random()-0.5) * shakeIntensity;
  }

  // background stable (no offset)
  ctx.fillStyle = "#0a3d1c";
  ctx.fillRect(0,0,canvas.width,canvas.height);

  // 🍎 GAMBAR APEL — TIDAK GETAR
  const fg = ctx.createRadialGradient(food.x, food.y, 0, food.x, food.y, 12);
  fg.addColorStop(0, "#FF6B6B");
  fg.addColorStop(1, "#CC0000");

  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(food.x, food.y, 12, 0, Math.PI * 2);
  ctx.fill();

  // daun apel tetap
  ctx.fillStyle = "#32CD32";
  ctx.beginPath();
  ctx.ellipse(food.x + 3, food.y - 16, 4, 3, Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();

  // batang apel
  ctx.strokeStyle = "#8B4513";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(food.x, food.y - 12);
  ctx.lineTo(food.x, food.y - 18);
  ctx.stroke();

  // draw small eat particles (they originate from apple and are independent of shake)
  eatParticles.forEach(p=>{
    const eg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s);
    eg.addColorStop(0, `rgba(${p.r},${p.g},${p.b},${p.a})`);
    eg.addColorStop(1, `rgba(${p.r},${p.g},${p.b},0)`);
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(p.s, 1), 0, Math.PI*2);
    ctx.fill();
  });

  // 🐍 Ular — Ikut Getar (use offset)
  if(!exploding){
    for(let i=0;i<snake.length;i+=gap){
      const p = snake[i];
      const t = i/snake.length;
      ctx.beginPath();
      const bg = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,14);
      bg.addColorStop(0,"rgba(255,215,80,1)");
      bg.addColorStop(1,"rgba(145,85,20,1)");
      ctx.fillStyle = bg;
      ctx.arc(p.x+offsetX,p.y+offsetY,14-(t*8),0,Math.PI*2);
      ctx.fill();
      ctx.strokeStyle="#654321";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Kepala naga (with optional glow from eating)
  ctx.save();
  if (headGlow) {
    ctx.shadowColor="rgba(255,230,120,0.95)";
    ctx.shadowBlur = 30;
  } else {
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle="rgba(255,240,100,1)";
  ctx.beginPath();
  ctx.arc(head.x+offsetX, head.y+offsetY, 12, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  // ⚔️ Pedang ikut getar
  if(showSword){
    ctx.drawImage(sword, head.x-32+offsetX, swordY+offsetY, 64,128);
  }

  // 💥 Explosion (big) - ikut offset
  if(exploding){
    particles.forEach(p=>{
      let g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.s);
      g.addColorStop(0,`rgba(255,255,0,${p.a})`);
      g.addColorStop(1,`rgba(255,0,0,0)`);
      ctx.fillStyle=g;
      ctx.beginPath();
      ctx.arc(p.x+offsetX,p.y+offsetY,p.s,0,Math.PI*2);
      ctx.fill();
    });
  }
}

// create small eat particles at (x,y)
function createEatParticles(x, y) {
  const count = 12;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 2;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed * 0.6 - 1.0; // slight upward bias
    // color mostly yellow/red/orange tiny bits
    const colors = [
      [255,200,60], // gold
      [255,120,80], // red-orange
      [220,40,40],  // red
      [255,180,80]  // light gold
    ];
    const c = colors[Math.floor(Math.random()*colors.length)];
    eatParticles.push({
      x: x,
      y: y,
      vx: vx,
      vy: vy,
      s: 4 + Math.random()*3,
      a: 0.9 + Math.random()*0.1,
      r: c[0],
      g: c[1],
      b: c[2]
    });
  }
}

function gameOver(){
  running=false;
  showSword=true;
  swordY=-150;
  gameOverText.style.display="block";
  animateSword();
}

// ✅ Tusukan → Jeda Getar 1 detik → BOOM
function animateSword(){
  if(swordY < head.y-30){
    swordY+=16;
    draw();
    requestAnimationFrame(animateSword);
  } else {
    // saat tusuk: stop music, play sword slice
    lagu.pause();
    swordSFX.currentTime=0;
    swordSFX.play();

    // Jeda 1 detik dengan getar meningkat -> lalu explosion
    setTimeout(startDeathShake, 1000);
  }
}

function startDeathShake(){
  snakeShake=true;
  let duration = 1000;
  let elapsed = 0;

  function shake(){
    if(elapsed < duration){
      const progress = elapsed / duration;
      // increase intensity over time (felt)
      shakeIntensity = 3 + progress * 15;
      elapsed+=16;
      draw();
      requestAnimationFrame(shake);
    } else {
      snakeShake=false;
      triggerExplosion();
    }
  }
  shake();
}

function triggerExplosion(){
  exploding=true;
  boomSFX.currentTime=0;
  boomSFX.play();

  // create big particles from snake body
  particles = [];
  for(let i=0;i<snake.length;i+=Math.max(1,Math.floor(gap/2))){
    const s = snake[i];
    for(let j=0;j<6;j++){
      particles.push({
        x:s.x,
        y:s.y,
        vx:(Math.random()-0.5)*18,
        vy:(Math.random()-0.5)*18,
        s:Math.random()*10+6,
        a:1
      });
    }
  }

  animateExplosion();
}

function animateExplosion(){
  // update explosion particle motion & decay (we do it here to keep draw simpler)
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.25; // gravity
    p.a -= 0.02;
    p.s -= 0.08;
    if (p.a <= 0 || p.s <= 0) particles.splice(i, 1);
  }

  draw();
  if(particles.length>0){
    requestAnimationFrame(animateExplosion);
  }
}

function randomFood(){
  const m = 20;
  return {
    x:Math.random()*(canvas.width-m*2)+m,
    y:Math.random()*(canvas.height-m*2)+m
  }
}

function restartGame(){ startGame(); }
function toggleMusic(){ lagu.paused ? lagu.play() : lagu.pause(); }
