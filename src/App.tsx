import { useState } from 'react';

type Tab = 'lujian' | 'meifabao' | 'server';

export default function App() {
  const [tab, setTab] = useState<Tab>('lujian');

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h1>掌鹿科技</h1>
          <span className="sidebar-subtitle">工作台 v0.1</span>
        </div>
        <nav className="sidebar-nav">
          <button
            className={`nav-btn ${tab === 'lujian' ? 'active' : ''}`}
            onClick={() => setTab('lujian')}
          >
            <span className="nav-icon">📋</span>
            <span>鹿鉴</span>
          </button>
          <button
            className={`nav-btn ${tab === 'meifabao' ? 'active' : ''}`}
            onClick={() => setTab('meifabao')}
          >
            <span className="nav-icon">💇</span>
            <span>美发宝</span>
          </button>
          <button
            className={`nav-btn ${tab === 'server' ? 'active' : ''}`}
            onClick={() => setTab('server')}
          >
            <span className="nav-icon">🖥️</span>
            <span>服务器</span>
          </button>
        </nav>
        <div className="sidebar-footer">
          哈尔滨掌鹿科技有限公司
        </div>
      </aside>
      <main className="main">
        {tab === 'lujian' && <LujianDashboard />}
        {tab === 'meifabao' && <MeifabaoKeygen />}
        {tab === 'server' && <ServerStatus />}
      </main>
    </div>
  );
}

/* ========== 鹿鉴看板 ========== */
const API_BASE = 'https://lujian.zhanglu.tech/api/admin';

