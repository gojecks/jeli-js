import assert from 'node:assert/strict';
import { core, mount } from './support/mount.mjs';

// regression: `cfg.flag = !cfg.flag` threw when `cfg` was a prototype getter - setModelValue re-assigned every
// path segment it didn't see as an own property (fo-site-builder's editorsContent toggles)
describe('event assignment through a getter-rooted path', () => {
    function TestRoot() {
        window.__instance = this;
        this._store = { flag: false, nested: { on: false } };
    }
    Object.defineProperty(TestRoot.prototype, 'cfg', { get() { return this._store; }, configurable: true });
    TestRoot.ctors = { selector: 'app-root' };

    const toggle = (path) => ({
        name: 'click',
        value: [{ type: 'asg', left: path, right: { type: 'una', ops: '!', args: path } }]
    });

    it('writes the leaf on the object the getter returns', async () => {
        TestRoot.view = (elementRef) => core.ViewParser.jit(elementRef, [
            { type: 1, name: 'button', index: 0, isc: false, events: [toggle(['cfg', 'flag'])], children: [] },
            { type: 1, name: 'a', index: 1, isc: false, events: [toggle(['cfg', 'nested', 'on'])], children: [] }
        ], {});

        const el = await mount(TestRoot, 'app-root');
        const click = node => node.dispatchEvent(new window.Event('click', { bubbles: true }));

        click(el.querySelector('button'));
        assert.equal(window.__instance.cfg.flag, true);
        click(el.querySelector('button'));
        assert.equal(window.__instance.cfg.flag, false);

        click(el.querySelector('a'));
        assert.equal(window.__instance._store.nested.on, true, 'existing nested objects are written into, not replaced');
    });
});
