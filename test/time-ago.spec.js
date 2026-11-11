import assert from 'node:assert/strict';
import { generateTimeAgo } from '../packages/common/datetime/src/helpers.js';

const text = (time_difference, future) => {
    const obj = { time_difference };
    generateTimeAgo(obj, future);
    return obj.timeago;
};

describe('generateTimeAgo', () => {
    it('never produces NaN for a number of days', () => {
        assert.equal(text({ seconds: 259200, minutes: 4320, hours: 72, days: 3, weeks: 0, months: 0 }), '3 days ago');
    });

    it('uses singular units', () => {
        assert.equal(text({ seconds: 10, minutes: 0, hours: 0, days: 0 }), '10 seconds ago');
        assert.equal(text({ seconds: 3, minutes: 0, hours: 0, days: 0 }), 'Just now');
        assert.equal(text({ seconds: 1, minutes: 0, hours: 0, days: 0 }, true), '1 second from now');
    });

    it('rolls over at the unit boundary', () => {
        assert.equal(text({ seconds: 3600, minutes: 60, hours: 1, days: 0 }), 'an hour ago');
        assert.equal(text({ seconds: 86400, minutes: 1440, hours: 24, days: 1 }), 'Yesterday');
    });

    it('formats years and months', () => {
        const months = n => ({ seconds: 1e9, minutes: 1e8, hours: 1e6, days: 1000, weeks: 100, months: n });
        assert.equal(text(months(3)), '3 months ago');
        assert.equal(text(months(12)), '1 year ago');
        assert.equal(text(months(15)), '1 year, 3 months ago');
        assert.equal(text(months(24)), '2 years ago');
    });
});
