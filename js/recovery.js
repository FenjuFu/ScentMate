import { unlayeredEvidence } from './note-input.js';

// Only perfume records are imported. Visibility and account metadata belong
// to the destination, and recovered records always start in a private folder.
export function parseInventory(text) {
    if (!text.trimStart().startsWith('|')) return JSON.parse(text);
    const rows = text.split(/\r?\n/).filter(line => /^\s*\|\s*\d+\s*\|/.test(line));
    if (!rows.length) throw new Error('invalid-inventory');
    return rows.map(line => {
        const fields = line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
        if (fields.length !== 5) throw new Error('invalid-inventory');
        const [id, name, ...layers] = fields;
        const [top, middle, base] = layers.map(layer => layer.split('、').filter(Boolean));
        return { id: Number(id), name, brand: '', notes: { top, middle, base } };
    });
}

export function missingPerfumes(sources, owned) {
    const signature = p => JSON.stringify([p.name, p.brand || '', p.notes?.top, p.notes?.middle, p.notes?.base, p.notes?.unlayered || []]);
    const known = new Set(owned.map(signature));
    const result = [];
    const plainText = value => typeof value === 'string' && !/[<>]/.test(value);
    for (const source of sources) {
        if (!Array.isArray(source)) throw new Error('invalid-inventory');
        for (const entry of source) {
            for (const p of Array.isArray(entry?.perfumes) ? entry.perfumes : [entry]) {
                if (!p || !plainText(p.name) || !p.name.trim() || !plainText(p.brand ?? '') ||
                    !['top', 'middle', 'base'].every(k => Array.isArray(p.notes?.[k]) && p.notes[k].every(plainText)) ||
                    (p.notes.unlayered != null && (!Array.isArray(p.notes.unlayered) || !p.notes.unlayered.every(plainText)))) {
                    throw new Error('invalid-perfume');
                }
                const key = signature(p);
                if (known.has(key)) continue;
                known.add(key);
                const { top, middle, base, unlayered } = p.notes;
                const record = { id: result.length + 1, name: p.name, brand: p.brand || '', notes: { top, middle, base } };
                if (unlayered?.length) {
                    record.notes.unlayered = unlayered;
                    const evidence = unlayeredEvidence(unlayered, p.unlayeredEvidence);
                    if (evidence.length) record.unlayeredEvidence = evidence;
                }
                result.push(record);
            }
        }
    }
    return result;
}
