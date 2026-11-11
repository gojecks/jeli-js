import assert from 'node:assert/strict';
import { resolveIdentifier } from '../packages/core/src/dom/interpolation.js';

describe('resolveIdentifier on a string segment', () => {
    it('reads .length of a string', () => {
        assert.equal(resolveIdentifier('length', '222222', null), 6);
        assert.equal(resolveIdentifier('length', '', null), 0);
    });

    it('still returns null for members a string does not have', () => {
        assert.equal(resolveIdentifier('nope', 'abc', null), null);
    });

    it('still resolves nothing through a null segment', () => {
        assert.equal(resolveIdentifier('length', null, null), null);
    });
});
