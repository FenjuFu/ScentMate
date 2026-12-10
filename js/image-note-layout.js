// Locate dark rectangular labels with a vertically aligned column of note text.
export function findImageNoteRows(canvas) {
    const { width, height } = canvas;
    const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
    const isDark = (x, y, threshold) => {
        const offset = (y * width + x) * 4;
        const r = data[offset], g = data[offset + 1], b = data[offset + 2];
        const brightest = Math.max(r, g, b);
        return brightest < threshold && brightest - Math.min(r, g, b) < 28;
    };
    const labels = [];

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width;) {
            const left = x;
            while (x < width && isDark(x, y, 55)) x++;
            if (x === left) {
                x++;
                continue;
            }

            const labelWidth = x - left;
            if (labelWidth < 18 || labelWidth > width * 0.22
                || labels.some(label => y < label.y + label.height && Math.abs(left - label.x) < 6)) continue;

            let bottom = y + 1;
            while (bottom < height && bottom - y < labelWidth
                && isDark(left + 2, bottom, 55) && isDark(x - 3, bottom, 55)) bottom++;
            const labelHeight = bottom - y;
            if (labelHeight < 10 || labelHeight > labelWidth * 0.8 || labelHeight < labelWidth * 0.21) continue;

            let darkPixels = 0;
            for (let row = y; row < bottom; row++) {
                for (let column = left; column < x; column++) {
                    if (isDark(column, row, 95)) darkPixels++;
                }
            }
            const fill = darkPixels / (labelWidth * labelHeight);
            if (fill >= 0.62 && fill <= 0.95) labels.push({ x: left, y, width: labelWidth, height: labelHeight });
        }
    }

    const columns = labels.map(label => labels.filter(candidate =>
        Math.abs(candidate.x - label.x) <= label.height * 0.25
        && Math.abs(candidate.height - label.height) <= label.height * 0.25
        && Math.abs(candidate.width - label.width) <= label.width * 0.2
    ));
    const aligned = columns.sort((a, b) => b.length - a.length)[0] || [];
    if (aligned.length < 2 || aligned.length > 6) return [];

    return aligned.flatMap(label => {
        const margin = Math.round(label.height * 0.18);
        const top = Math.max(0, label.y - margin);
        const bottom = Math.min(height, label.y + label.height + margin);
        const start = label.x + label.width + Math.max(1, margin);
        let first = -1;
        let last = -1;

        for (let x = start; x < width; x++) {
            if (last === -1 && x - start > label.width * 0.9) break;
            if (last !== -1 && x - last > label.height * 1.15) break;
            for (let y = top; y < bottom; y++) {
                if (!isDark(x, y, 155)) continue;
                if (first === -1) first = x;
                last = x;
                break;
            }
        }
        if (first === -1 || last - first < label.height * 0.35) return [];
        const textMargin = Math.round(label.height * 0.45);
        const textLeft = Math.max(start, first - textMargin);
        const textRight = Math.min(width, last + 1 + textMargin);
        return [{
            label,
            text: { x: textLeft, y: top, width: textRight - textLeft, height: bottom - top }
        }];
    });
}

export function cropImageNoteRow(source, rect, { invert = false } = {}) {
    const padding = 10;
    const canvas = document.createElement('canvas');
    canvas.width = rect.width + 2 * padding;
    canvas.height = rect.height + 2 * padding;
    const context = canvas.getContext('2d', { alpha: false });
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    if (invert) context.filter = 'grayscale(1) invert(1)';
    context.drawImage(source, rect.x, rect.y, rect.width, rect.height, padding, padding, rect.width, rect.height);
    if (!invert) {
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < pixels.data.length; i += 4) {
            const r = pixels.data[i], g = pixels.data[i + 1], b = pixels.data[i + 2];
            const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
            const shade = luminance < 160 ? 0 : 255;
            pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = shade;
        }
        context.putImageData(pixels, 0, 0);
    }
    return canvas;
}
