import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_INGREDIENTS, localizeCollectionName, localizeScentName } from '../js/data.js';

test('built-in notes have English labels and legacy labels render in either language', () => {
    for (const { name } of ALL_INGREDIENTS) {
        assert.doesNotMatch(localizeScentName(name, 'en'), /\p{Script=Han}/u, name);
    }
    assert.equal(localizeScentName('青柠', 'en'), 'Lime');
    assert.equal(localizeScentName('胡椒', 'en'), 'Pepper');
    assert.equal(localizeScentName('lime', 'zh'), '青柠');
    assert.equal(localizeScentName('Pepper', 'zh'), '胡椒');
    assert.equal(localizeScentName('桂雨随记', 'en'), '桂雨随记');
    assert.equal(localizeScentName('Snow accord', 'zh'), 'Snow accord');
});

test('default collection names follow the interface language and custom names stay verbatim', () => {
    assert.equal(localizeCollectionName('收藏夹 1', 'en'), 'Collection 1');
    assert.equal(localizeCollectionName('Collection 12', 'zh'), '收藏夹 12');
    assert.equal(localizeCollectionName('默认收藏夹', 'en'), 'Default Collection');
    assert.equal(localizeCollectionName('收藏夹 1 · 试香', 'en'), '收藏夹 1 · 试香');
    assert.equal(localizeCollectionName('Collection 02', 'zh'), 'Collection 02');
});
