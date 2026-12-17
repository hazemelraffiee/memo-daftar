function channels(hex: string) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) throw new Error(`Expected opaque RGB: ${hex}`);
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

// Source over opaque destination in encoded sRGB, rounded to the nearest byte.
export function over(source: string, base: string, opacity = 1) {
  if (!/^#[a-f\d]{6}([a-f\d]{2})?$/i.test(source)) throw new Error(`Invalid color: ${source}`);
  const alpha = (opacity * parseInt(source.slice(7) || 'ff', 16)) / 255;
  const bg = channels(base);
  return (
    '#' +
    channels(source.slice(0, 7))
      .map((c, i) =>
        Math.round(c * alpha + bg[i]! * (1 - alpha))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

function linear(hex: string) {
  return channels(hex).map((byte) => {
    const v = byte / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
}
function luminance(hex: string) {
  const [r, g, b] = linear(hex);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
export function contrast(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// Machado, Oliveira & Fernandes (2009), severity 1.0, linear RGB.
// https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html
export const simulations = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};
export function simulate(hex: string, mode: keyof typeof simulations) {
  const rgb = linear(hex);
  return simulations[mode].map((row) => {
    const v = Math.max(
      0,
      Math.min(
        1,
        row.reduce((sum, k, i) => sum + k * rgb[i]!, 0),
      ),
    );
    return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  });
}
