import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { core, mount } from './support/mount.mjs';

if (!globalThis.jeli.common) {
    globalThis.IterableProfiler = core.IterableProfiler;
    const bundlePath = fileURLToPath(new URL('../dist/common/bundles/jeli-common-umd.js', import.meta.url));
    vm.runInThisContext(readFileSync(bundlePath, 'utf8'), { filename: bundlePath });
}
const ForDirective = globalThis.jeli.common.ForDirective;

// a row destroyed by its own child's init used to be inserted anyway, leaving an empty element in the DOM
describe('embedded view destroyed while rendering', () => {
    it('is not inserted into the DOM', async () => {
        let forInstance = null;
        const willObserve = ForDirective.prototype.willObserve;
        ForDirective.prototype.willObserve = function () {
            forInstance = this;
            return willObserve.call(this);
        };

        function DestroyRows() {
            this.didInit = () => {
                forInstance.forIn = [];
            };
        }
        DestroyRows.ctors = { selector: 'destroyRows' };

        function TestRoot() {
            this.items = [{ name: 'bangkok' }];
        }
        TestRoot.ctors = { selector: 'app-root' };
        TestRoot.view = (elementRef) => core.ViewParser.jit(elementRef, [{
            type: 1, name: 'section', index: 0, isc: false,
            children: [{
                type: 8, name: '##', text: 'for',
                templates: {
                    for: {
                        type: 1, name: 'div', index: 1, isc: false,
                        attr: { class: 'row' },
                        context: { item: '$context' },
                        children: [{ type: 1, name: 'i', index: 1, isc: false, providers: [DestroyRows] }]
                    }
                },
                props: { forIn: { prop: 'items' } },
                providers: [ForDirective]
            }]
        }], {});

        try {
            const el = await mount(TestRoot, 'app-root');
            await new Promise(resolve => setTimeout(resolve, 30));
            assert.ok(forInstance, 'the *for directive should have rendered');
            assert.equal(el.querySelectorAll('.row').length, 0);
        } finally {
            ForDirective.prototype.willObserve = willObserve;
        }
    });
});
