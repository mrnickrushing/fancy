// Which visitor a request came from, for the rate limits.
//
// The site sits behind Cloudflare and then Railway, so the address one hop
// back is Cloudflare's, shared by many visitors and changing between requests.
// Cloudflare names the visitor in a header, which is believed only when the
// request really came from Cloudflare: anyone can send that header to the
// Railway address directly.
const net = require('node:net');
const { ipKeyGenerator } = require('express-rate-limit');

// https://www.cloudflare.com/ips/ (read 2026-12-29). A range missing here only
// means those visitors share a limit, as everyone did before.
const RANGES = [
  '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18',
  '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17',
  '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
  '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32',
  '2a06:98c0::/29', '2c0f:f248::/32',
];
const family = (ip) => (net.isIPv6(ip) ? 'ipv6' : 'ipv4');
const cloudflare = new net.BlockList();
for (const range of RANGES) {
  const [ip, bits] = range.split('/');
  cloudflare.addSubnet(ip, Number(bits), family(ip));
}

function visitorIp(req) {
  const hop = req.ip || '';
  const named = req.headers['cf-connecting-ip'];
  return net.isIP(hop) && net.isIP(named) && cloudflare.check(hop, family(hop)) ? named : hop;
}

// The key express-rate-limit counts by. Its helper groups an IPv6 home as one.
const visitorKey = (req) => ipKeyGenerator(visitorIp(req));

module.exports = { visitorIp, visitorKey };
