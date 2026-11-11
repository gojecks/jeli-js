import assert from 'node:assert/strict';
import { core, mount } from './support/mount.mjs';

const wait = () => new Promise(resolve => setTimeout(resolve, 30));

// {src} was refused on <video>/<audio>, so they rendered with no source
describe('{src} binding on media elements', () => {
    for (const tag of ['video', 'audio']) {
        it(`sets and updates src on <${tag}>`, async () => {
            let instance = null;
            function TestRoot(changeDetector) {
                instance = this;
                this.changeDetector = changeDetector;
                this.url = 'https://example.com/a.media';
            }
            TestRoot.ctors = { selector: 'app-root', DI: [{ optional: true, tokenName: 'changeDetector' }] };
            TestRoot.view = (elementRef) => core.ViewParser.jit(elementRef, [{
                type: 1, name: tag, index: 0, isc: false,
                attr$: { src: { prop: 'url', once: false } }
            }], {});

            const el = await mount(TestRoot, 'app-root');
            await wait();
            assert.equal(el.querySelector(tag).getAttribute('src'), 'https://example.com/a.media');

            instance.url = 'https://example.com/b.media';
            instance.changeDetector.detectChanges();
            await wait();
            assert.equal(el.querySelector(tag).getAttribute('src'), 'https://example.com/b.media');
        });
    }
});
