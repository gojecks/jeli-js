import assert from 'node:assert/strict';
import { core } from './support/mount.mjs';

// states pushed after construction left the index at -1, so the first next() landed on the current state
describe('StateManager with states pushed after construction', () => {
    const create = () => {
        const manager = new core.StateManager('a', () => false);
        manager.pushStates(['a', 'b', 'c']);
        return manager;
    };

    it('moves on the first next()', () => {
        const manager = create();
        manager.next();
        assert.equal(manager.current, 'b');
    });

    it('knows it starts on the first state', () => {
        const manager = create();
        assert.equal(manager.isFirst, true);
        assert.equal(manager.isLast, false);
    });

    it('stays put on previous() from the first state', () => {
        const manager = create();
        manager.previous();
        assert.equal(manager.current, 'a');
    });

    it('starts from a later state when that is current', () => {
        const manager = new core.StateManager('b', () => false);
        manager.pushStates(['a', 'b', 'c']);
        manager.next();
        assert.equal(manager.current, 'c');
    });

    it('still lets the validator block a move', () => {
        const manager = new core.StateManager('a', () => true);
        manager.pushStates(['a', 'b']);
        manager.next();
        assert.equal(manager.current, 'a');
    });
});
