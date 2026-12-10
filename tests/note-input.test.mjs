import assert from 'node:assert/strict';
import test from 'node:test';
import { parseScentNotes } from '../js/note-input.js';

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

test('Chinese voice text can contain adjacent notes without duplicating shorter notes', () => {
    const notes = parseScentNotes('开场有粉红胡椒和香柠檬，后调是雪松。');
    assert.deepEqual([...notes.top].sort(), ['粉红胡椒', '香柠檬'].sort());
    assert.deepEqual([...notes.base], ['雪松']);
});
