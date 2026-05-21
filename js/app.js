/* PulseWatch — Main Application */
(function () {
  'use strict';

  let db, state;

  // ── Helpers ──────────────────────────────────────────────
  const $ = id => document.getElementById(id);
  const $$ = sel => document.querySelectorAll(sel);
  const el = (tag, cls, html) => { const e=document.createElement(tag); if(cls) e.className=cls; if(html) e.innerHTML=html; return e; };

  function ago(ts) {
    const s = Math.round((Date.now() - ts) / 1000);
    if (s < 60)   return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s/60)}m ago`;
    if (s < 86400)return `${Math.floor(s/3600)}h ago`;
    return `${Math.floor(s/86400)}d ago`;
  }
  function fmtDur(s) {
    if (s < 60)  return `${s}s`;
    if (s < 3600)return `${Math.floor(s/60)}m ${s%60}s`;
    return `${Math.floor(s/3600)}h ${Math.floor((s%3600)/60)}m`;
  }
  function fmtTime(ts) {
    return new Date(ts).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  }
  function fmtDate(ts) {
    return new Date(ts).toLocaleDateString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  }

  function statusBadge(s) {
    const map = { healthy:'b-green', warning:'b-yellow', failed:'b-red', missing:'b-gray', success:'b-green', never:'b-gray' };
    const lbl = { healthy:'Healthy', warning:'Warning', failed:'Failed', missing:'Missing', success:'Success', never:'Never' };
    return `<span class="badge ${map[s]||'b-gray'}">${lbl[s]||s}</span>`;
  }
  function typeBadge(t) {
    const map = { backup:'b-blue', task:'b-purple', ping:'b-green', api:'b-yellow', database:'b-blue' };
    return `<span class="badge ${map[t]||'b-gray'}">${t}</span>`;
  }
  function clientName(cid) {
    const c = db.clients.find(x => x.id === cid); return c ? c.name : cid;
  }
  function chanIcon(ch) {
    const m = {pagerduty:'🔴',slack:'💬',teams:'🟦',email:'✉️',webhook:'🔗',sms:'📱'};
    return m[ch] || '📣';
  }
  function trendArrow(t) {
    if (t === 'improving') return '<span class="text-green">↑</span>';
    if (t === 'degrading')  return '<span class="text-red">↓</span>';
    return '<span class="text-muted">→</span>';
  }

  function toast(msg, type='info', dur=3500) {
    const icons = {success:'✓',warning:'⚠',error:'✕',info:'ℹ'};
    const wrap = $('toast-wrap');
    const t = el('div',`toast ${type}`);
    t.innerHTML = `<span class="t-ico">${icons[type]||'ℹ'}</span><span>${msg}</span>`;
    wrap.appendChild(t);
    setTimeout(() => { t.classList.add('fade-out'); setTimeout(()=>t.remove(),350); }, dur);
  }

  // ── Navigation ───────────────────────────────────────────
  function navigate(view) {
    state.view = view;
    $$('.view').forEach(v => v.classList.remove('active'));
    $$('.nav-item').forEach(n => n.classList.remove('active'));
    const vEl = $(`view-${view}`); if (vEl) vEl.classList.add('active');
    $$('.nav-item').forEach(n => { if (n.dataset.view === view) n.classList.add('active'); });
    PW.Charts.destroyAll();
    renders[view]?.();
  }

  // ── Client filter ────────────────────────────────────────
  function currentMonitors() { return db.getByClient(state.client); }
  function currentAlerts()   { return db.getAlertsByClient(state.client); }
  function currentHealth()   { return db.healthScore(currentMonitors()); }

  function updateSidebarHealth() {
    const score = currentHealth();
    const scEl = document.querySelector('.health-mini .sc');
    const trEl = document.querySelector('.health-mini .tr');
    if (!scEl) return;
    scEl.className = 'sc ' + (score>=85?'good':score>=60?'warn':'bad');
    scEl.textContent = score;
    if (trEl) {
      const prev = score + Math.round((Math.random()-0.5)*4);
      const diff = score - prev;
      trEl.innerHTML = diff >= 0
        ? `<span class="text-green">↑ ${Math.abs(diff)}pts vs last week</span>`
        : `<span class="text-red">↓ ${Math.abs(diff)}pts vs last week</span>`;
    }
  }

  // ── DASHBOARD ────────────────────────────────────────────
  function renderDashboard() {
    const mons   = currentMonitors();
    const alerts = currentAlerts().slice(0, 25);
    const score  = currentHealth();
    const trend  = db.trend30;

    const h = mons.filter(m=>m.status==='healthy').length;
    const w = mons.filter(m=>m.status==='warning').length;
    const f = mons.filter(m=>m.status==='failed').length;
    const k = mons.filter(m=>m.status==='missing').length;
    const todayJobs = db.jobs.filter(j => j.startTime >= Date.now()-86400000).length;
    const sla = trend.slice(-7).reduce((a,b)=>a+b.successRate,0)/7;

    const v = $('view-dashboard'); if(!v) return;
    v.innerHTML = `
      <div class="ph">
        <div><h1>Dashboard</h1><div class="sub">Real-time overview · ${mons.length} monitors active</div></div>
        <div class="ph-actions">
          <div class="live-indicator"><div class="live-dot"></div>LIVE</div>
        </div>
      </div>

      <!-- Stat row -->
      <div class="g5 mb-4" id="stat-row">
        ${statCard('shield','ico-blue',mons.length,'Total Monitors','delta-na','All clients')}
        ${statCard('check-circle','ico-green',h,'Healthy',h===mons.length?'delta-up':'delta-na',`${Math.round(h/mons.length*100)}%`)}
        ${statCard('alert-triangle','ico-yellow',w,'Warning','delta-na',w>0?'Needs attention':'All clear')}
        ${statCard('x-circle','ico-red',f,'Failed',f>0?'delta-dn':'delta-na',f>0?'Action required':'All clear')}
        ${statCard('clock','ico-gray',k,'Missing','delta-na',k>0?'Check schedule':'All clear')}
      </div>

      <div class="g3 mb-4">
        <!-- Health score -->
        <div class="card flex-center" style="flex-direction:column;gap:6px">
          <div class="card-t">Overall Health</div>
          <div class="ring-wrap"><canvas id="ch-health"></canvas>
            <div class="ring-center"><div class="ring-num" style="color:var(--accent-green)">${score}</div><div class="ring-lbl">/ 100</div></div>
          </div>
          <div class="flex gap-2 items-center" style="font-size:.75rem;color:var(--text-secondary);margin-top:4px">
            ${score>=85?'<span class="text-green">↑ Excellent</span>':score>=70?'<span class="text-yellow">⚠ Fair</span>':'<span class="text-red">↓ Critical</span>'}
            &nbsp;— 7-day trend
          </div>
          <div class="divider w-full"></div>
          <div class="g2 w-full" style="text-align:center">
            <div><div style="font-size:1.3rem;font-weight:800">${todayJobs}</div><div style="font-size:.7rem;color:var(--text-secondary)">Jobs today</div></div>
            <div><div style="font-size:1.3rem;font-weight:800">${sla.toFixed(1)}%</div><div style="font-size:.7rem;color:var(--text-secondary)">7-day SLA</div></div>
          </div>
        </div>

        <!-- Trend chart -->
        <div class="card" style="grid-column:span 2">
          <div class="card-t">30-Day Success Rate
            <span class="cta"><div class="time-tabs"><button class="tt active" onclick="PW.App.navigate('reports')">View Report</button></div></span>
          </div>
          <div style="height:180px"><canvas id="ch-trend"></canvas></div>
        </div>
      </div>

      <div class="g2">
        <!-- Top issues -->
        <div class="card">
          <div class="card-t">Top Issues <span class="cta"><span class="badge b-red">${f+w} open</span></span></div>
          <table class="pw-table">
            <thead><tr><th>Monitor</th><th>Status</th><th>Last run</th></tr></thead>
            <tbody>
              ${mons.filter(m=>m.status!=='healthy').slice(0,8).map(m=>`
                <tr style="cursor:pointer" onclick="PW.App.openDrawer('${m.id}')">
                  <td>
                    <div class="fw-bold truncate" style="max-width:160px">${m.name}</div>
                    <div style="font-size:.65rem;color:var(--text-muted)">${clientName(m.clientId)}</div>
                  </td>
                  <td>${statusBadge(m.status)}</td>
                  <td style="color:var(--text-secondary);font-size:.78rem">${m.lastRun?ago(m.lastRun):'never'}</td>
                </tr>`).join('')||'<tr><td colspan="3" style="text-align:center;color:var(--text-muted);padding:20px">No issues 🎉</td></tr>'}
            </tbody>
          </table>
        </div>

        <!-- Alert feed -->
        <div class="card">
          <div class="card-t">Live Alerts
            <span class="cta"><button class="btn btn-ghost btn-sm" onclick="PW.App.navigate('alerts')">View all</button></span>
          </div>
          <div class="alert-feed" id="alert-feed">
            ${renderAlertItems(alerts.slice(0,15))}
          </div>
        </div>
      </div>`;

    PW.Charts.healthRing('ch-health', score);
    PW.Charts.trendLine('ch-trend', trend);
    updateSidebarHealth();
  }

  function statCard(icon, icoClass, val, label, deltaClass, deltaText) {
    const icons = {
      'shield':'🛡','check-circle':'✅','alert-triangle':'⚠️',
      'x-circle':'❌','clock':'🕐','activity':'📊',
    };
    return `<div class="stat-card">
      <div class="stat-ico ${icoClass}" style="font-size:1.2rem">${icons[icon]||'📌'}</div>
      <div>
        <div class="stat-val">${val}</div>
        <div class="stat-lbl">${label}</div>
        <div class="stat-delta ${deltaClass}">${deltaText}</div>
      </div>
    </div>`;
  }

  function renderAlertItems(alerts) {
    if (!alerts.length) return '<div style="padding:20px;text-align:center;color:var(--text-muted)">No alerts</div>';
    return alerts.map(a => `
      <div class="alert-item ${a.resolved?'resolved':a.severity}">
        <div class="adot ${a.resolved?'resolved':a.severity}"></div>
        <div class="abody">
          <div class="amon">${a.monitorName}</div>
          <div class="amsg">${a.message}</div>
        </div>
        <div class="atime">${ago(a.timestamp)}</div>
      </div>`).join('');
  }

  // ── MONITORS ─────────────────────────────────────────────
  function renderMonitors() {
    const v = $('view-monitors'); if (!v) return;
    const mons = currentMonitors();

    v.innerHTML = `
      <div class="ph">
        <div><h1>Monitors</h1><div class="sub">${mons.length} monitors across all groups</div></div>
        <div class="ph-actions">
          <button class="btn btn-secondary btn-sm" onclick="PW.App.exportCSV()">⬇ Export</button>
          <button class="btn btn-primary btn-sm">＋ Add Monitor</button>
        </div>
      </div>
      <div class="filter-bar" id="mon-filters">
        <span class="fc active" data-f="all">All (${mons.length})</span>
        <span class="fc fg" data-f="healthy">✓ Healthy (${mons.filter(m=>m.status==='healthy').length})</span>
        <span class="fc fy" data-f="warning">⚠ Warning (${mons.filter(m=>m.status==='warning').length})</span>
        <span class="fc fr" data-f="failed">✕ Failed (${mons.filter(m=>m.status==='failed').length})</span>
        <span class="fc fk" data-f="missing">? Missing (${mons.filter(m=>m.status==='missing').length})</span>
        <span class="fc" data-f="ai">🤖 AI Anomaly (${mons.filter(m=>m.aiAnomaly).length})</span>
      </div>
      <div class="monitors-grid" id="mon-grid">${renderMonitorCards(mons)}</div>`;

    $$('#mon-filters .fc').forEach(fc => {
      fc.addEventListener('click', () => {
        $$('#mon-filters .fc').forEach(x => x.classList.remove('active'));
        fc.classList.add('active');
        const f = fc.dataset.f;
        const filtered = f === 'all' ? mons
          : f === 'ai' ? mons.filter(m => m.aiAnomaly)
          : mons.filter(m => m.status === f);
        $('mon-grid').innerHTML = renderMonitorCards(filtered);
        renderMiniSparklines(filtered);
      });
    });
    renderMiniSparklines(mons);
  }

  function renderMonitorCards(mons) {
    if (!mons.length) return '<div class="empty-state"><h3>No monitors match</h3><p>Try changing the filter</p></div>';
    return mons.map(m => `
      <div class="monitor-card s-${m.status}" onclick="PW.App.openDrawer('${m.id}')">
        <div class="mc-head">
          <div class="mc-icon" style="background:${m.typeColor}22;color:${m.typeColor}">${typeEmoji(m.type)}</div>
          <div style="flex:1;min-width:0">
            <div class="mc-name truncate">${m.name}</div>
            <div class="mc-client">${clientName(m.clientId)} · ${m.schedule}</div>
          </div>
          ${m.aiAnomaly ? '<div class="ai-badge">🤖 AI</div>' : ''}
        </div>
        <div class="mc-meta">
          <div class="flex gap-2 items-center">
            <span class="dot dot-${m.status}"></span>
            ${statusBadge(m.status)}
          </div>
          <span style="color:var(--text-muted)">${m.lastRun?ago(m.lastRun):'Never'}</span>
        </div>
        <div class="mc-meta">
          <span>${typeBadge(m.type)}</span>
          <span class="text-secondary">${m.successRate7d}% 7d ${trendArrow(m.trend)}</span>
        </div>
        <div class="sparkline-wrap"><canvas id="sp-${m.id}" width="240" height="26"></canvas></div>
      </div>`).join('');
  }

  function renderMiniSparklines(mons) {
    setTimeout(() => {
      mons.forEach(m => {
        const c = document.getElementById(`sp-${m.id}`);
        if (c) PW.Charts.sparkline(`sp-${m.id}`, m.sparkline, m.status);
      });
    }, 50);
  }

  function typeEmoji(t) {
    return {backup:'💾',task:'⚙️',ping:'🏓',api:'🔌',database:'🗄️'}[t]||'📊';
  }

  // ── TIMELINE ─────────────────────────────────────────────
  function renderTimeline() {
    const v = $('view-timeline'); if (!v) return;
    const mons = currentMonitors();
    const now  = Date.now();
    const ranges = { '24h': 86400000, '7d': 7*86400000, '30d': 30*86400000 };
    let timeRange = ranges['7d'];

    function buildTimeline(range) {
      const start = now - range;
      return mons.map(m => {
        const mj = db.getMonitorJobs(m.id, 200).filter(j => j.startTime >= start);
        const segs = mj.map(j => {
          const left  = ((j.startTime - start) / range * 100).toFixed(2);
          const width = Math.max(0.3, ((j.endTime - j.startTime) / range * 100)).toFixed(2);
          return `<div class="tl-seg ${j.status}" style="left:${left}%;width:${width}%" title="${j.message} · ${fmtDate(j.startTime)}"></div>`;
        }).join('');
        return `<div class="timeline-row">
          <div class="tl-label" title="${m.name}">${m.name}</div>
          <div class="tl-track">${segs}</div>
          ${statusBadge(m.status)}
        </div>`;
      }).join('');
    }

    function buildHeatmap() {
      const hm = db.heatmap;
      const hours = Array.from({length:24}, (_,i) => i);
      let html = '<div class="hm-hour-row"><div></div>'
        + hours.map(h=>`<div class="hm-hlbl">${h}</div>`).join('') + '</div>';
      hm.forEach(row => {
        html += '<div class="hm-grid"><div class="hm-dlbl">' + row.day + '</div>';
        row.hours.forEach(cell => {
          const r = cell.rate;
          const bg = r === null ? 'var(--bg-elevated)'
            : `hsl(${Math.round(r * 1.2)},70%,${r > 50 ? 25 : 18}%)`;
          html += `<div class="hm-cell" style="background:${bg}" title="${row.day} ${cell.h}:00 — ${r===null?'No data':r+'% success'}"></div>`;
        });
        html += '</div>';
      });
      return html;
    }

    v.innerHTML = `
      <div class="ph">
        <div><h1>Timeline</h1><div class="sub">Visual history of all job runs</div></div>
        <div class="ph-actions">
          <div class="time-tabs">
            <button class="tt" data-r="24h">24h</button>
            <button class="tt active" data-r="7d">7d</button>
            <button class="tt" data-r="30d">30d</button>
          </div>
        </div>
      </div>
      <div class="card mb-3">
        <div class="card-t">Job Run Timeline</div>
        <div style="max-height:420px;overflow-y:auto" id="tl-rows">${buildTimeline(timeRange)}</div>
      </div>
      <div class="card">
        <div class="card-t">Success Heatmap <span style="font-weight:400;color:var(--text-muted)">— by day & hour (last 30 days)</span></div>
        <div class="heatmap-wrap">${buildHeatmap()}</div>
        <div class="flex gap-3 mt-2" style="font-size:.65rem;color:var(--text-muted);justify-content:flex-end">
          <span>■ <span style="color:hsl(120,70%,25%)">High success</span></span>
          <span>■ <span style="color:hsl(0,70%,18%)">High failure</span></span>
          <span>■ <span style="color:var(--bg-elevated)">No data</span></span>
        </div>
      </div>`;

    $$('#view-timeline .tt').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('#view-timeline .tt').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        $('tl-rows').innerHTML = buildTimeline(ranges[btn.dataset.r]);
      });
    });
  }

  // ── ALERTS ───────────────────────────────────────────────
  function renderAlerts() {
    const v = $('view-alerts'); if (!v) return;
    const alerts = currentAlerts();
    let filter = 'all';

    function buildTable(f) {
      const list = f === 'all' ? alerts
        : f === 'open' ? alerts.filter(a => !a.resolved)
        : alerts.filter(a => a.severity === f);
      if (!list.length) return '<div class="empty-state"><h3>No alerts match</h3></div>';
      return `<table class="pw-table"><thead><tr>
        <th>Severity</th><th>Monitor</th><th>Client</th><th>Message</th><th>Channel</th><th>Time</th><th>Status</th>
      </tr></thead><tbody>
        ${list.slice(0,60).map(a=>`<tr>
          <td>${statusBadge(a.severity)}</td>
          <td><span class="fw-bold">${a.monitorName}</span></td>
          <td style="color:var(--text-secondary)">${clientName(a.clientId)}</td>
          <td style="max-width:200px;font-size:.78rem;color:var(--text-secondary)">${a.message}</td>
          <td>${chanIcon(a.channel)} <span style="font-size:.75rem">${a.channel}</span></td>
          <td style="color:var(--text-muted);font-size:.75rem;white-space:nowrap">${ago(a.timestamp)}</td>
          <td>${a.resolved?'<span class="badge b-gray">Resolved</span>':'<span class="badge b-red">Open</span>'}</td>
        </tr>`).join('')}
      </tbody></table>`;
    }

    v.innerHTML = `
      <div class="ph">
        <div><h1>Alert Center</h1><div class="sub">${alerts.filter(a=>!a.resolved).length} open · ${alerts.length} total</div></div>
      </div>
      <div class="g2 mb-4">
        <div class="card">
          <div class="card-t">Alert Log</div>
          <div class="filter-bar">
            <span class="fc active" data-af="all">All</span>
            <span class="fc fr" data-af="critical">Critical</span>
            <span class="fc fy" data-af="warning">Warning</span>
            <span class="fc" data-af="open">Open</span>
          </div>
          <div id="alert-table">${buildTable('all')}</div>
        </div>
        <div>
          <div class="card mb-3">
            <div class="card-t">Routing Rules</div>
            ${db.alertRules.map(r=>`
              <div class="rule-item">
                <span class="rule-if">IF</span>
                <span class="rule-cond">${r.cond}</span>
                <span class="rule-arrow">→</span>
                <span class="rule-act">${chanIcon(r.ch)} ${r.act}</span>
              </div>`).join('')}
          </div>
          <div class="card">
            <div class="card-t">Notification Channels</div>
            <div class="ch-list">
              ${db.channels.map(ch=>`
                <div class="ch-item">
                  <div class="ch-icon" style="background:var(--bg-card)">${ch.emoji}</div>
                  <div>
                    <div class="ch-name">${ch.name}</div>
                    <div class="ch-detail">${ch.detail}</div>
                  </div>
                  <div class="ch-status">
                    ${ch.connected
                      ? '<span class="badge b-green">Connected</span>'
                      : '<span class="badge b-gray">Not set up</span>'}
                  </div>
                </div>`).join('')}
            </div>
          </div>
        </div>
      </div>`;

    $$('#view-alerts .fc[data-af]').forEach(fc => {
      fc.addEventListener('click', () => {
        $$('#view-alerts .fc[data-af]').forEach(x => x.classList.remove('active'));
        fc.classList.add('active');
        $('alert-table').innerHTML = buildTable(fc.dataset.af);
      });
    });
  }

  // ── REPORTS ──────────────────────────────────────────────
  function renderReports() {
    const v = $('view-reports'); if (!v) return;
    const mons = currentMonitors();
    const trend = db.trend30;
    const cs = db.clientStats;
    const overall = (trend.reduce((a,b)=>a+b.successRate,0)/trend.length).toFixed(1);
    const totalJobs = trend.reduce((a,b)=>a+b.total,0);
    const totalFail = trend.reduce((a,b)=>a+b.failed,0);

    v.innerHTML = `
      <div class="ph">
        <div><h1>Reports</h1><div class="sub">30-day performance analytics</div></div>
        <div class="ph-actions">
          <button class="btn btn-secondary btn-sm" onclick="PW.App.exportCSV()">⬇ Export CSV</button>
        </div>
      </div>

      <div class="g4 mb-4">
        <div class="card flex-center" style="flex-direction:column;text-align:center">
          <div style="font-size:2rem;font-weight:900;color:var(--accent-green)">${overall}%</div>
          <div style="font-size:.75rem;color:var(--text-secondary);margin-top:4px">Avg Success Rate</div>
        </div>
        <div class="card flex-center" style="flex-direction:column;text-align:center">
          <div style="font-size:2rem;font-weight:900;color:var(--accent-blue)">${totalJobs.toLocaleString()}</div>
          <div style="font-size:.75rem;color:var(--text-secondary);margin-top:4px">Total Jobs Run</div>
        </div>
        <div class="card flex-center" style="flex-direction:column;text-align:center">
          <div style="font-size:2rem;font-weight:900;color:var(--accent-red)">${totalFail.toLocaleString()}</div>
          <div style="font-size:.75rem;color:var(--text-secondary);margin-top:4px">Total Failures</div>
        </div>
        <div class="card flex-center" style="flex-direction:column;text-align:center">
          <div style="font-size:2rem;font-weight:900;color:var(--accent-purple)">${mons.filter(m=>m.aiAnomaly).length}</div>
          <div style="font-size:.75rem;color:var(--text-secondary);margin-top:4px">AI Anomalies</div>
        </div>
      </div>

      <div class="g2 mb-4">
        <div class="card">
          <div class="card-t">30-Day Success Rate Trend</div>
          <div style="height:200px"><canvas id="ch-trend-rep"></canvas></div>
        </div>
        <div class="card">
          <div class="card-t">Health by Client</div>
          <div style="height:200px"><canvas id="ch-sla"></canvas></div>
        </div>
      </div>

      <div class="g2 mb-4">
        <div class="card">
          <div class="card-t">Monitor Status Distribution</div>
          <div class="flex-center" style="height:180px">
            <canvas id="ch-pie" width="300" height="180"></canvas>
          </div>
        </div>
        <div class="card">
          <div class="card-t">Monitor Types</div>
          <div class="flex-center" style="height:180px">
            <canvas id="ch-types" width="300" height="180"></canvas>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-t">SLA Compliance by Client</div>
        ${cs.map(c => {
          const sla = (trend.reduce((a,b)=>a+b.successRate,0)/trend.length).toFixed(1);
          const pct  = parseFloat(sla);
          const col  = pct>=99?'var(--accent-green)':pct>=95?'var(--accent-yellow)':'var(--accent-red)';
          return `<div class="sla-item">
            <div class="sla-head">
              <span class="fw-bold">${c.name}</span>
              <span style="color:${col};font-weight:700">${sla}%</span>
            </div>
            <div class="sla-bar"><div class="sla-fill" style="width:${pct}%;background:${col}"></div></div>
            <div class="sla-note">Target: ${Math.max(...(db.monitors.filter(m=>m.clientId===c.id).map(m=>m.slaTarget)))}% · ${c.monitorCount} monitors</div>
          </div>`;
        }).join('')}
      </div>`;

    PW.Charts.trendLine('ch-trend-rep', trend);
    PW.Charts.slaChart('ch-sla', cs);
    PW.Charts.statusPie('ch-pie', mons);
    PW.Charts.typeChart('ch-types', mons);
  }

  // ── SETTINGS ─────────────────────────────────────────────
  function renderSettings() {
    const v = $('view-settings'); if (!v) return;
    v.innerHTML = `
      <div class="ph">
        <div><h1>Settings</h1><div class="sub">Configure PulseWatch to your environment</div></div>
      </div>
      <div class="g2">
        <div>
          <div class="card mb-3">
            <div class="settings-group">
              <div class="sg-title">Notifications</div>
              ${toggle('Alert on failure','Send immediate alert when any monitor fails',true)}
              ${toggle('Alert on recovery','Notify when a monitor recovers from failed state',true)}
              ${toggle('Daily digest','Send daily summary email at 07:00',false)}
              ${toggle('AI anomaly alerts','Alert when AI detects unusual patterns',true)}
              ${toggle('Missing check alerts','Alert when expected check-in is overdue',true)}
            </div>
            <div class="settings-group">
              <div class="sg-title">Thresholds</div>
              ${toggle('Custom SLA per monitor','Allow per-monitor SLA target overrides',true)}
              ${toggle('Consecutive failure escalation','Escalate after 3 consecutive failures',true)}
            </div>
          </div>
          <div class="card">
            <div class="settings-group">
              <div class="sg-title">API Access</div>
              <div class="s-row">
                <div>
                  <div class="s-lbl">API Key</div>
                  <div class="s-desc" style="font-family:monospace;font-size:.78rem;margin-top:4px;letter-spacing:.05em">pw_live_••••••••••••••••4f2a</div>
                </div>
                <button class="btn btn-secondary btn-sm">Regenerate</button>
              </div>
              <div class="s-row">
                <div><div class="s-lbl">Webhook Endpoint</div><div class="s-desc">Receive results via POST</div></div>
                <button class="btn btn-secondary btn-sm">Configure</button>
              </div>
            </div>
          </div>
        </div>
        <div>
          <div class="card mb-3">
            <div class="settings-group">
              <div class="sg-title">Integrations</div>
              ${db.integrations.map(i=>`
                <div class="s-row">
                  <div>
                    <div class="s-lbl">${i.name}</div>
                    <div class="s-desc">${i.category}</div>
                  </div>
                  ${i.connected
                    ? '<span class="badge b-green">Connected</span>'
                    : '<button class="btn btn-secondary btn-sm">Connect</button>'}
                </div>`).join('')}
            </div>
          </div>
          <div class="card">
            <div class="settings-group">
              <div class="sg-title">Keyboard Shortcuts</div>
              <div class="s-row"><div class="s-lbl">Go to Dashboard</div><div><kbd class="kbd">G</kbd> <kbd class="kbd">D</kbd></div></div>
              <div class="s-row"><div class="s-lbl">Go to Monitors</div><div><kbd class="kbd">G</kbd> <kbd class="kbd">M</kbd></div></div>
              <div class="s-row"><div class="s-lbl">Go to Timeline</div><div><kbd class="kbd">G</kbd> <kbd class="kbd">T</kbd></div></div>
              <div class="s-row"><div class="s-lbl">Go to Alerts</div><div><kbd class="kbd">G</kbd> <kbd class="kbd">A</kbd></div></div>
              <div class="s-row"><div class="s-lbl">Focus search</div><div><kbd class="kbd">/</kbd></div></div>
            </div>
          </div>
        </div>
      </div>`;
  }

  function toggle(lbl, desc, checked) {
    return `<div class="s-row">
      <div><div class="s-lbl">${lbl}</div><div class="s-desc">${desc}</div></div>
      <label class="toggle"><input type="checkbox" ${checked?'checked':''}><span class="toggle-sl"></span></label>
    </div>`;
  }

  // ── CLIENTS VIEW ─────────────────────────────────────────
  function renderClients() {
    const v = $('view-clients'); if (!v) return;
    v.innerHTML = `
      <div class="ph">
        <div><h1>Clients</h1><div class="sub">${db.clientStats.length} managed environments</div></div>
        <div class="ph-actions"><button class="btn btn-primary btn-sm">＋ Add Client</button></div>
      </div>
      <div class="g3">
        ${db.clientStats.map(c => {
          const score = c.healthScore;
          const col   = score>=85?'var(--accent-green)':score>=60?'var(--accent-yellow)':'var(--accent-red)';
          return `<div class="card" style="cursor:pointer" onclick="PW.App.switchClient('${c.id}')">
            <div class="card-t">
              <span style="display:flex;align-items:center;gap:8px">
                <span style="width:10px;height:10px;border-radius:50%;background:${c.color};display:inline-block"></span>
                ${c.name}
              </span>
              <span class="cta" style="font-size:.7rem;color:var(--text-muted)">${c.industry}</span>
            </div>
            <div class="flex gap-3 mb-3">
              <div style="font-size:2.2rem;font-weight:900;color:${col}">${score}</div>
              <div style="margin-top:6px">
                <div style="font-size:.75rem;color:var(--text-secondary)">Health Score</div>
                <div style="font-size:.7rem;color:${col}">${score>=85?'Excellent':score>=70?'Good':score>=50?'Fair':'Critical'}</div>
              </div>
            </div>
            <div class="g4" style="text-align:center;font-size:.72rem">
              <div><div class="text-green fw-bold">${c.healthy}</div><div class="text-muted">Healthy</div></div>
              <div><div class="text-yellow fw-bold">${c.warning}</div><div class="text-muted">Warning</div></div>
              <div><div class="text-red fw-bold">${c.failed}</div><div class="text-muted">Failed</div></div>
              <div><div class="text-muted fw-bold">${c.missing}</div><div class="text-muted">Missing</div></div>
            </div>
            <div class="divider"></div>
            <div style="font-size:.75rem;color:var(--text-secondary)">${c.monitorCount} monitors · <span style="color:var(--accent-blue)">View all →</span></div>
          </div>`;
        }).join('')}
      </div>`;
  }

  const renders = {
    dashboard: renderDashboard,
    monitors:  renderMonitors,
    timeline:  renderTimeline,
    alerts:    renderAlerts,
    reports:   renderReports,
    settings:  renderSettings,
    clients:   renderClients,
  };

  // ── Detail Drawer ────────────────────────────────────────
  function openDrawer(monitorId) {
    const m = db.getMonitor(monitorId); if (!m) return;
    const jobs = db.getMonitorJobs(monitorId, 30);
    const overlay = $('overlay');
    const drawer  = $('drawer');
    const body    = $('drawer-body');

    const score = m.successRate7d;
    const col   = m.status==='healthy'?'var(--accent-green)':m.status==='warning'?'var(--accent-yellow)':m.status==='failed'?'var(--accent-red)':'var(--accent-gray)';

    body.innerHTML = `
      <div class="drawer-head" style="padding:0 0 16px">
        <div class="mc-icon" style="background:${m.typeColor}22;color:${m.typeColor};width:40px;height:40px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:1.2rem;flex-shrink:0">${typeEmoji(m.type)}</div>
        <div style="flex:1;min-width:0">
          <div class="fw-bold" style="font-size:.9375rem">${m.name}</div>
          <div style="font-size:.72rem;color:var(--text-muted)">${clientName(m.clientId)} · ${m.schedule}</div>
        </div>
        <button class="drawer-close" onclick="PW.App.closeDrawer()">✕</button>
      </div>

      <div class="flex gap-2 mb-3" style="flex-wrap:wrap">
        ${statusBadge(m.status)} ${typeBadge(m.type)}
        <span class="badge b-blue">SLA ${m.slaTarget}%</span>
        ${m.aiAnomaly?'<div class="ai-badge">🤖 AI Anomaly Detected</div>':''}
        <span class="badge ${m.trend==='improving'?'b-green':m.trend==='degrading'?'b-red':'b-gray'}">
          ${trendArrow(m.trend)} ${m.trend}
        </span>
      </div>

      ${m.aiAnomaly?`
        <div class="insight mb-3">
          <span class="insight-ico">🤖</span>
          <div class="insight-txt">
            <strong>AI Insight:</strong> This monitor's failure rate has deviated significantly from its 7-day baseline.
            Consider reviewing job logs and checking for infrastructure changes.
          </div>
        </div>`:''}

      <div class="drawer-sec">
        <div class="drawer-sec-t">Last 14 Job Durations</div>
        <div style="height:120px"><canvas id="ch-drawer-dur"></canvas></div>
      </div>

      <div class="drawer-sec">
        <div class="drawer-sec-t">Statistics</div>
        <div class="g2">
          <div class="card" style="text-align:center;padding:12px">
            <div style="font-size:1.4rem;font-weight:900;color:${col}">${score}%</div>
            <div style="font-size:.7rem;color:var(--text-secondary)">7-day success</div>
          </div>
          <div class="card" style="text-align:center;padding:12px">
            <div style="font-size:1.4rem;font-weight:900">${fmtDur(m.lastDuration)}</div>
            <div style="font-size:.7rem;color:var(--text-secondary)">Last duration</div>
          </div>
        </div>
        ${m.lastDataSize?`<div style="margin-top:10px;font-size:.8rem;color:var(--text-secondary)">Last backup size: <strong>${m.lastDataSize} GB</strong></div>`:''}
      </div>

      <div class="drawer-sec">
        <div class="drawer-sec-t">Recent Job History</div>
        <table class="pw-table">
          <thead><tr><th>Time</th><th>Status</th><th>Duration</th><th>Message</th></tr></thead>
          <tbody>
            ${jobs.slice(0,8).map(j=>`
              <tr>
                <td style="white-space:nowrap;font-size:.75rem">${fmtTime(j.startTime)}<br><span style="color:var(--text-muted)">${new Date(j.startTime).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</span></td>
                <td>${statusBadge(j.status)}</td>
                <td style="color:var(--text-secondary)">${fmtDur(j.duration)}</td>
                <td style="font-size:.72rem;color:var(--text-muted);max-width:130px">${j.message}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>

      <div class="drawer-sec">
        <div class="drawer-sec-t">Actions</div>
        <div class="flex gap-2" style="flex-wrap:wrap">
          <button class="btn btn-secondary btn-sm">▶ Run Now</button>
          <button class="btn btn-secondary btn-sm">📖 Runbook</button>
          <button class="btn btn-secondary btn-sm">✏ Edit</button>
          <button class="btn btn-secondary btn-sm">🔕 Mute Alerts</button>
        </div>
      </div>`;

    $('drawer-body').innerHTML = '';
    $('drawer-body').appendChild(document.createRange().createContextualFragment(body.innerHTML));
    overlay.classList.add('open');
    drawer.classList.add('open');
    setTimeout(() => PW.Charts.durationChart('ch-drawer-dur', jobs), 100);
  }

  function closeDrawer() {
    $('overlay').classList.remove('open');
    $('drawer').classList.remove('open');
  }

  // ── Export CSV ───────────────────────────────────────────
  function exportCSV() {
    const mons = currentMonitors();
    const rows = [['Name','Client','Type','Status','Schedule','Success Rate 7d','Last Run','SLA Target']];
    mons.forEach(m => rows.push([
      m.name, clientName(m.clientId), m.type, m.status,
      m.schedule, m.successRate7d + '%',
      m.lastRun ? new Date(m.lastRun).toISOString() : 'never',
      m.slaTarget + '%',
    ]));
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    a.download = 'pulsewatch-export.csv';
    a.click();
    toast('Export started', 'success');
  }

  // ── Client Switch ────────────────────────────────────────
  function switchClient(cid) {
    state.client = cid;
    const sel = $('client-select'); if (sel) sel.value = cid;
    navigate(state.view);
    const name = cid === 'all' ? 'All Clients' : db.clients.find(c=>c.id===cid)?.name||cid;
    toast(`Switched to ${name}`, 'info');
  }

  // ── Live Simulation ───────────────────────────────────────
  function startLiveSimulation() {
    const statuses = ['healthy','warning','failed','missing'];
    const rndMon = () => db.monitors[Math.floor(Math.random() * db.monitors.length)];
    setInterval(() => {
      const m = rndMon();
      const prev = m.status;
      // Mostly keep healthy, occasionally flip
      const roll = Math.random();
      if (roll < 0.6) m.status = 'healthy';
      else if (roll < 0.78) m.status = 'warning';
      else if (roll < 0.9) m.status = 'failed';
      else m.status = 'missing';

      if (prev !== m.status) {
        const feed = $('alert-feed');
        if (feed && state.view === 'dashboard') {
          const item = el('div', `alert-item ${m.status === 'healthy' ? 'info' : m.status === 'failed' ? 'critical' : 'warning'}`);
          item.innerHTML = `
            <div class="adot ${m.status==='healthy'?'info':m.status==='failed'?'critical':'warning'}"></div>
            <div class="abody">
              <div class="amon">${m.name}</div>
              <div class="amsg">${m.status==='healthy'?'Recovered successfully':'Status changed to '+m.status}</div>
            </div>
            <div class="atime">just now</div>`;
          feed.insertBefore(item, feed.firstChild);
          if (feed.children.length > 20) feed.removeChild(feed.lastChild);
        }

        if (m.status === 'failed') {
          toast(`❌ ${m.name} — job failed`, 'error', 4000);
        } else if (m.status === 'healthy' && prev === 'failed') {
          toast(`✓ ${m.name} — recovered`, 'success', 3000);
        }

        updateSidebarHealth();
      }
    }, 8000);
  }

  // ── Keyboard shortcuts ────────────────────────────────────
  let lastKey = null;
  function initKeyboard() {
    document.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.key === '/') { e.preventDefault(); document.querySelector('.topbar-search input')?.focus(); return; }
      if (lastKey === 'g' || lastKey === 'G') {
        const map = { d:'dashboard', m:'monitors', t:'timeline', a:'alerts', r:'reports', s:'settings', c:'clients' };
        if (map[e.key.toLowerCase()]) navigate(map[e.key.toLowerCase()]);
      }
      lastKey = e.key;
      setTimeout(() => { lastKey = null; }, 1500);
    });
  }

  // ── Search ────────────────────────────────────────────────
  function initSearch() {
    const inp = document.querySelector('.topbar-search input');
    if (!inp) return;
    inp.addEventListener('input', e => {
      const q = e.target.value.toLowerCase().trim();
      if (!q) return;
      const hits = db.monitors.filter(m =>
        m.name.toLowerCase().includes(q) || m.type.toLowerCase().includes(q)
      );
      if (hits.length > 0) {
        navigate('monitors');
        setTimeout(() => {
          const grid = $('mon-grid');
          if (grid) grid.innerHTML = renderMonitorCards(hits);
          renderMiniSparklines(hits);
        }, 100);
      }
    });
    inp.addEventListener('blur', () => {
      setTimeout(() => { if (inp.value === '') navigate(state.view); }, 200);
    });
  }

  // ── Bootstrap ────────────────────────────────────────────
  function init() {
    db = PW.Data.init();
    state = { view: 'dashboard', client: 'all' };

    // Populate client switcher
    const sel = $('client-select');
    if (sel) {
      db.clients.forEach(c => {
        const o = document.createElement('option');
        o.value = c.id; o.textContent = c.name;
        sel.appendChild(o);
      });
      sel.addEventListener('change', () => switchClient(sel.value));
    }

    // Nav items
    $$('.nav-item[data-view]').forEach(n => {
      n.addEventListener('click', () => navigate(n.dataset.view));
    });

    // Drawer close
    $('overlay')?.addEventListener('click', closeDrawer);

    // Alert badge
    const openAlerts = db.alerts.filter(a => !a.resolved).length;
    const alertBadge = document.querySelector('.nav-item[data-view="alerts"] .nbadge');
    if (alertBadge) alertBadge.textContent = openAlerts > 99 ? '99+' : openAlerts;

    initKeyboard();
    initSearch();
    startLiveSimulation();
    navigate('dashboard');
  }

  window.PW = window.PW || {};
  window.PW.App = { navigate, openDrawer, closeDrawer, exportCSV, switchClient, init };
  document.addEventListener('DOMContentLoaded', init);
})();
