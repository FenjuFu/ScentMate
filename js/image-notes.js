const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.esm.min.js';

export async function readImageNotes(image) {
    let worker;
    let stopped = false;
    let timeout;
    const stopWorker = async () => {
        const activeWorker = worker;
        worker = null;
        if (activeWorker) await activeWorker.terminate();
    };
    const recognition = (async () => {
        const { default: tesseract } = await import(TESSERACT_URL);
        if (stopped) return '';
        worker = await tesseract.createWorker(['eng', 'chi_sim']);
        if (stopped) {
            await stopWorker();
            return '';
        }
        const { data } = await worker.recognize(image);
        return data.text.trim();
    })();
    try {
        return await Promise.race([
            recognition,
            new Promise((_, reject) => {
                timeout = setTimeout(() => reject(new Error('image-notes-timeout')), 60000);
            })
        ]);
    } finally {
        stopped = true;
        clearTimeout(timeout);
        await stopWorker();
    }
}
