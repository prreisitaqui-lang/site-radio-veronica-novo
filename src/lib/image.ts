export interface PreparedImage {
  base64: string;
  contentType: string;
  width: number;
  height: number;
}

const MAX_UPLOAD = 3 * 1024 * 1024;

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível ler esta imagem. Use JPG, PNG ou WebP.'));
    };
    img.src = url;
  });
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
    reader.readAsDataURL(blob);
  });
}

function draw(img: HTMLImageElement, width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Seu navegador não conseguiu processar a imagem.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);
  return canvas;
}

/**
 * Redimensiona e comprime no próprio aparelho antes do envio, preservando a proporção.
 * `alpha` mantém transparência (logos); fotos viram WebP ou JPEG.
 */
export async function prepareImage(file: File, opts: { max: number; alpha?: boolean }): Promise<PreparedImage> {
  if (!file.type.startsWith('image/')) throw new Error('Selecione um arquivo de imagem (JPG, PNG ou WebP).');
  const img = await loadImage(file);
  const natW = img.naturalWidth || 512;
  const natH = img.naturalHeight || 512;

  if (file.type === 'image/svg+xml') {
    if (!opts.alpha) throw new Error('Para fotos, use JPG, PNG ou WebP.');
    if (file.size > 1024 * 1024) throw new Error('O arquivo SVG deve ter até 1 MB.');
    return { base64: await toBase64(file), contentType: 'image/svg+xml', width: natW, height: natH };
  }

  let scale = Math.min(1, opts.max / Math.max(natW, natH));
  for (let attempt = 0; attempt < 5; attempt++) {
    const width = Math.max(1, Math.round(natW * scale));
    const height = Math.max(1, Math.round(natH * scale));
    const canvas = draw(img, width, height);
    let blob = await toBlob(canvas, 'image/webp', 0.84);
    // Safari não gera WebP pelo canvas e devolve PNG: usa JPEG para fotos.
    if (!blob || blob.type !== 'image/webp') {
      blob = opts.alpha ? await toBlob(canvas, 'image/png') : await toBlob(canvas, 'image/jpeg', 0.86);
    }
    if (!blob) throw new Error('Seu navegador não conseguiu processar a imagem.');
    if (blob.size <= MAX_UPLOAD) {
      return { base64: await toBase64(blob), contentType: blob.type, width, height };
    }
    scale *= 0.75;
  }
  throw new Error('A imagem é grande demais mesmo após a compressão. Tente um arquivo menor.');
}

/** Gera um ícone quadrado (favicon) a partir da logo, sem distorcer. */
export async function prepareFavicon(file: File, size = 256): Promise<PreparedImage> {
  const img = await loadImage(file);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Seu navegador não conseguiu processar a imagem.');
  const w = img.naturalWidth || size;
  const h = img.naturalHeight || size;
  const ratio = Math.min(size / w, size / h);
  const dw = w * ratio;
  const dh = h * ratio;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
  const blob = await toBlob(canvas, 'image/png');
  if (!blob) throw new Error('Não foi possível gerar o ícone do site.');
  return { base64: await toBase64(blob), contentType: 'image/png', width: size, height: size };
}
