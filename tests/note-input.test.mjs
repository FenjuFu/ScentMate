import assert from 'node:assert/strict';
import test from 'node:test';
import { formatManualNotes, parseManualNotes, parseScentNotes } from '../js/note-input.js';
import { selectImageNoteText } from '../js/image-notes.js';
import { findImageNoteRows } from '../js/image-note-layout.js';

test('manual note entry separates whitespace, accepts custom notes and preserves quoted names', () => {
    const notes = parseManualNotes('佛手柑　柠檬  盐雾\n"White Musk"\t佛手柑', [], 'zh');
    assert.deepEqual([...notes], ['佛手柑', '柠檬', '盐雾', '白麝香']);
    assert.equal(parseManualNotes(' \n　 ', [], 'zh').size, 0);
});

test('a localized manual edit preserves ambiguous IDs and existing names', () => {
    const stored = ['佛手柑', '香柠檬', '白麝香', 'Snow "accord"', '春雨\t香'];
    const editable = formatManualNotes(stored, 'en');
    assert.match(editable, /Bergamot Bergamot "White Musk"/);
    assert.deepEqual([...parseManualNotes(editable + ' Lime', stored, 'en')], [...stored, '青柠']);
});

test('unlabelled English notes use the same identifiers as the picker', () => {
    const notes = parseScentNotes('Grapefruit, Pepper, Geranium.');
    assert.deepEqual([...notes.middle], ['葡萄柚', '胡椒', '天竺葵']);
    assert.equal(notes.top.size + notes.base.size, 0);
});

test('bilingual headings, repeated layers and custom notes retain their assignments', () => {
    const notes = parseScentNotes('Top: Lemon\n中调：玫瑰、茉莉\nHeart Notes: Snow accord\nBase Notes: Sandalwood');
    assert.deepEqual([...notes.top], ['柠檬']);
    assert.deepEqual([...notes.middle], ['玫瑰', '茉莉', 'Snow accord']);
    assert.deepEqual([...notes.base], ['檀香木']);
});

test('Chinese text can contain adjacent notes without duplicating shorter notes', () => {
    const notes = parseScentNotes('开场有粉红胡椒和香柠檬，后调是雪松。');
    assert.deepEqual([...notes.top].sort(), ['粉红胡椒', '香柠檬'].sort());
    assert.deepEqual([...notes.base], ['雪松']);
});

test('OCR removes spaces within Chinese notes and preserves their layers', () => {
    const { text, knownCount } = selectImageNoteText({
        text: '前 调：玫 瑰、茉 莉\n后 调：檀 香 木', confidence: 83
    });
    assert.equal(knownCount, 3);
    assert.deepEqual([...parseScentNotes(text).base], ['檀香木']);
});

test('OCR does not fill the editor with illegible packaging text', () => {
    assert.equal(selectImageNoteText({ text: '£23 SS aR\nj pre La Van', confidence: 81 }).text, '');
    assert.equal(selectImageNoteText({ text: 'Top: Rose', confidence: 12 }).text, '');
    assert.equal(selectImageNoteText({ text: 'Heart Notes: Snow accord', confidence: 89 }).text,
        'Heart Notes: Snow accord');
});

test('OCR locates reverse-contrast note headings and keeps their rows separate from nearby artwork', () => {
    const width = 240;
    const height = 180;
    const data = new Uint8ClampedArray(width * height * 4).fill(255);
    const paint = (x, y, w, h, shade) => {
        for (let row = y; row < y + h; row++) {
            data.fill(shade, 4 * (row * width + x), 4 * (row * width + x + w));
        }
    };
    for (const y of [25, 75, 125]) {
        paint(12, y, 40, 20, 0);
        paint(18, y + 4, 24, 6, 255);
        paint(68, y + 3, 21, 14, 80);
        paint(98, y + 3, 25, 14, 80);
        paint(170, y, 56, 29, 60);
    }
    const canvas = { width, height, getContext: () => ({ getImageData: () => ({ data }) }) };
    const rows = findImageNoteRows(canvas);
    assert.deepEqual(rows.map(({ label }) => label.y), [25, 75, 125]);
    assert(rows.every(({ text }) => text.x < 68 && text.x + text.width > 122 && text.x + text.width < 170));
});
