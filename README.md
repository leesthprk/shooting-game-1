# 腐朽迴廊：1999 (Corridor 1999)

結合經典第一代《DOOM》2.5D Raycasting 引擎與 2000 年初心理恐怖遊戲（《Silent Hill》、《惡靈古堡》、《Cry of Fear》）氛圍的網頁射擊遊戲。

## 資料夾結構
```text
corridor_1999_game/
├── index.html          # 遊戲主頁面與 HUD 結構
├── css/
│   └── style.css       # 暗黃綠色調、CRT 掃描線、暗角與 UI 樣式
├── js/
│   ├── audio.js        # Web Audio API 實時合成環境底噪、靜電收音機與槍聲
│   ├── map.js          # 診療棟地圖與殭屍初始生成點
│   ├── textures.js     # 程序化牆壁貼圖（磁磚、生鏽鐵板、血跡）
│   └── game.js         # Raycasting 渲染引擎、AI、射擊與 ECG 邏輯
└── README.md           # 說明文件
```

## 遊玩方式
直接雙擊打開 `index.html`，或使用任何靜態伺服器（如 VS Code Live Server）開啟即可遊玩。

- **W / A / S / D**：移動
- **滑鼠 / ← →**：轉向
- **左鍵 / 空白鍵**：射擊
- **R**：裝填子彈
- **F**：開關手電筒
- **Shift**：奔跑
