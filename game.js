(() => {
  const canvas = document.getElementById('screen');
  const ctx = canvas.getContext('2d');
  const ecgCanvas = document.getElementById('ecg-canvas');
  const ecgCtx = ecgCanvas.getContext('2d');

  const W = canvas.width;
  const H = canvas.height;
  const HALF_H = H / 2;

  const hpVal = document.getElementById('hp-val');
  const ammoVal = document.getElementById('ammo-val');
  const killsVal = document.getElementById('kills-val');
  const radioEl = document.getElementById('radio-indicator');
  const statusEl = document.getElementById('status-msg');
  const damageFlash = document.getElementById('damage-flash');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayDesc = document.getElementById('overlay-desc');
  const startBtn = document.getElementById('start-btn');

  const audio = new HorrorAudio();
  const wallTextures = createWallTextures();

  let gameRunning = false;
  let lastTime = 0;
  let ecgPhase = 0;
  let muzzleFlash = 0;
  let weaponBob = 0;
  let weaponRecoil = 0;
  let flashlightOn = true;

  const keys = {};
  const player = {
    x: 1.5,
    y: 1.5,
    dirX: 1,
    dirY: 0,
    planeX: 0,
    planeY: 0.66,
    hp: 100,
    ammo: 12,
    reserve: 36,
    kills: 0,
    reloadTimer: 0
  };

  let enemies = [];

  function resetGame() {
    player.x = 1.5;
    player.y = 1.5;
    player.dirX = 1;
    player.dirY = 0;
    player.planeX = 0;
    player.planeY = 0.66;
    player.hp = 100;
    player.ammo = 12;
    player.reserve = 36;
    player.kills = 0;
    player.reloadTimer = 0;
    flashlightOn = true;
    enemies = INITIAL_ENEMIES.map(e => ({ ...e }));
    updateHUD();
  }

  function updateHUD() {
    hpVal.textContent = Math.max(0, Math.ceil(player.hp));
    ammoVal.textContent = `${player.ammo} / ${player.reserve}`;
    killsVal.textContent = player.kills;
  }

  function rotatePlayer(angle) {
    const oldDirX = player.dirX;
    player.dirX = player.dirX * Math.cos(angle) - player.dirY * Math.sin(angle);
    player.dirY = oldDirX * Math.sin(angle) + player.dirY * Math.cos(angle);
    const oldPlaneX = player.planeX;
    player.planeX = player.planeX * Math.cos(angle) - player.planeY * Math.sin(angle);
    player.planeY = oldPlaneX * Math.sin(angle) + player.planeY * Math.cos(angle);
  }

  function isWalkable(x, y) {
    const mx = Math.floor(x);
    const my = Math.floor(y);
    if (mx < 0 || my < 0 || mx >= MAP_SIZE || my >= MAP_SIZE) return false;
    return WORLD_MAP[my][mx] === 0;
  }

  function shoot() {
    if (!gameRunning || player.reloadTimer > 0) return;
    if (player.ammo <= 0) {
      statusEl.textContent = 'PRESS [R] TO RELOAD';
      return;
    }

    player.ammo--;
    muzzleFlash = 0.08;
    weaponRecoil = 10;
    audio.playGunshot();
    updateHUD();

    // 射線檢測是否命中前方殭屍
    let bestTarget = null;
    let bestDist = 999;

    for (const e of enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const dist = Math.hypot(dx, dy);
      const invDet = 1.0 / (player.planeX * player.dirY - player.dirX * player.planeY);
      const transformX = invDet * (player.dirY * dx - player.dirX * dy);
      const transformY = invDet * (-player.planeY * dx + player.planeX * dy);

      if (transformY > 0.2 && transformY < bestDist) {
        const screenX = Math.abs(transformX / transformY);
        if (screenX < 0.24) {
          bestDist = transformY;
          bestTarget = e;
        }
      }
    }

    if (bestTarget) {
      bestTarget.hp--;
      bestTarget.hurtTimer = 0.16;
      audio.playZombieHit();
      if (bestTarget.hp <= 0) {
        player.kills++;
        player.reserve += 6;
        statusEl.textContent = 'TARGET DOWN (+6 AMMO)';
        updateHUD();
        if (player.kills >= enemies.length) {
          endGame(true);
        }
      }
    }
  }

  function reload() {
    if (!gameRunning || player.reloadTimer > 0 || player.ammo >= 12 || player.reserve <= 0) return;
    player.reloadTimer = 0.9;
    statusEl.textContent = 'RELOADING...';
    audio.playReload();
  }

  function endGame(win) {
    gameRunning = false;
    document.exitPointerLock?.();
    overlay.classList.remove('hidden');
    if (win) {
      overlayTitle.textContent = '逃出生天';
      overlayDesc.innerHTML = '你清除了診療棟內所有的感染者。<br>收音機恢復了寂靜……暫時的。';
      startBtn.textContent = '再次挑戰';
    } else {
      overlayTitle.textContent = '已失聯';
      overlayDesc.innerHTML = '你的生命徵象已停止。<br>黑暗中的低語吞沒了這條走廊。';
      startBtn.textContent = '重新開始';
    }
  }

  function drawECG(dt) {
    ecgPhase += dt * (player.hp < 40 ? 90 : 50);
    ecgCtx.fillStyle = '#0d1208';
    ecgCtx.fillRect(0, 0, ecgCanvas.width, ecgCanvas.height);

    ecgCtx.strokeStyle = player.hp > 60 ? '#9ab858' : (player.hp > 30 ? '#c8a832' : '#d64535');
    ecgCtx.lineWidth = 2;
    ecgCtx.beginPath();
    for (let x = 0; x < ecgCanvas.width; x++) {
      const p = ((x + ecgPhase) % 45);
      let y = 18;
      if (p > 10 && p < 14) y = 18 - (p - 10) * 3;
      else if (p >= 14 && p < 18) y = 6 + (p - 14) * 6;
      else if (p >= 18 && p < 22) y = 30 - (p - 18) * 3;
      if (x === 0) ecgCtx.moveTo(x, y);
      else ecgCtx.lineTo(x, y);
    }
    ecgCtx.stroke();
  }

  function update(dt) {
    if (player.reloadTimer > 0) {
      player.reloadTimer -= dt;
      if (player.reloadTimer <= 0) {
        const needed = 12 - player.ammo;
        const load = Math.min(needed, player.reserve);
        player.ammo += load;
        player.reserve -= load;
        statusEl.textContent = 'WEAPON READY';
        updateHUD();
      }
    }

    const moveSpeed = (keys['ShiftLeft'] || keys['ShiftRight'] ? 3.2 : 2.1) * dt;
    const rotSpeed = 2.0 * dt;
    let moved = false;

    if (keys['KeyW'] || keys['ArrowUp']) {
      if (isWalkable(player.x + player.dirX * moveSpeed, player.y)) player.x += player.dirX * moveSpeed;
      if (isWalkable(player.x, player.y + player.dirY * moveSpeed)) player.y += player.dirY * moveSpeed;
      moved = true;
    }
    if (keys['KeyS'] || keys['ArrowDown']) {
      if (isWalkable(player.x - player.dirX * moveSpeed, player.y)) player.x -= player.dirX * moveSpeed;
      if (isWalkable(player.x, player.y - player.dirY * moveSpeed)) player.y -= player.dirY * moveSpeed;
      moved = true;
    }
    if (keys['KeyA']) {
      const sx = -player.dirY * moveSpeed * 0.85;
      const sy = player.dirX * moveSpeed * 0.85;
      if (isWalkable(player.x + sx, player.y)) player.x += sx;
      if (isWalkable(player.x, player.y + sy)) player.y += sy;
      moved = true;
    }
    if (keys['KeyD']) {
      const sx = player.dirY * moveSpeed * 0.85;
      const sy = -player.dirX * moveSpeed * 0.85;
      if (isWalkable(player.x + sx, player.y)) player.x += sx;
      if (isWalkable(player.x, player.y + sy)) player.y += sy;
      moved = true;
    }
    if (keys['ArrowLeft']) rotatePlayer(-rotSpeed);
    if (keys['ArrowRight']) rotatePlayer(rotSpeed);

    if (moved) weaponBob += dt * 9;
    weaponRecoil = Math.max(0, weaponRecoil - dt * 45);
    muzzleFlash = Math.max(0, muzzleFlash - dt);

    // 殭屍 AI 與靜電收音機距離偵測
    let nearestDist = 999;
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      e.hurtTimer = Math.max(0, e.hurtTimer - dt);
      e.attackCd = Math.max(0, e.attackCd - dt);

      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy);
      if (dist < nearestDist) nearestDist = dist;

      if (dist < 7.5 && dist > 0.65) {
        const vx = (dx / dist) * e.speed * dt;
        const vy = (dy / dist) * e.speed * dt;
        if (isWalkable(e.x + vx, e.y)) e.x += vx;
        if (isWalkable(e.x, e.y + vy)) e.y += vy;
      } else if (dist <= 0.65 && e.attackCd <= 0) {
        e.attackCd = 1.05;
        player.hp -= 14;
        audio.playPlayerHurt();
        damageFlash.style.background = 'rgba(140, 20, 15, 0.55)';
        setTimeout(() => damageFlash.style.background = 'rgba(140, 20, 15, 0)', 140);
        updateHUD();
        if (player.hp <= 0) {
          endGame(false);
        }
      }
    }

    // Silent Hill 收音機雜訊
    const staticIntensity = nearestDist < 5.5 ? Math.max(0, 1 - nearestDist / 5.5) : 0;
    audio.setStaticLevel(staticIntensity);
    if (staticIntensity > 0.15) {
      radioEl.textContent = 'INTERFERENCE';
      radioEl.classList.add('active');
    } else {
      radioEl.textContent = 'QUIET';
      radioEl.classList.remove('active');
    }

    drawECG(dt);
  }

  function render() {
    const imgData = ctx.createImageData(W, H);
    const data = imgData.data;

    // 閃爍燈光氛圍
    const flicker = (Math.sin(performance.now() * 0.017) > 0.92 ? 0.72 : 1.0) * (flashlightOn ? 1.0 : 0.42);
    const flashBoost = muzzleFlash > 0 ? 1.55 : 1.0;

    // 天花板與地板 (暗黃綠色調)
    for (let y = 0; y < H; y++) {
      const isFloor = y >= HALF_H;
      const distFactor = Math.abs(y - HALF_H) / HALF_H;
      const shade = Math.min(1, distFactor * 1.15) * flicker * flashBoost;
      for (let x = 0; x < W; x++) {
        const idx = (y * W + x) * 4;
        if (isFloor) {
          data[idx] = Math.min(255, 36 * shade);
          data[idx + 1] = Math.min(255, 40 * shade);
          data[idx + 2] = Math.min(255, 22 * shade);
        } else {
          data[idx] = Math.min(255, 22 * shade);
          data[idx + 1] = Math.min(255, 26 * shade);
          data[idx + 2] = Math.min(255, 14 * shade);
        }
        data[idx + 3] = 255;
      }
    }

    const zBuffer = new Float32Array(W);

    // Raycasting 牆壁
    for (let x = 0; x < W; x++) {
      const cameraX = (2 * x) / W - 1;
      const rayDirX = player.dirX + player.planeX * cameraX;
      const rayDirY = player.dirY + player.planeY * cameraX;

      let mapX = Math.floor(player.x);
      let mapY = Math.floor(player.y);
      const deltaDistX = rayDirX === 0 ? 1e30 : Math.abs(1 / rayDirX);
      const deltaDistY = rayDirY === 0 ? 1e30 : Math.abs(1 / rayDirY);

      let stepX, stepY, sideDistX, sideDistY;
      if (rayDirX < 0) {
        stepX = -1;
        sideDistX = (player.x - mapX) * deltaDistX;
      } else {
        stepX = 1;
        sideDistX = (mapX + 1.0 - player.x) * deltaDistX;
      }
      if (rayDirY < 0) {
        stepY = -1;
        sideDistY = (player.y - mapY) * deltaDistY;
      } else {
        stepY = 1;
        sideDistY = (mapY + 1.0 - player.y) * deltaDistY;
      }

      let hit = 0;
      let side = 0;
      while (!hit) {
        if (sideDistX < sideDistY) {
          sideDistX += deltaDistX;
          mapX += stepX;
          side = 0;
        } else {
          sideDistY += deltaDistY;
          mapY += stepY;
          side = 1;
        }
        if (WORLD_MAP[mapY][mapX] > 0) hit = WORLD_MAP[mapY][mapX];
      }

      const perpWallDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
      zBuffer[x] = perpWallDist;

      const lineHeight = Math.floor(H / Math.max(0.05, perpWallDist));
      let drawStart = Math.max(0, Math.floor(-lineHeight / 2 + HALF_H));
      let drawEnd = Math.min(H - 1, Math.floor(lineHeight / 2 + HALF_H));

      let wallX = side === 0 ? player.y + perpWallDist * rayDirY : player.x + perpWallDist * rayDirX;
      wallX -= Math.floor(wallX);
      const texX = Math.floor(wallX * TEX_SIZE);
      const tex = wallTextures[hit] || wallTextures[1];

      const fog = Math.max(0.08, 1 - perpWallDist / (flashlightOn ? 8.5 : 4.5)) * (side === 1 ? 0.72 : 1.0) * flicker * flashBoost;

      for (let y = drawStart; y < drawEnd; y++) {
        const d = y * 256 - H * 128 + lineHeight * 128;
        const texY = Math.max(0, Math.min(TEX_SIZE - 1, Math.floor(((d * TEX_SIZE) / lineHeight) / 256)));
        const tIdx = (texY * TEX_SIZE + texX) * 4;
        const pIdx = (y * W + x) * 4;

        data[pIdx] = Math.min(255, tex[tIdx] * fog + 6);
        data[pIdx + 1] = Math.min(255, tex[tIdx + 1] * fog + 8);
        data[pIdx + 2] = Math.min(255, tex[tIdx + 2] * fog + 3);
        data[pIdx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // 繪製殭屍 Sprites (依距離排序)
    const alive = enemies
      .filter(e => e.hp > 0)
      .map(e => ({ e, dist: (player.x - e.x) ** 2 + (player.y - e.y) ** 2 }))
      .sort((a, b) => b.dist - a.dist);

    for (const { e } of alive) {
      const spriteX = e.x - player.x;
      const spriteY = e.y - player.y;
      const invDet = 1.0 / (player.planeX * player.dirY - player.dirX * player.planeY);
      const transformX = invDet * (player.dirY * spriteX - player.dirX * spriteY);
      const transformY = invDet * (-player.planeY * spriteX + player.planeX * spriteY);

      if (transformY <= 0.2) continue;

      const screenX = Math.floor((W / 2) * (1 + transformX / transformY));
      const spriteH = Math.abs(Math.floor(H / transformY));
      const spriteW = Math.floor(spriteH * 0.62);
      const startX = Math.floor(screenX - spriteW / 2);
      const startY = Math.floor(HALF_H - spriteH / 2);

      if (screenX >= 0 && screenX < W && transformY < zBuffer[screenX]) {
        const shade = Math.max(0.15, 1 - transformY / 9) * flicker * flashBoost;
        ctx.save();
        ctx.globalAlpha = Math.min(1, shade + 0.15);

        // 殭屍剪影與細節 (受擊閃白紅)
        const bodyColor = e.hurtTimer > 0 ? '#a82a20' : '#4a5233';
        const skinColor = e.hurtTimer > 0 ? '#d89c8a' : '#7a8458';

        // 身體
        ctx.fillStyle = bodyColor;
        ctx.fillRect(startX + spriteW * 0.22, startY + spriteH * 0.28, spriteW * 0.56, spriteH * 0.55);
        // 頭部
        ctx.fillStyle = skinColor;
        ctx.fillRect(startX + spriteW * 0.32, startY + spriteH * 0.08, spriteW * 0.36, spriteH * 0.22);
        // 發光空洞雙眼
        ctx.fillStyle = '#d4e27a';
        ctx.fillRect(startX + spriteW * 0.4, startY + spriteH * 0.15, Math.max(2, spriteW * 0.07), Math.max(2, spriteH * 0.04));
        ctx.fillRect(startX + spriteW * 0.54, startY + spriteH * 0.15, Math.max(2, spriteW * 0.07), Math.max(2, spriteH * 0.04));
        // 血污
        ctx.fillStyle = '#5c1410';
        ctx.fillRect(startX + spriteW * 0.35, startY + spriteH * 0.36, spriteW * 0.3, spriteH * 0.18);
        ctx.restore();
      }
    }

    // 繪製第一人稱手槍
    const bobX = Math.sin(weaponBob) * 5;
    const bobY = Math.abs(Math.cos(weaponBob)) * 4 + weaponRecoil;
    const gx = W / 2 - 22 + bobX;
    const gy = H - 62 + bobY;

    if (muzzleFlash > 0) {
      ctx.fillStyle = '#f2e088';
      ctx.beginPath();
      ctx.arc(gx + 22, gy - 6, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // 槍身
    ctx.fillStyle = '#222618';
    ctx.fillRect(gx + 10, gy, 24, 52);
    ctx.fillStyle = '#3a402a';
    ctx.fillRect(gx + 13, gy + 4, 18, 22);
    ctx.fillStyle = '#14170e';
    ctx.fillRect(gx + 18, gy - 6, 8, 10);
  }

  function loop(ts) {
    if (!gameRunning) return;
    const dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  startBtn.addEventListener('click', () => {
    audio.init();
    resetGame();
    overlay.classList.add('hidden');
    gameRunning = true;
    lastTime = performance.now();
    canvas.requestPointerLock?.();
    requestAnimationFrame(loop);
  });

  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'Space') shoot();
    if (e.code === 'KeyR') reload();
    if (e.code === 'KeyF') {
      flashlightOn = !flashlightOn;
      statusEl.textContent = flashlightOn ? 'FLASHLIGHT ON' : 'FLASHLIGHT OFF';
    }
  });

  window.addEventListener('keyup', e => {
    keys[e.code] = false;
  });

  window.addEventListener('mousedown', () => {
    if (gameRunning) {
      if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
      shoot();
    }
  });

  window.addEventListener('mousemove', e => {
    if (gameRunning && document.pointerLockElement === canvas) {
      rotatePlayer(e.movementX * 0.0028);
    }
  });
})();
