import QRCode from "qrcode";

const INK = "#10312b";
const PAPER = "#ffffff";

export const qrDataUrl = (url, width = 640) =>
  QRCode.toDataURL(url, { width, margin: 2, color: { dark: INK, light: PAPER } });

function wrap(context, text, maxWidth, maxLines) {
  const lines = [""];
  for (const word of text.split(/\s+/)) {
    const line = `${lines.at(-1)} ${word}`.trim();
    if (context.measureText(line).width <= maxWidth || !lines.at(-1)) lines[lines.length - 1] = line;
    else if (lines.length === maxLines) {
      lines[lines.length - 1] += "…";
      break;
    } else lines.push(word);
  }
  return lines;
}

// Reads an event's look from the stylesheet, so its colours live in one place.
function readLook(type) {
  const sample = document.createElement("div");
  sample.dataset.look = type;
  document.body.append(sample);
  const style = getComputedStyle(sample);
  const value = (name) => style.getPropertyValue(name).trim();
  const picture = (name) => value(name).match(/^url\((["']?)(.+)\1\)$/)?.[2];
  const look = {
    surface: value("--color-enamel"),
    ink: value("--color-ink"),
    font: value("--font-display"),
    decor: picture("--decor"),
    pin: picture("--pin"),
  };
  sample.remove();
  return look;
}

async function loadImage(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

// A table sign at 300 dots per inch: 4 by 6 inches, the size photo shops print.
export async function makeSign({ name, type }, url) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1800;
  const context = canvas.getContext("2d");
  const look = readLook(type);
  const body = '"Atkinson Hyperlegible Next Variable", sans-serif';
  const brand = '"Baloo 2 Variable", sans-serif';
  await Promise.all([
    document.fonts.load(`800 100px ${look.font}`, name),
    document.fonts.load(`700 56px ${body}`),
    document.fonts.load(`800 46px ${brand}`),
  ]);

  context.fillStyle = look.surface;
  context.fillRect(0, 0, 1200, 1800);
  if (look.decor) {
    const decor = await loadImage(look.decor);
    const width = 400;
    for (let x = 0; x < 1200; x += width) {
      context.drawImage(decor, x, 0, width, (width * decor.height) / decor.width);
    }
  }
  context.textAlign = "center";
  context.fillStyle = look.ink;
  context.font = `800 112px ${look.font}`;
  const lines = wrap(context, name, 1040, 2);
  const top = lines.length === 1 ? 345 : 295;
  lines.forEach((line, index) => context.fillText(line, 600, top + index * 116, 1040));

  const qr = await loadImage(await qrDataUrl(url, 860));
  context.shadowColor = "rgb(0 0 0 / 0.35)";
  context.shadowBlur = 40;
  context.shadowOffsetY = 20;
  context.fillStyle = PAPER;
  context.fillRect(150, 500, 900, 900);
  context.shadowColor = "transparent";
  context.drawImage(qr, 170, 520);
  if (look.pin) {
    const pin = await loadImage(look.pin);
    // Kept small enough to stay clear of the name above and the code below.
    const scale = 110 / Math.max(pin.width, pin.height);
    const [width, height] = [pin.width * scale, pin.height * scale];
    context.drawImage(pin, 600 - width / 2, 556 - height, width, height);
  } else {
    context.fillStyle = "#cf3224";
    context.beginPath();
    context.arc(600, 500, 46, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = look.ink;
  context.font = `700 56px ${body}`;
  ["Scan this with your phone.", "Point it at one of the photos.", "Watch it play."].forEach((line, index) =>
    context.fillText(line, 600, 1500 + index * 78));
  context.font = `800 46px ${brand}`;
  context.fillText("Photu", 600, 1756);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
