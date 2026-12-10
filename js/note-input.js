import { ALL_INGREDIENTS, SCENT_TRANSLATIONS } from './data.js';

const sectionHeading = /前调|顶调|头香|开场|中调|心调|后调|基调|尾调|底调|\b(?:(?:top|head|heart|middle|base|bottom)\s+notes?\b|(?:top|head|heart|middle|base|bottom)\b(?=\s*[:：]))/gi;
const englishNotes = new Map();
for (const { name } of ALL_INGREDIENTS) {
    const translation = SCENT_TRANSLATIONS[name]?.toLowerCase();
    if (translation && !englishNotes.has(translation)) englishNotes.set(translation, name);
}
englishNotes.set('pepper', '胡椒');
const chineseNotes = ALL_INGREDIENTS.map(({ name }) => name).sort((a, b) => b.length - a.length);

export function hasScentLayerHeading(text) {
    return text.search(sectionHeading) !== -1;
}

function readNotes(text, target, allowCustom) {
    for (const part of text.split(/[、，,;；\n\r]+/)) {
        const note = part.trim().replace(/^[:：\s•]+|[。.!！\s]+$/g, '').replace(/\s+/g, ' ');
        if (!note) continue;
        const translated = englishNotes.get(note.toLowerCase());
        if (translated) {
            target.add(translated);
            continue;
        }

        // Chinese text may contain several notes without separators.
        let remaining = note;
        for (const known of chineseNotes) {
            if (!remaining.includes(known)) continue;
            target.add(known);
            remaining = remaining.replaceAll(known, ' ');
        }
        if (remaining === note && allowCustom && note.length <= 20) target.add(note);
    }
}

export function parseScentNotes(text, { allowCustom = true } = {}) {
    const notes = { top: new Set(), middle: new Set(), base: new Set() };
    const headings = Array.from(text.matchAll(sectionHeading));
    if (!headings.length) {
        readNotes(text, notes.middle, false);
        return notes;
    }

    headings.forEach((match, index) => {
        const layer = /^(?:前|顶|头|开场|top|head)/i.test(match[0]) ? 'top'
            : /^(?:中|心|heart|middle)/i.test(match[0]) ? 'middle' : 'base';
        const end = headings[index + 1]?.index ?? text.length;
        readNotes(text.slice(match.index + match[0].length, end), notes[layer], allowCustom);
    });
    return notes;
}
