/*
 * CSRF client support for the existing Jinja pages.
 *
 * Server-rendered POST forms already carry a hidden `csrf_token` field (added to
 * every template), so those work with JavaScript disabled. This file covers the
 * remaining cases:
 *
 *   1. any POST form rendered after page load gets the hidden field injected;
 *   2. fetch()/XHR writes to this origin get the `X-CSRF-Token` header, which is
 *      what the JSON API expects.
 *
 * The token is read from the <meta name="csrf-token"> tag in the layout and is
 * never written to localStorage or sessionStorage.
 */
(function () {
    'use strict';

    var UNSAFE = ['POST', 'PUT', 'PATCH', 'DELETE'];

    function metaToken() {
        var meta = document.querySelector('meta[name="csrf-token"]');
        return meta ? meta.getAttribute('content') : '';
    }

    function isUnsafe(method) {
        return UNSAFE.indexOf(String(method || 'GET').toUpperCase()) !== -1;
    }

    function sameOrigin(url) {
        if (!url) return true;
        try {
            return new URL(url, window.location.href).origin === window.location.origin;
        } catch (e) {
            return false;
        }
    }

    function injectInto(form) {
        if (!form || form.tagName !== 'FORM') return;
        if (String(form.getAttribute('method') || 'get').toLowerCase() !== 'post') return;
        if (form.querySelector('input[name="csrf_token"]')) return;
        var token = metaToken();
        if (!token) return;
        var input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'csrf_token';
        input.value = token;
        form.appendChild(input);
    }

    function injectAll(root) {
        var scope = root && root.querySelectorAll ? root : document;
        var forms = scope.querySelectorAll ? scope.querySelectorAll('form') : [];
        for (var i = 0; i < forms.length; i++) injectInto(forms[i]);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { injectAll(document); });
    } else {
        injectAll(document);
    }

    if (window.MutationObserver) {
        new MutationObserver(function (mutations) {
            for (var i = 0; i < mutations.length; i++) {
                var added = mutations[i].addedNodes;
                for (var j = 0; j < added.length; j++) {
                    var node = added[j];
                    if (!node || node.nodeType !== 1) continue;
                    if (node.tagName === 'FORM') injectInto(node);
                    else injectAll(node);
                }
            }
        }).observe(document.documentElement, { childList: true, subtree: true });
    }

    var nativeFetch = window.fetch;
    if (nativeFetch) {
        window.fetch = function (input, init) {
            init = init || {};
            var method = init.method || (input && input.method) || 'GET';
            var url = typeof input === 'string' ? input : (input && input.url);
            if (isUnsafe(method) && sameOrigin(url)) {
                var headers = new Headers(
                    init.headers || (input && input.headers) || undefined
                );
                if (!headers.has('X-CSRF-Token')) headers.set('X-CSRF-Token', metaToken());
                init = Object.assign({}, init, { headers: headers });
            }
            return nativeFetch.call(this, input, init);
        };
    }

    var nativeOpen = XMLHttpRequest.prototype.open;
    var nativeSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method) {
        this.__csrfMethod = method;
        this.__csrfUrl = arguments[1];
        return nativeOpen.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function () {
        if (isUnsafe(this.__csrfMethod) && sameOrigin(this.__csrfUrl)) {
            try { this.setRequestHeader('X-CSRF-Token', metaToken()); } catch (e) {}
        }
        return nativeSend.apply(this, arguments);
    };
})();
