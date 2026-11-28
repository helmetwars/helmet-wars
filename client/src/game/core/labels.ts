import * as THREE from 'three';

/** A name tag with a coloured underline, readable from across a lane. */
export function nameTag(text: string, color: string): THREE.SpriteMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 80;
  const g = canvas.getContext('2d')!;
  g.font = "800 38px 'Avenir Next Condensed', 'Arial Narrow', sans-serif";
  const width = Math.min(376, g.measureText(text.toUpperCase()).width + 56);
  g.fillStyle = 'rgba(24, 27, 36, 0.88)';
  g.fillRect(192 - width / 2, 8, width, 60);
  g.fillStyle = color;
  g.fillRect(192 - width / 2, 68, width, 10);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text.toUpperCase(), 192, 40, 360);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
}


/** A speech bubble for an emote. */
export function speech(line: string): THREE.SpriteMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const g = canvas.getContext('2d')!;
  g.font = "italic 900 74px 'Avenir Next Condensed', 'Arial Narrow', sans-serif";
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const width = Math.min(480, g.measureText(line).width + 70);
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#1a2036';
  g.lineWidth = 10;
  g.beginPath();
  g.roundRect(256 - width / 2, 8, width, 112, 44);
  g.moveTo(236, 118);
  g.lineTo(256, 152);
  g.lineTo(284, 118);
  g.stroke();
  g.fill();
  g.fillStyle = '#1a2036';
  g.fillText(line, 256, 68, 440);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true, toneMapped: false });
}

/** One bright symbol with a dark edge, for the things that float around an emote. */
export function symbol(glyph: string, colour: string): THREE.SpriteMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d')!;
  g.font = `900 ${glyph.length > 1 ? 66 : 92}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 12;
  g.strokeStyle = '#1a2036';
  g.strokeText(glyph, 64, 68);
  g.fillStyle = colour;
  g.fillText(glyph, 64, 68);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true, toneMapped: false });
}
