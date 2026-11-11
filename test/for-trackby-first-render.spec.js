import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { core } from './support/mount.mjs';

if (!globalThis.jeli.common) {
    globalThis.IterableProfiler = core.IterableProfiler;
    const bundlePath = fileURLToPath(new URL('../dist/common/bundles/jeli-common-umd.js', import.meta.url));
    vm.runInThisContext(readFileSync(bundlePath, 'utf8'), { filename: bundlePath });
}
const ForDirective = globalThis.jeli.common.ForDirective;

function createFor() {
    const calls = { created: 0, removed: 0 };
    const viewRef = {
        createEmbededView: () => { calls.created++; },
        remove: () => { calls.removed++; },
        updateContext: () => { },
        get: () => ({ updateContext: () => { } })
    };
    return { directive: new ForDirective(viewRef, {}), calls };
}

// forIn binds before forTrackBy, so rows with data at first render were diffed under the wrong key and rebuilt, leaving an empty row in the DOM
describe('*for trackBy attached after data at first render', () => {
    it('does not rebuild rows already rendered', () => {
        const { directive, calls } = createFor();
        directive.forIn = [{ name: 'bangkok' }];
        directive.forTrackBy = 'name';
        directive.willObserve();
        assert.deepEqual(calls, { created: 1, removed: 0 });
    });

    it('still tracks later changes by the new key', () => {
        const { directive, calls } = createFor();
        directive.forIn = [{ name: 'bangkok' }];
        directive.forTrackBy = 'name';
        directive.forIn = [{ name: 'bangkok' }, { name: 'phuket' }];
        assert.deepEqual(calls, { created: 2, removed: 0 });
        directive.forIn = [{ name: 'phuket' }];
        assert.deepEqual(calls, { created: 2, removed: 1 });
    });

    it('re-keys when an empty list loads after trackBy attaches', () => {
        const { directive, calls } = createFor();
        directive.forIn = [];
        directive.forTrackBy = 'name';
        directive.forIn = [{ name: 'bangkok' }];
        directive.willObserve();
        assert.deepEqual(calls, { created: 1, removed: 0 });
    });
});
