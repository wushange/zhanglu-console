const express = require('express');
const crypto = require('crypto');
const { exec } = require('child_process');
const app = express();
const PORT = 3456;

app.use(express.json());
app.use(express.static('public'));

// 美发宝授权码生成
app.post('/api/generate-license', (req, res) => {
  const { machineId } = req.body || {};
  if (!machineId || !/^[A-F0-9]{12}$/.test(machineId)) {
    return res.json({ success: false, error: '机器码格式错误，需 12 位大写十六进制' });
  }
  const secret = 'meifabao-2026!';
  const hash = crypto.createHash('sha256').update(machineId + secret).digest('hex').toUpperCase();
  res.json({ success: true, data: { machine_id: machineId, license_key: hash.slice(0, 12) } });
});

// ping 服务器
app.post('/api/ping', (req, res) => {
  const { host } = req.body || {};
  if (!host) return res.json({ success: false, error: '缺少 host' });
  let done = false;
  const reply = (ok, data) => { if (done) return; done = true; res.json({ success: ok, data }); };

  // 优先 HTTP 检测
  const https = require('https');
  const hreq = https.get(`https://${host}/health`, { timeout: 5000 }, (r) => {
    reply(true, { status: '✅ 正常', time: `HTTP ${r.statusCode}` });
  });
  hreq.on('timeout', () => { hreq.destroy(); pingFallback(host, reply); });
  hreq.on('error', () => pingFallback(host, reply));
});

function pingFallback(host, reply) {
  require('child_process').exec(`ping -c 1 -t 5 ${host.replace(/[^a-zA-Z0-9.-]/g,'')}`, { timeout: 6000 }, (err, stdout) => {
    if (err) return reply(false, 'ping 不通');
    const line = stdout.split('\n').find(l => l.includes('time=') || l.includes('time<'));
    reply(true, { status: '✅ 连通', time: (line || '').trim() });
  });
}

// 鹿鉴 API 代理（避免跨域）
app.all('/api/lujian/*', (req, res) => {
  const target = req.url.replace('/api/lujian', '/api/admin');
  const options = {
    hostname: 'lujian.zhanglu.tech',
    port: 443,
    path: target,
    method: req.method,
    headers: { 'content-type': 'application/json' },
  };
  if (req.method === 'POST' && req.body) options.headers['content-type'] = 'application/json';
  const proxy = require('https').request(options, (proxyRes) => {
    let body = '';
    proxyRes.on('data', c => body += c);
    proxyRes.on('end', () => {
      try {
        res.status(proxyRes.statusCode).json(JSON.parse(body));
      } catch {
        res.status(proxyRes.statusCode).send(body);
      }
    });
  });
  proxy.on('error', () => res.status(502).json({ success: false, error: '代理失败' }));
  if (req.method === 'POST') proxy.write(JSON.stringify(req.body));
  proxy.end();
});

app.listen(PORT, () => {
  console.log(`\n  🏢 掌鹿科技工作台已启动`);
  console.log(`  ───────────────────────────`);
  console.log(`  打开浏览器访问:`);
  console.log(`  http://localhost:${PORT}\n`);
});
