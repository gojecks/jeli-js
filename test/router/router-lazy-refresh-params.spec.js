import assert from 'node:assert/strict';
import { router } from '../support/mount-router.mjs';

const tick = () => new Promise(resolve => setTimeout(resolve, 30));

describe('LocationService - refresh on a lazy child route', () => {
    const viewHandler = {
        isResolved: () => false,
        _loadModule: loader => loader ? loader().then(module => module.rootElement) : Promise.resolve(null),
        resolveViews: () => Promise.resolve()
    };

    function refreshOn(pathname) {
        const context = { pathname, search: '', hash: '', protocol: 'http:', hostname: 'localhost', host: 'localhost', port: '' };
        const service = new router.LocationService(viewHandler, router.PathStrategyService, context);
        service.initializeRoute(true);
        return tick().then(() => service);
    }

    before(() => {
        router.routeConfig.scrollTop = false;
        router.RouterModule.setRoutes([
            { name: 'lazyHome', url: '/lazy-home', fallback: true, views: { '^': function () { } } },
            { name: 'lazy-needs-param', url: '/lazy-needs-param/:id/details', views: { '^': function () { } } },
            {
                name: 'lazy-admin',
                url: '/lazy-admin/main',
                loadModule: () => {
                    router.RouterModule.lazyLoad({
                        name: 'lazy-admin',
                        views: { '^': function () { } },
                        children: [{
                            name: 'sub',
                            url: '/categories/:catId/topic/view/:topicId',
                            targetView: 'content',
                            component: function () { }
                        }]
                    });
                    return Promise.resolve({ rootElement: null });
                }
            },
            {
                name: 'lazy-query',
                url: '/lazy-query/main',
                loadModule: () => {
                    router.RouterModule.lazyLoad({
                        name: 'lazy-query',
                        views: { '^': function () { } },
                        children: [{
                            name: 'item',
                            url: '/items/:itemId',
                            targetView: 'content',
                            component: function () { }
                        }]
                    });
                    return Promise.resolve({ rootElement: null });
                }
            },
            {
                name: 'backoffice',
                url: '/other-lazy/main',
                loadModule: () => {
                    router.RouterModule.lazyLoad({
                        name: 'backoffice',
                        views: { '^': function () { } },
                        children: [{
                            name: 'item',
                            url: '/items/:itemId',
                            targetView: 'content',
                            component: function () { }
                        }]
                    });
                    return Promise.resolve({ rootElement: null });
                }
            }
        ]);
    });

    after(() => {
        router.routeConfig.scrollTop = true;
    });

    it('reads the url params when the route only registers after its module loads', async () => {
        const service = await refreshOn('/lazy-admin/main/categories/kCqQ6F/topic/view/uQ7kS9');
        assert.equal(service.currentRoute.name, 'lazy-admin.sub');
        assert.deepEqual({ ...service.currentRoute.route.params }, { catId: 'kCqQ6F', topicId: 'uQ7kS9' });
    });

    it('keeps the route and url when the url has a query string', async () => {
        const path = '/lazy-query/main/items/abc?tab=notes';
        const service = await refreshOn(path);
        assert.equal(service.currentRoute.name, 'lazy-query.item');
        assert.equal(service.lastVisited, path);
        assert.deepEqual({ ...service.currentRoute.route.params }, { itemId: 'abc', tab: 'notes' });
    });

    it('finds a lazy parent whose name differs from its first url segment', async () => {
        const service = await refreshOn('/other-lazy/main/items/abc');
        assert.equal(service.currentRoute.name, 'backoffice.item');
        assert.deepEqual({ ...service.currentRoute.route.params }, { itemId: 'abc' });
    });

    it('still lands on the fallback when no lazy parent matches the url', async () => {
        const service = await refreshOn('/other-lazy-not/main/items/abc');
        assert.equal(service.currentRoute.name, 'lazyHome');
    });

    it('stays in the lazy section when no child matches, and corrects the url', async () => {
        for (const path of ['/lazy-admin/main/nonsense', '/lazy-admin/main/categories/']) {
            const service = await refreshOn(path);
            assert.equal(service.currentRoute.name, 'lazy-admin');
            assert.equal(service.lastVisited, '/lazy-admin/main');
        }
    });

    it('stays in a lazy section whose name differs from its first url segment', async () => {
        const service = await refreshOn('/other-lazy/main/nonsense');
        assert.equal(service.currentRoute.name, 'backoffice');
        assert.equal(service.lastVisited, '/other-lazy/main');
    });

    it('does not land on a route that needs params it was not given', async () => {
        const service = await refreshOn('/lazy-needs-param/abc');
        assert.equal(service.currentRoute.name, 'lazyHome');
        assert.equal(service.lastVisited, '/lazy-home');
    });

    it('keeps explicit params over the url and fills in the rest', () => {
        const route = router.getRequiredRoute('/lazy-admin/main/categories/fromUrl/topic/view/uQ7kS9', { catId: 'explicit' });
        assert.deepEqual({ ...route.route.params }, { catId: 'explicit', topicId: 'uQ7kS9' });
    });

    it('still reads url params when no params are passed', () => {
        const route = router.getRequiredRoute('/lazy-admin/main/categories/kCqQ6F/topic/view/42');
        assert.deepEqual({ ...route.route.params }, { catId: 'kCqQ6F', topicId: 42 });
    });
});
