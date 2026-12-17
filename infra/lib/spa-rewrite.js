// CloudFront Function (cloudfront-js-2.0), viewer request.
// The app uses client-side routing, so /find-help, /results and the like have no file in S3.
// Send any path whose last segment has no file extension to /index.html. Real files
// (/assets/index-abc.js, /favicon.svg) pass through, so a missing file still fails (S3 answers 403
// through Origin Access Control) instead of getting a 200 with the app page, as a blanket
// 403/404-to-index.html error rule would do.
function handler(event) {
  var request = event.request;
  var uri = request.uri;
  var last = uri.substring(uri.lastIndexOf("/") + 1);
  if (last.indexOf(".") === -1) {
    request.uri = "/index.html";
  }
  return request;
}
