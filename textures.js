// 程序化暗黃綠色恐怖牆壁材質
const TEX_SIZE = 32;

function createWallTextures() {
  const textures = {};

  function makeCanvas() {
    const c = document.createElement('canvas');
    c.width = TEX_SIZE;
    c.height = TEX_SIZE;
    return c;
  }

  // 1: 腐朽發霉醫院磁磚牆
  const c1 = makeCanvas();
  const ctx1 = c1.getContext('2d');
  ctx1.fillStyle = '#3b4228';
  ctx1.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const n = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      const isGrout = (x % 8 === 0 || y % 8 === 0);
      if (isGrout) {
        ctx1.fillStyle = '#1b1f12';
      } else {
        const shade = Math.floor((n * 18) + (y > 22 ? -18 : 0));
        ctx1.fillStyle = `rgb(${62 + shade}, ${68 + shade}, ${38 + Math.floor(shade * 0.6)})`;
      }
      ctx1.fillRect(x, y, 1, 1);
    }
  }
  textures[1] = ctx1.getImageData(0, 0, TEX_SIZE, TEX_SIZE).data;

  // 2: 生鏽鐵板牆
  const c2 = makeCanvas();
  const ctx2 = c2.getContext('2d');
  ctx2.fillStyle = '#36331e';
  ctx2.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const rust = Math.random() > 0.72;
      if (x === 0 || x === 31 || y === 0 || y === 31 || x === 16) {
        ctx2.fillStyle = '#15170e';
      } else if (rust) {
        ctx2.fillStyle = '#5a3a1e';
      } else {
        ctx2.fillStyle = '#3c4026';
      }
      ctx2.fillRect(x, y, 1, 1);
    }
  }
  textures[2] = ctx2.getImageData(0, 0, TEX_SIZE, TEX_SIZE).data;

  // 3: 帶血跡斑駁牆面
  const c3 = makeCanvas();
  const ctx3 = c3.getContext('2d');
  ctx3.drawImage(c1, 0, 0);
  ctx3.fillStyle = '#4e1612';
  ctx3.fillRect(10, 6, 8, 12);
  ctx3.fillRect(12, 18, 2, 10);
  ctx3.fillRect(16, 14, 3, 12);
  ctx3.fillStyle = '#2d0b09';
  ctx3.fillRect(11, 8, 5, 6);
  textures[3] = ctx3.getImageData(0, 0, TEX_SIZE, TEX_SIZE).data;

  return textures;
}
