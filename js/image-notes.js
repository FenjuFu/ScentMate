import { hasScentLayerHeading, parseScentNotes } from './note-input.js';

const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.esm.min.js';

async function prepareImage(image) {
    const bitmap = await createImageBitmap(image);
    try {
        const longestSide = Math.max(bitmap.width, bitmap.height);
        const scale = Math.min(4, Math.max(1, 1400 / longestSide), 2400 / longestSide);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext('2d', { alpha: false });
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.imageSmoothingQuality = 'high';
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        return canvas;
    } finally {
        bitmap.close();
    }
}

export function selectImageNoteText({ text, confidence }) {
    const normalized = text.normalize('NFKC')
        .replace(/(?<=\p{Script=Han})[ \t]+(?=\p{Script=Han})/gu, '')
        .trim();
    const known = parseScentNotes(normalized, { allowCustom: false });
    const knownCount = Object.values(known).reduce((count, notes) => count + notes.size, 0);
    const hasLabelledNotes = confidence >= 70 && hasScentLayerHeading(normalized)
        && Object.values(parseScentNotes(normalized)).some(notes => notes.size > 0);
    // A photo can contain headings or packaging text even when the scent list is illegible.
    if ((knownCount && confidence >= 45) || hasLabelledNotes) {
        return { text: normalized, knownCount, confidence };
    }
    return { text: '', knownCount: 0, confidence: 0 };
}

export async function readImageNotes(image, { language, signal } = {}) {
    const deadline = AbortSignal.timeout(60000);
    const operation = signal ? AbortSignal.any([signal, deadline]) : deadline;
    operation.throwIfAborted();
    let worker;
    let abort;
    const cancelled = new Promise((_, reject) => {
        abort = () => reject(operation.reason);
        operation.addEventListener('abort', abort, { once: true });
    });

    const recognition = (async () => {
        const [{ default: tesseract }, canvas] = await Promise.all([import(TESSERACT_URL), prepareImage(image)]);
        operation.throwIfAborted();
        const languages = language === 'en' ? ['eng', 'chi_sim'] : ['chi_sim', 'eng'];
        const activeWorker = await tesseract.createWorker(languages[0]);
        if (operation.aborted) {
            await activeWorker.terminate();
            operation.throwIfAborted();
        }
        worker = activeWorker;

        await activeWorker.setParameters({ tessedit_pageseg_mode: tesseract.PSM.SINGLE_BLOCK });
        const primary = selectImageNoteText((await activeWorker.recognize(canvas)).data);
        if (primary.knownCount >= 2) return primary.text;

        // Mixed-language labels and small note lists next to illustrations need a second pass.
        await activeWorker.reinitialize(languages);
        await activeWorker.setParameters({ tessedit_pageseg_mode: tesseract.PSM.SPARSE_TEXT });
        const mixed = selectImageNoteText((await activeWorker.recognize(canvas)).data);
        const useMixed = mixed.knownCount > primary.knownCount
            || (mixed.knownCount === primary.knownCount && mixed.confidence > primary.confidence);
        return useMixed ? mixed.text : primary.text;
    })();

    try {
        return await Promise.race([recognition, cancelled]);
    } finally {
        operation.removeEventListener('abort', abort);
        await worker?.terminate();
    }
}
