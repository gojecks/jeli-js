import assert from 'node:assert/strict';
import { EventHandler } from '../packages/core/src/dom/event.handler.js';

// name:event-passive=fn() bindings (jeli-cli turns them into { type: 'event', passive: true })
function setup(events) {
    const listeners = {};
    const element = {
        context: {},
        hostRef: { componentInstance: {} },
        changeDetector: { detectChanges() {} },
        nativeElement: {
            addEventListener(name, fn, options) { listeners[name] = { fn, options }; },
            removeEventListener(name) { delete listeners[name]; }
        },
        events: { _events: events, registeredEvents: new Map() }
    };
    EventHandler.registerListener(element);
    return { element, listeners };
}

function fire(listener, type) {
    let prevented = 0;
    listener.fn({ type, preventDefault: () => prevented++ });
    return prevented;
}

describe('EventHandler - passive event bindings', () => {
    it('listens passively and leaves the default alone, so a touch list can still scroll', () => {
        const calls = [];
        const { listeners } = setup([{ name: 'touchstart touchmove', passive: true, compiledFn: (ctx, cmp, ev) => calls.push(ev.type) }]);
        assert.deepEqual(listeners.touchmove.options, { capture: false, passive: true });
        assert.equal(fire(listeners.touchmove, 'touchmove'), 0);
        assert.equal(fire(listeners.touchstart, 'touchstart'), 0);
        assert.deepEqual(calls, ['touchmove', 'touchstart'], 'the handler still runs');
    });

    it('keeps preventing the default for a plain touch binding', () => {
        const { listeners } = setup([{ name: 'touchmove', compiledFn() {} }]);
        assert.deepEqual(listeners.touchmove.options, { capture: false, passive: false });
        assert.equal(fire(listeners.touchmove, 'touchmove'), 1);
    });

    it('a passive and a plain binding on one element each keep their own behaviour', () => {
        const { listeners } = setup([
            { name: 'touchmove', passive: true, compiledFn() {} },
            { name: 'submit', compiledFn() {} }
        ]);
        assert.equal(fire(listeners.touchmove, 'touchmove'), 0);
        assert.equal(fire(listeners.submit, 'submit'), 1);
    });

    it('removes the listener it registered', () => {
        const { element, listeners } = setup([{ name: 'touchmove', passive: true, compiledFn() {} }]);
        element.events.registeredEvents.get('touchmove')();
        assert.equal(listeners.touchmove, undefined);
    });
});
