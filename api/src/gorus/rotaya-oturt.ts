// Dokunulan noktanın rota çizgisine en yakın yerini ve uzaklığını bulur.
export function rotayaOturt(nokta: number[], yol: number[][]) {
  // Kısa mesafede dünyayı düz sayıp dereceyi metreye çeviriyoruz.
  const mEnlem = 111320;
  const mBoylam = 111320 * Math.cos((nokta[1] * Math.PI) / 180);
  let enYakin = { konum: yol[0], uzaklikM: Infinity };

  // Yolun her parçasında (iki komşu nokta arası) en yakın yere bak.
  for (let i = 0; i < yol.length - 1; i++) {
    const ax = (yol[i][0] - nokta[0]) * mBoylam;
    const ay = (yol[i][1] - nokta[1]) * mEnlem;
    const dx = (yol[i + 1][0] - yol[i][0]) * mBoylam;
    const dy = (yol[i + 1][1] - yol[i][1]) * mEnlem;
    const boy2 = dx * dx + dy * dy;
    // t: parçanın neresi? 0 başı, 1 sonu.
    const t = boy2 === 0 ? 0 : Math.min(1, Math.max(0, -(ax * dx + ay * dy) / boy2));
    const uzaklikM = Math.hypot(ax + t * dx, ay + t * dy);
    if (uzaklikM < enYakin.uzaklikM) {
      enYakin = {
        konum: [
          yol[i][0] + t * (yol[i + 1][0] - yol[i][0]),
          yol[i][1] + t * (yol[i + 1][1] - yol[i][1]),
        ],
        uzaklikM,
      };
    }
  }
  return enYakin;
}
