/* PulseWatch — Mock Data Engine */
const PW = window.PW || {};

PW.Data = (function () {
  const CLIENTS = [
    { id: 'all', name: 'All Clients', color: '#3b82f6' },
    { id: 'c1',  name: 'Apex Manufacturing',  industry: 'Manufacturing', color: '#10b981' },
    { id: 'c2',  name: 'Meridian Financial',  industry: 'Finance',       color: '#f59e0b' },
    { id: 'c3',  name: 'SkyBridge Logistics', industry: 'Logistics',     color: '#8b5cf6' },
    { id: 'c4',  name: 'NovaCare Health',     industry: 'Healthcare',    color: '#ef4444' },
    { id: 'c5',  name: 'Cobalt Tech Group',   industry: 'Technology',    color: '#06b6d4' },
  ];

  const DEFS = [
    { id:'m01',clientId:'c1',name:'SQL Server Full Backup',       type:'backup',  schedule:'Daily 01:00',slaTarget:99.5, crit:'critical' },
    { id:'m02',clientId:'c1',name:'File Server Differential',     type:'backup',  schedule:'Daily 03:00',slaTarget:99.0, crit:'high' },
    { id:'m03',clientId:'c1',name:'ERP System Backup',            type:'backup',  schedule:'Daily 02:30',slaTarget:99.9, crit:'critical' },
    { id:'m04',clientId:'c1',name:'MES Database Backup',          type:'backup',  schedule:'Hourly',      slaTarget:99.0, crit:'high' },
    { id:'m05',clientId:'c1',name:'SCADA Heartbeat',              type:'ping',    schedule:'Every 5 min', slaTarget:99.9, crit:'critical' },
    { id:'m06',clientId:'c1',name:'Inventory Sync Task',          type:'task',    schedule:'Daily 06:00', slaTarget:98.0, crit:'medium' },
    { id:'m07',clientId:'c2',name:'Core Banking Full Backup',     type:'backup',  schedule:'Daily 23:00', slaTarget:99.99,crit:'critical' },
    { id:'m08',clientId:'c2',name:'Trade Data Archive',           type:'backup',  schedule:'Daily 22:00', slaTarget:99.9, crit:'critical' },
    { id:'m09',clientId:'c2',name:'Compliance Report Export',     type:'task',    schedule:'Daily 07:00', slaTarget:99.0, crit:'high' },
    { id:'m10',clientId:'c2',name:'Risk Engine API',              type:'api',     schedule:'Every 1 min', slaTarget:99.9, crit:'critical' },
    { id:'m11',clientId:'c2',name:'Client Portal DB Backup',      type:'backup',  schedule:'Daily 01:00', slaTarget:99.5, crit:'high' },
    { id:'m12',clientId:'c2',name:'Ledger Reconciliation',        type:'task',    schedule:'Daily 05:00', slaTarget:99.0, crit:'high' },
    { id:'m13',clientId:'c3',name:'Fleet Management DB Backup',   type:'backup',  schedule:'Daily 02:00', slaTarget:98.5, crit:'high' },
    { id:'m14',clientId:'c3',name:'Route Optimiser API',          type:'api',     schedule:'Every 2 min', slaTarget:99.5, crit:'critical' },
    { id:'m15',clientId:'c3',name:'Warehouse WMS Backup',         type:'backup',  schedule:'Daily 03:30', slaTarget:98.0, crit:'medium' },
    { id:'m16',clientId:'c3',name:'GPS Tracker Sync',             type:'task',    schedule:'Every 15 min',slaTarget:98.0, crit:'medium' },
    { id:'m17',clientId:'c3',name:'EDI Gateway Heartbeat',        type:'ping',    schedule:'Every 5 min', slaTarget:99.0, crit:'high' },
    { id:'m18',clientId:'c3',name:'Invoice Processing Job',       type:'task',    schedule:'Daily 08:00', slaTarget:97.0, crit:'medium' },
    { id:'m19',clientId:'c4',name:'EMR Full Backup',              type:'backup',  schedule:'Daily 00:00', slaTarget:99.99,crit:'critical' },
    { id:'m20',clientId:'c4',name:'Patient Records Differential', type:'backup',  schedule:'Hourly',      slaTarget:99.9, crit:'critical' },
    { id:'m21',clientId:'c4',name:'PACS Image Archive',           type:'backup',  schedule:'Daily 01:30', slaTarget:99.5, crit:'high' },
    { id:'m22',clientId:'c4',name:'HL7 Interface Monitor',        type:'api',     schedule:'Every 1 min', slaTarget:99.9, crit:'critical' },
    { id:'m23',clientId:'c4',name:'Pharmacy System Backup',       type:'backup',  schedule:'Daily 02:00', slaTarget:99.5, crit:'high' },
    { id:'m24',clientId:'c4',name:'Lab Results DB Backup',        type:'database',schedule:'Daily 03:00', slaTarget:99.5, crit:'high' },
    { id:'m25',clientId:'c4',name:'Billing System Export',        type:'task',    schedule:'Daily 06:00', slaTarget:98.0, crit:'medium' },
    { id:'m26',clientId:'c5',name:'GitLab Repository Backup',     type:'backup',  schedule:'Daily 04:00', slaTarget:99.0, crit:'high' },
    { id:'m27',clientId:'c5',name:'Kubernetes State Backup',      type:'backup',  schedule:'Daily 05:00', slaTarget:99.0, crit:'high' },
    { id:'m28',clientId:'c5',name:'CI/CD Pipeline Health',        type:'api',     schedule:'Every 5 min', slaTarget:99.5, crit:'high' },
    { id:'m29',clientId:'c5',name:'Customer DB Full Backup',      type:'backup',  schedule:'Daily 01:00', slaTarget:99.5, crit:'critical' },
    { id:'m30',clientId:'c5',name:'Metrics Aggregator Job',       type:'task',    schedule:'Every 30 min',slaTarget:98.0, crit:'medium' },
    { id:'m31',clientId:'c5',name:'Object Storage Replication',   type:'backup',  schedule:'Every 6 hrs', slaTarget:98.5, crit:'high' },
    { id:'m32',clientId:'c5',name:'SSL Certificate Monitor',      type:'ping',    schedule:'Daily 09:00', slaTarget:99.0, crit:'high' },
  ];

  const TYPE_COLORS = { backup:'#3b82f6', task:'#8b5cf6', ping:'#10b981', api:'#f59e0b', database:'#06b6d4' };
  const FAIL_MSGS = [
    'Connection timeout after 30s','Destination storage unreachable',
    'Insufficient disk space (< 5% free)','Authentication failed — credentials expired',
    'Job terminated: exceeded threshold','VSS writer error: shadow copy failed',
  ];
  const WARN_MSGS = [
    'Completed with warnings: 3 files skipped','Duration exceeded SLA threshold',
    'Retry succeeded after 1 failure','Storage usage above 85%','Network throttling applied',
  ];

  let seed = 42;
  function rand(){ seed=(seed*1664525+1013904223)&0xffffffff; return(seed>>>0)/0xffffffff }
  function ri(a,b){ return a+Math.floor(rand()*(b-a+1)) }
  function pick(a){ return a[Math.floor(rand()*a.length)] }

  const now = Date.now();
  const DAY = 86400000;
  const DAYS = 35;

  function generateJobs() {
    const jobs = []; let id = 1;
    DEFS.forEach(mon => {
      const fr = mon.crit === 'critical' ? 0.04 : mon.crit === 'high' ? 0.07 : 0.12;
      const wr = fr * 1.5;
      const rpd = mon.schedule.includes('min') || mon.schedule.includes('Hourly') ? 24
                : mon.schedule.includes('6 hrs') ? 4 : 1;
      for (let d = DAYS; d >= 0; d--) {
        for (let r = 0; r < rpd; r++) {
          const t0 = now - d * DAY + ri(0, DAY / rpd);
          const dur = ri(60, 3600);
          const roll = rand();
          const status = roll < fr ? 'failed' : roll < fr + wr ? 'warning' : 'success';
          jobs.push({
            id: `j${id++}`, monitorId: mon.id, clientId: mon.clientId,
            startTime: t0, endTime: t0 + dur * 1000, duration: dur,
            status,
            dataSize: mon.type === 'backup' ? (rand() * 80 + 2).toFixed(1) : null,
            message: status === 'failed' ? pick(FAIL_MSGS) : status === 'warning' ? pick(WARN_MSGS) : 'Completed successfully',
          });
        }
      }
    });
    return jobs.sort((a, b) => b.startTime - a.startTime);
  }

  function computeMonitors(jobs) {
    const ms = JSON.parse(JSON.stringify(DEFS));
    const w7 = now - 7 * DAY;
    ms.forEach(m => {
      const mj = jobs.filter(j => j.monitorId === m.id);
      const rj = mj.filter(j => j.startTime >= w7);
      const lj = mj[0] || null;
      const ivMs = m.schedule.includes('1 min') ? 2*60000
        : m.schedule.includes('2 min') ? 4*60000
        : m.schedule.includes('5 min') ? 10*60000
        : m.schedule.includes('15 min') ? 30*60000
        : m.schedule.includes('30 min') ? 60*60000
        : m.schedule.includes('Hourly') ? 2*3600000
        : m.schedule.includes('6 hrs') ? 13*3600000 : 26*3600000;
      const age = lj ? now - lj.endTime : Infinity;
      m.status = age > ivMs * 3 ? 'missing'
        : lj?.status === 'failed' ? 'failed'
        : lj?.status === 'warning' ? 'warning' : 'healthy';
      // Fixed demo statuses
      if (m.id === 'm04') m.status = 'failed';
      if (m.id === 'm16') m.status = 'warning';
      if (m.id === 'm24') m.status = 'missing';
      if (m.id === 'm30') m.status = 'warning';
      m.lastRun = lj ? lj.endTime : null;
      m.lastStatus = lj ? lj.status : 'never';
      m.lastDuration = lj ? lj.duration : 0;
      m.lastDataSize = lj ? lj.dataSize : null;
      const tot = rj.length, fail = rj.filter(j => j.status === 'failed').length;
      m.successRate7d = tot > 0 ? ((tot - fail) / tot * 100).toFixed(1) : '100.0';
      m.sparkline = Array.from({ length: 7 }, (_, i) => {
        const ds = now - (6 - i) * DAY, de = ds + DAY;
        const dj = mj.filter(j => j.startTime >= ds && j.startTime < de);
        if (!dj.length) return 97;
        return Math.round(dj.filter(j => j.status === 'success').length / dj.length * 100);
      });
      const avg = m.sparkline.reduce((a, b) => a + b, 0) / m.sparkline.length;
      m.aiAnomaly = avg < 85 || (m.status === 'failed' && avg < 95);
      const h1 = m.sparkline.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
      const h2 = m.sparkline.slice(4).reduce((a, b) => a + b, 0) / 3;
      m.trend = h2 > h1 + 3 ? 'improving' : h2 < h1 - 3 ? 'degrading' : 'stable';
      m.typeColor = TYPE_COLORS[m.type] || '#94a3b8';
    });
    return ms;
  }

  function generateAlerts(monitors, jobs) {
    const alerts = []; let id = 1;
    const CHAN = ['email','slack','teams','pagerduty','webhook'];
    jobs.filter(j => j.status === 'failed').slice(0, 80).forEach(job => {
      const m = monitors.find(x => x.id === job.monitorId); if (!m) return;
      alerts.push({ id:`a${id++}`, monitorId:job.monitorId, monitorName:m.name, clientId:m.clientId,
        severity: m.crit === 'critical' ? 'critical' : 'warning',
        message:job.message, timestamp:job.endTime,
        resolved: job.startTime < now - 4 * 3600000,
        channel: pick(m.crit === 'critical' ? ['pagerduty','slack','email'] : CHAN), jobId:job.id });
    });
    jobs.filter(j => j.status === 'warning').slice(0, 40).forEach(job => {
      const m = monitors.find(x => x.id === job.monitorId); if (!m) return;
      alerts.push({ id:`a${id++}`, monitorId:job.monitorId, monitorName:m.name, clientId:m.clientId,
        severity:'warning', message:job.message, timestamp:job.endTime,
        resolved: job.startTime < now - 2 * 3600000,
        channel: pick(CHAN), jobId:job.id });
    });
    monitors.slice(0, 4).forEach(m => alerts.push({
      id:`a${id++}`, monitorId:m.id, monitorName:m.name, clientId:m.clientId,
      severity:'info', message:'Monitor configuration updated', timestamp: now - ri(1,10)*3600000,
      resolved:true, channel:'email', jobId:null,
    }));
    return alerts.sort((a, b) => b.timestamp - a.timestamp);
  }

  function healthScore(mons) {
    const n = mons.length; if (!n) return 100;
    const h = mons.filter(m => m.status === 'healthy').length;
    const w = mons.filter(m => m.status === 'warning').length;
    const f = mons.filter(m => m.status === 'failed').length;
    const k = mons.filter(m => m.status === 'missing').length;
    return Math.max(0, Math.min(100, Math.round((h + w * 0.6) / n * 100 - f / n * 25 - k / n * 20)));
  }

  function trend30(jobs) {
    return Array.from({ length: 30 }, (_, i) => {
      const ds = now - (29 - i) * DAY, de = ds + DAY;
      const dj = jobs.filter(j => j.startTime >= ds && j.startTime < de);
      const fail = dj.filter(j => j.status === 'failed').length;
      const d = new Date(ds);
      return { date: d.toLocaleDateString('en-GB', { month:'short', day:'numeric' }),
        successRate: dj.length ? parseFloat(((dj.length - fail) / dj.length * 100).toFixed(1)) : 100,
        total: dj.length, success: dj.length - fail, failed: fail };
    });
  }

  function heatmap(jobs) {
    const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const grid = days.map(day => ({ day, hours: Array.from({length:24}, (_,h) => ({h,tot:0,fail:0})) }));
    jobs.filter(j => j.startTime >= now - 30 * DAY).forEach(j => {
      const d = new Date(j.startTime);
      grid[d.getDay()].hours[d.getHours()].tot++;
      if (j.status === 'failed') grid[d.getDay()].hours[d.getHours()].fail++;
    });
    return grid.map(row => ({
      day: row.day,
      hours: row.hours.map(h => ({ h: h.h, tot: h.tot, fail: h.fail,
        rate: h.tot > 0 ? Math.round((h.tot - h.fail) / h.tot * 100) : null }))
    }));
  }

  const ALERT_RULES = [
    { id:'r1', cond:'Severity = Critical',        act:'PagerDuty',    ch:'pagerduty' },
    { id:'r2', cond:'Severity = Critical',        act:'Slack #alerts',ch:'slack' },
    { id:'r3', cond:'Severity = Warning',         act:'Teams Channel',ch:'teams' },
    { id:'r4', cond:'Type = Backup AND Failed',   act:'Email On-Call',ch:'email' },
    { id:'r5', cond:'Client = NovaCare Health',   act:'PagerDuty',    ch:'pagerduty' },
    { id:'r6', cond:'Missing > 2× interval',      act:'Webhook POST', ch:'webhook' },
    { id:'r7', cond:'Recovered (was Failed)',      act:'Slack #alerts',ch:'slack' },
  ];
  const CHANNELS_CFG = [
    { id:'ch1', name:'PagerDuty',   type:'pagerduty', connected:true,  detail:'Team: On-Call Rotation',    emoji:'🔴' },
    { id:'ch2', name:'Slack',       type:'slack',     connected:true,  detail:'#alerts, #monitoring',       emoji:'💬' },
    { id:'ch3', name:'MS Teams',    type:'teams',     connected:true,  detail:'Ops Channel',                emoji:'🟦' },
    { id:'ch4', name:'Email',       type:'email',     connected:true,  detail:'ops@pulsewatch.io',          emoji:'✉️' },
    { id:'ch5', name:'Webhook',     type:'webhook',   connected:true,  detail:'https://hooks.example.com',  emoji:'🔗' },
    { id:'ch6', name:'SMS / Voice', type:'sms',       connected:false, detail:'Not configured',             emoji:'📱' },
  ];
  const INTEGRATIONS = [
    { name:'Veeam Backup & Replication',category:'Backup',connected:true },
    { name:'Acronis Cyber Protect',     category:'Backup',connected:true },
    { name:'Datto SIRIS',              category:'Backup',connected:false },
    { name:'Backup Exec',              category:'Backup',connected:false },
    { name:'ConnectWise Manage',        category:'PSA',  connected:true },
    { name:'Datadog',                  category:'Observability',connected:true },
    { name:'PagerDuty',               category:'Alerting',connected:true },
    { name:'Autotask PSA',            category:'PSA',  connected:false },
  ];

  function init() {
    const jobs     = generateJobs();
    const monitors = computeMonitors(jobs);
    const alerts   = generateAlerts(monitors, jobs);
    const clientStats = CLIENTS.filter(c => c.id !== 'all').map(c => {
      const cm = monitors.filter(m => m.clientId === c.id);
      return { ...c, monitorCount:cm.length, healthScore:healthScore(cm),
        healthy:cm.filter(m=>m.status==='healthy').length,
        warning:cm.filter(m=>m.status==='warning').length,
        failed: cm.filter(m=>m.status==='failed').length,
        missing:cm.filter(m=>m.status==='missing').length };
    });
    return {
      clients: CLIENTS, clientStats, monitors, jobs, alerts,
      healthScore: healthScore(monitors),
      trend30: trend30(jobs),
      heatmap: heatmap(jobs),
      alertRules: ALERT_RULES,
      channels: CHANNELS_CFG,
      integrations: INTEGRATIONS,
      typeColors: TYPE_COLORS,
      getMonitorJobs: (id, n=30) => jobs.filter(j => j.monitorId === id).slice(0, n),
      getByClient: (cid) => cid === 'all' ? monitors : monitors.filter(m => m.clientId === cid),
      getAlertsByClient: (cid) => cid === 'all' ? alerts : alerts.filter(a => a.clientId === cid),
      getMonitor: (id) => monitors.find(m => m.id === id),
      healthScore,
    };
  }

  return { init, TYPE_COLORS };
})();

window.PW = PW;
