function createPosterBackground() {
  const poster = document.createElement('canvas');
  poster.width = poster.height = 1080;
  const ctx = poster.getContext("2d");
  const size = poster.width;
  ctx.fillStyle = "#061619";
  ctx.fillRect(0, 0, size, size);
  const glow = ctx.createRadialGradient(815, 490, 20, 815, 490, 695);
  glow.addColorStop(0, "#155553");
  glow.addColorStop(0.55, "#0b3134");
  glow.addColorStop(1, "#061619");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Draw a folded wire surface from fine parallel contours.
  ctx.save();
  ctx.translate(776, 503);
  ctx.rotate(-0.57);
  for (let line = 0; line <= 168; line++) {
    const t = line / 168;
    const phi = t * 2 * Math.PI;
    ctx.beginPath();
    for (let step = 0; step <= 260; step++) {
      const angle = step * Math.PI / 130;
      const fold = Math.sin(2 * angle + 0.7);
      const tube = 114 + 51 * fold;
      const radius = 284 + 48 * Math.cos(3 * angle) + tube * Math.cos(phi);
      const x = radius * Math.cos(angle);
      const y = radius * Math.sin(angle) * 0.71 + tube * Math.sin(phi) + 90 * fold;
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(89,246,220,' + (0.12 + 0.37 * (0.5 + 0.5 * Math.cos(phi))) + ')';
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = "#83f4de";
  ctx.font = "bold 24px Consolas, monospace";
  ctx.fillText("M/L   —   VISUAL SYSTEMS", 66, 87);
  ctx.textAlign = "right";
  ctx.fillText("ML—03", 1014, 87);
  ctx.textAlign = "left";

  ctx.fillStyle = "#69e8cf";
  ctx.fillRect(65, 939, 950, 2);
  ctx.font = "23px Consolas, monospace";
  ctx.fillText("CYBER SECURITY SERIES", 65, 994);
  for (let n = 0; n < 37; n++) {
    ctx.fillRect(834 + n * 5, 969, 1 + n % 3, 25);
  }
  return poster;
}
