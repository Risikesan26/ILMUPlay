import Phaser from 'phaser';

// Draw the small moving elements locally so the game also works offline.
export function createTextures(scene: Phaser.Scene): void {
  function paint(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
    if (scene.textures.exists(key)) return;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    draw(ctx);
    scene.textures.addCanvas(key, canvas);
  }

  paint('kite', 70, 60, c => {
    c.fillStyle = '#cc562a';
    c.beginPath(); c.moveTo(35, 2); c.quadraticCurveTo(55, 8, 68, 30);
    c.quadraticCurveTo(47, 24, 35, 38); c.quadraticCurveTo(20, 24, 2, 30);
    c.quadraticCurveTo(14, 9, 35, 2); c.fill();
    c.fillStyle = '#185b50'; c.beginPath(); c.moveTo(8, 34);
    c.quadraticCurveTo(35, 55, 62, 34); c.quadraticCurveTo(35, 78, 8, 34); c.fill();
    c.strokeStyle = '#fce5a2'; c.beginPath(); c.moveTo(35, 2); c.lineTo(35, 54); c.stroke();
  });
  for (let i = 0; i < 3; i++) {
    paint(`coin-${i}`, 32, 32, c => {
      c.translate(16, 16); c.scale([1, .82, .61][i]!, 1);
      const metal = c.createLinearGradient(-10, -12, 12, 13);
      metal.addColorStop(0, '#fff4bc'); metal.addColorStop(.43, '#ffd15a'); metal.addColorStop(1, '#b56c15');
      c.fillStyle = metal; c.strokeStyle = '#8a561b'; c.lineWidth = 1.7;
      c.beginPath(); c.arc(0, 0, 12, 0, 2 * Math.PI); c.fill(); c.stroke();
      c.strokeStyle = '#fff1ad'; c.beginPath(); c.arc(0, 0, 9, 0, 2 * Math.PI); c.stroke();
      c.fillStyle = '#955712'; c.beginPath(); c.moveTo(0,-6); c.lineTo(4,0); c.lineTo(0,6); c.lineTo(-4,0); c.closePath(); c.fill();
    });
  }
  for (let pose = 0; pose < 3; pose++) {
    paint(`bird-${pose}`, 74, 48, c => {
      const wing = [4, 13, 26][pose]!;
      c.fillStyle = '#523e38';
      c.beginPath(); c.moveTo(28,25); c.quadraticCurveTo(39,wing,65,wing - 2);
      c.quadraticCurveTo(50,wing + 10,42,28); c.fill();
      c.fillStyle = '#29383a'; c.beginPath(); c.moveTo(4,25);
      c.quadraticCurveTo(12,18,19,24); c.quadraticCurveTo(25,28,31,24);
      c.quadraticCurveTo(38,wing - 5,56,wing); c.quadraticCurveTo(48,wing + 3,44,wing + 12);
      c.quadraticCurveTo(38,24,39,28); c.lineTo(67,31); c.lineTo(61,35);
      c.lineTo(38,32); c.quadraticCurveTo(22,33,15,27); c.lineTo(4,25); c.fill();
      c.strokeStyle = '#e9d6ab'; c.lineWidth = 1.3; c.beginPath();
      c.moveTo(13,24); c.quadraticCurveTo(21,28,28,27); c.stroke();
    });
  }
  paint('obstacle', 68, 58, c => {
    const mist = c.createLinearGradient(0, 7, 0, 43);
    mist.addColorStop(0,'#aaa8ab'); mist.addColorStop(.45,'#636777'); mist.addColorStop(1,'#394357');
    c.fillStyle=mist; c.beginPath(); c.moveTo(7,38);
    c.bezierCurveTo(-1,29,8,19,17,22); c.bezierCurveTo(20,5,42,4,47,20);
    c.bezierCurveTo(60,14,72,29,62,38); c.quadraticCurveTo(36,46,7,38); c.fill();
    c.fillStyle='#ffe092'; c.beginPath(); c.moveTo(32,35); c.lineTo(24,47);
    c.lineTo(32,45); c.lineTo(27,55); c.lineTo(43,39); c.lineTo(34,42); c.lineTo(39,35); c.fill();
  });
  paint('shield', 84, 84, c => {
    const glow=c.createRadialGradient(42,42,2,42,42,39);
    glow.addColorStop(0,'rgba(177,244,229,0)'); glow.addColorStop(.82,'rgba(110,235,211,.13)');
    glow.addColorStop(1,'rgba(231,255,242,.72)'); c.fillStyle=glow;
    c.beginPath(); c.arc(42,42,39,0,Math.PI*2); c.fill();
  });
  paint('spark', 9, 9, c => {
    c.fillStyle='#ffdf87'; c.beginPath(); c.moveTo(4,0); c.lineTo(6,3);
    c.lineTo(9,4); c.lineTo(6,6); c.lineTo(4,9); c.lineTo(3,6); c.lineTo(0,4); c.lineTo(3,3); c.closePath(); c.fill();
  });
  paint('breeze', 520, 260, c => {
    c.strokeStyle='rgba(255,247,217,.42)'; c.lineWidth=1.5;
    for (const [x,y] of [[32,60],[240,188],[408,109]] as const) {
      c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+15,y-4,x+42,y-2); c.stroke();
    }
  });
  paint('field-motes', 400, 65, c => {
    c.fillStyle='rgba(255,244,178,.7)';
    for (let i=0;i<8;i++) { c.beginPath(); c.ellipse((i*83)%400,(i*29)%65,2,.8,-.3,0,Math.PI*2); c.fill(); }
  });
}
