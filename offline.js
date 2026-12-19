/* 각 페이지가 불러, 오프라인 실행용 서비스 워커(sw.js)를 등록한다. */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