function LujianDashboard() {
  const [token, setToken] = useState(localStorage.getItem('lujian_token') || '');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<any>(null);

  const login = async () => {
    setLoading(true);
    setError('');
    try {
      const r = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const j = await r.json();
      if (!j.success) { setError(j.error || '登录失败'); return; }
      setToken(j.data.token);
      localStorage.setItem('lujian_token', j.data.token);
      fetchDashboard(j.data.token);
    } catch (e: any) {
      setError('网络错误: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchDashboard = async (t?: string) => {
    const tk = t || token;
    if (!tk) return;
    setLoading(true);
    setError('');
    try {
      const r = await fetch(`${API_BASE}/dashboard`, {
        headers: { Authorization: `Bearer ${tk}` },
      });
      const j = await r.json();
      if (!j.success) { setError(j.error || '获取数据失败'); return; }
      setData(j.data);
    } catch (e: any) {
      setError('网络错误: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="page">
        <h2>鹿鉴管理后台</h2>
        <div className="card login-card">
          <input placeholder="用户名" value={username} onChange={e => setUsername(e.target.value)} />
          <input type="password" placeholder="密码" value={password} onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && login()} />
          {error && <div className="error-msg">{error}</div>}
          <button className="btn-primary" onClick={login} disabled={loading}>
            {loading ? '登录中...' : '登录'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>鹿鉴运营看板</h2>
        <div className="header-actions">
          <button className="btn-secondary" onClick={() => fetchDashboard()}>刷新</button>
          <button className="btn-secondary" onClick={() => { setToken(''); localStorage.removeItem('lujian_token'); }}>退出</button>
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}
      {loading && !data && <div className="loading">加载中...</div>}

      {data && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">总用户</div>
              <div className="stat-value">{data.stats.totalUsers}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">活跃用户</div>
              <div className="stat-value">{data.stats.activeUsers}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">审查总数</div>
              <div className="stat-value">{data.stats.totalReviews}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">总收入</div>
              <div className="stat-value">¥{(data.stats.totalRevenue / 100).toFixed(2)}</div>
            </div>
          </div>

          <h3>今日数据</h3>
          <div className="stats-grid">
            <div className="stat-card today">
              <div className="stat-label">今日新用户</div>
              <div className="stat-value">{data.today.newUsers}</div>
            </div>
            <div className="stat-card today">
              <div className="stat-label">今日审查</div>
              <div className="stat-value">{data.today.reviews}</div>
            </div>
            <div className="stat-card today">
              <div className="stat-label">今日收入</div>
              <div className="stat-value">¥{(data.today.revenue / 100).toFixed(2)}</div>
            </div>
          </div>

          {data.trend && (
            <>
              <h3>近7天趋势</h3>
              <div className="trend-table-wrap">
                <table className="trend-table">
                  <thead>
                    <tr>
                      <th>日期</th>
                      <th>审查数</th>
                      <th>收入</th>
                      <th>新用户</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.trend.map((d: any, i: number) => (
                      <tr key={i}>
                        <td>{d.date}</td>
                        <td>{d.reviews}</td>
                        <td>¥{(d.revenue / 100).toFixed(2)}</td>
                        <td>{d.newUsers}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

/* ========== 美发宝授权码生成 ========== */
function MeifabaoKeygen() {
  const [mid, setMid] = useState('');
  const [result, setResult] = useState<{ machine_id: string; license_key: string } | null>(null);

  const generate = async () => {
    if (mid.length !== 12) return;
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const r: any = await invoke('generate_license', { machineId: mid.toUpperCase() });
      setResult(r);
    } catch (e) {
      // fallback: 如果不在tauri环境, 用浏览器端算
      const encoder = new TextEncoder();
      const data = encoder.encode(mid.toUpperCase() + 'meifabao-2026!');
      const hash = await crypto.subtle.digest('SHA-256', data);
      const hex = Array.from(new Uint8Array(hash)).map(b => b.toString(16).toUpperCase().padStart(2, '0')).join('');
      setResult({ machine_id: mid.toUpperCase(), license_key: hex.slice(0, 12) });
    }
  };

  return (
    <div className="page">
      <h2>美发宝授权码生成器</h2>
      <p className="page-desc">输入客户机器码（12位大写十六进制），生成对应的激活码</p>

      <div className="card">
        <label className="input-label">机器码</label>
        <div className="input-row">
          <input
            placeholder="输入 12 位机器码，如 E6854C20E283"
            value={mid}
            onChange={e => setMid(e.target.value.toUpperCase().replace(/[^A-F0-9]/g, '').slice(0, 12))}
            onKeyDown={e => e.key === 'Enter' && generate()}
            maxLength={12}
            className="mono-input"
          />
          <button className="btn-primary" onClick={generate} disabled={mid.length !== 12}>
            生成激活码
          </button>
        </div>
      </div>

      {result && (
        <div className="result-card">
          <div className="result-row">
            <span className="result-label">机器码</span>
            <code className="mono">{result.machine_id}</code>
            <button className="btn-small" onClick={() => navigator.clipboard.writeText(result.machine_id)}>复制</button>
          </div>
          <div className="result-row highlight">
            <span className="result-label">激活码</span>
            <code className="mono big">{result.license_key}</code>
            <button className="btn-small" onClick={() => navigator.clipboard.writeText(result.license_key)}>复制</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ========== 服务器状态 ========== */
function ServerStatus() {
  const [results, setResults] = useState<{ host: string; label: string; status: string; time?: string }[]>([]);
  const [pinging, setPinging] = useState(false);

  const servers = [
    { host: '81.70.246.183', label: '主服务器（建站）' },
    { host: 'lujian.zhanglu.tech', label: '鹿鉴 API' },
    { host: 'zhanglu.tech', label: '企业官网' },
  ];

  const pingAll = async () => {
    setPinging(true);
    const rs = await Promise.all(servers.map(async (s) => {
      try {
        // 先尝试 HTTP 健康检查
        if (s.host === 'lujian.zhanglu.tech') {
          const r = await fetch(`https://${s.host}/health`);
          if (r.ok) return { ...s, status: '✅ 正常', time: 'HTTP 200' };
        } else if (s.host === 'zhanglu.tech') {
          const r = await fetch(`https://${s.host}`);
          if (r.ok) return { ...s, status: '✅ 正常', time: 'HTTP 200' };
        }
      } catch {}
      // fallback: 用 Rust ping 命令
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const result: string = await invoke('ping_server', { host: s.host });
        return { ...s, status: '✅ 正常', time: result };
      } catch (e: any) {
        return { ...s, status: '❌ 异常', time: e.toString() };
      }
    }));
    setResults(rs);
    setPinging(false);
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2>服务器状态</h2>
        <button className="btn-primary" onClick={pingAll} disabled={pinging}>
          {pinging ? '检测中...' : '检测全部'}
        </button>
      </div>

      <div className="server-list">
        {servers.map((s, i) => {
          const r = results[i];
          return (
            <div key={i} className={`server-card ${r ? (r.status.includes('✅') ? 'ok' : 'err') : ''}`}>
              <div className="server-info">
                <span className="server-label">{s.label}</span>
                <span className="server-host">{s.host}</span>
              </div>
              <div className="server-status-info">
                {r ? (
                  <>
                    <span className="server-status-text">{r.status}</span>
                    {r.time && <span className="server-time">{r.time}</span>}
                  </>
                ) : (
                  <span className="server-status-text dim">待检测</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
