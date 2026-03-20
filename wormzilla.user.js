// ==UserScript==
// @name         Wormzilla Preimum ByPass
// @namespace    http://tampermonkey.net/
// @version      2.1
// @description  nothing
// @author       none
// @match        https://wormzilla.io/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const TARGET = '/api/login/';
    const PREMIUM_DATE = "2026-03-30T21:00:00+00:00"; // تنسيق ISO أكثر أمانًا.

    // 1. استرجاع المعترض
    const realFetch = window.fetch;
    window.fetch = async function (...args) {
        const res = await realFetch.apply(this, args);
        const url = args[0]?.url || args[0];

        if (url && url.toString().includes(TARGET)) {
            const json = await res.json();

            // استهدف كلاً من json.data و premium داخل ملف json المباشر.
            if (json.data) json.data.premium = PREMIUM_DATE;
            if (json.premium !== undefined) json.premium = PREMIUM_DATE;
            if (json.is_premium !== undefined) json.is_premium = true;

            console.log("✅ تم الكشف عن عملية جلب البيانات، وتم حقن البيانات المميزة.");

            return new Response(JSON.stringify(json), {
                status: res.status,
                headers: res.headers
            });
        }
        return res;
    };

    // 2. معترض XHR (تصميم أكثر متانة)
    const RealXHR = window.XMLHttpRequest;
    window.XMLHttpRequest = function() {
        const xhr = new RealXHR();
        const open = xhr.open;

        xhr.open = function(method, url) {
            this._url = url; // إخفاء عنوان URL
            return open.apply(this, arguments);
        };

        xhr.addEventListener('readystatechange', function() {
            if (this.readyState === 4 && this._url.includes(TARGET)) {
                try {
                    let responseData = JSON.parse(this.responseText);

                    // التلاعب بالبيانات.
                    if (responseData.data) responseData.data.premium = PREMIUM_DATE;
                    if (responseData.premium !== undefined) responseData.premium = PREMIUM_DATE;

                    // تجاوز الكائن نفسه (بدلاً من دالة الجلب/التعيين)
                    Object.defineProperty(this, 'responseText', { value: JSON.stringify(responseData) });
                    Object.defineProperty(this, 'response', { value: JSON.stringify(responseData) });

                    console.log("✅ تم الكشف عن XHR، وتم حقن Premium.");
                } catch (e) { /* تخطَّ هذه الخطوة إذا لم يكن الملف بصيغة JSON */ }
            }
        });

        return xhr;
    };
})();
