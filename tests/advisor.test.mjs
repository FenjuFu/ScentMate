import assert from 'node:assert/strict';
import test from 'node:test';
import { askScentAdvisor } from '../js/ai-service.js';

test('collection descriptions bypass product search while recommendations still use it', async (t) => {
    const requests = [];
    t.mock.method(globalThis, 'fetch', async (_url, options) => {
        const request = JSON.parse(options.body);
        requests.push(request);
        return Response.json(request.advisorResearch
            ? { products: [] }
            : { choices: [{ message: { content: 'A bright citrus collection.' } }] });
    });
    const context = { collectionName: 'Citrus', perfumeNames: ['Test Perfume'], topSoulScents: ['Lemon'] };
    for (const [question, lang] of [
        ['请用一句话描述我的气味收藏。', 'zh'],
        ['Please describe my scent collection in one sentence.', 'en']
    ]) {
        const answer = await askScentAdvisor([{ role: 'user', content: question }], context, lang);
        assert.equal(answer.content, 'A bright citrus collection.');
        assert.equal(requests.at(-1).advisorResearch, undefined);
        assert.match(requests.at(-1).messages[0].content, /Citrus/);
    }
    await askScentAdvisor([{ role: 'user', content: 'Describe this collection and recommend a Dior perfume.' }], context, 'en');
    assert.equal(requests.length, 3);
    assert.equal(requests.at(-1).advisorResearch, true);
});
