import assert from 'node:assert/strict';
import { core, mount } from './support/mount.mjs';

// regression: `row[$event.target.name] = $event.target.value` wrote to row["null"] (manager variables page)
describe('event assignment with a computed key', () => {
    function TestRoot() {
        window.__instance = this;
        this.row = {};
        this.keyName = 'fromScope';
    }
    TestRoot.ctors = { selector: 'app-root' };

    const assign = (name, keyPath) => ({
        name,
        value: [{ type: 'asg', left: ['row', keyPath], right: ['$event', 'target', 'value'] }]
    });

    it('resolves the key from $event or from scope', async () => {
        TestRoot.view = (elementRef) => core.ViewParser.jit(elementRef, [
            { type: 1, name: 'input', index: 0, isc: false, attr: { name: 'key' }, events: [assign('input', ['$event', 'target', 'name'])], children: [] },
            { type: 1, name: 'textarea', index: 1, isc: false, events: [assign('input', ['keyName'])], children: [] }
        ], {});

        const el = await mount(TestRoot, 'app-root');
        const type = (node, value) => {
            node.value = value;
            node.dispatchEvent(new window.Event('input', { bubbles: true }));
        };

        type(el.querySelector('input'), 'API_KEY');
        type(el.querySelector('textarea'), 'scoped');
        assert.deepEqual({ ...window.__instance.row }, { key: 'API_KEY', fromScope: 'scoped' });
    });
});
