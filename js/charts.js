/* PulseWatch — Chart.js configurations */
const PW = window.PW || {};

PW.Charts = (function () {
  Chart.defaults.color = '#94a3b8';
  Chart.defaults.borderColor = '#1e2d40';
  Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
  Chart.defaults.font.size = 11;

  const C = {
    green:'#10b981', yellow:'#f59e0b', red:'#ef4444',
    blue:'#3b82f6', purple:'#8b5cf6', gray:'#64748b', cyan:'#06b6d4',
    gd:'rgba(16,185,129,.15)', yd:'rgba(245,158,11,.15)',
    rd:'rgba(239,68,68,.15)',  bd:'rgba(59,130,246,.15)',
  };

  const inst = {};
  function kill(id) { if (inst[id]) { inst[id].destroy(); delete inst[id]; } }

  function healthRing(canvasId, score) {
    kill(canvasId);
    const ctx = document.getElementById(canvasId); if (!ctx) return;
    const col = score >= 85 ? C.green : score >= 60 ? C.yellow : C.red;
    inst[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: { datasets: [{ data:[score, 100-score],
        backgroundColor:[col, 'rgba(255,255,255,0.04)'],
        borderColor:['transparent','transparent'], borderWidth:0, hoverOffset:0 }] },
      options: { responsive:false, cutout:'80%',
        animation:{ duration:900, easing:'easeOutQuart' },
        plugins:{ legend:{display:false}, tooltip:{enabled:false} }, events:[] }
    });
    const num = document.querySelector('.ring-num');
    if (num) { num.textContent = score; num.style.color = col; }
    return inst[canvasId];
  }

  function trendLine(canvasId, data) {
    kill(canvasId);
    const el = document.getElementById(canvasId); if (!el) return;
    const ctx = el.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 200);
    g.addColorStop(0, 'rgba(59,130,246,.3)'); g.addColorStop(1, 'rgba(59,130,246,0)');
    inst[canvasId] = new Chart(el, {
      type:'line',
      data:{ labels:data.map(d=>d.date), datasets:[{
        label:'Success %', data:data.map(d=>d.successRate),
        borderColor:C.blue, backgroundColor:g, fill:true, tension:.4,
        pointRadius:0, pointHoverRadius:5, pointHoverBackgroundColor:C.blue, borderWidth:2 }] },
      options:{ responsive:true, maintainAspectRatio:false, animation:{duration:600},
        scales:{
          x:{ grid:{display:false}, ticks:{maxTicksLimit:8,maxRotation:0} },
          y:{ min:Math.max(0,Math.min(...data.map(d=>d.successRate))-5), max:100,
              grid:{color:'#1e2d40'}, ticks:{callback:v=>v+'%'} }
        },
        plugins:{ legend:{display:false},
          tooltip:{ callbacks:{
            label: c => ` ${c.parsed.y.toFixed(1)}% success`,
            afterLabel: c => { const d=data[c.dataIndex]; return ` ${d.success}/${d.total} jobs ok`; }
          }}
        }
      }
    });
    return inst[canvasId];
  }

  function slaChart(canvasId, clientStats) {
    kill(canvasId);
    const ctx = document.getElementById(canvasId); if (!ctx) return;
    const labels = clientStats.map(c => c.name.split(' ')[0]);
    const scores = clientStats.map(c => c.healthScore);
    const cols   = scores.map(s => s >= 85 ? C.green : s >= 60 ? C.yellow : C.red);
    inst[canvasId] = new Chart(ctx, {
      type:'bar',
      data:{ labels, datasets:[{ label:'Health Score', data:scores,
        backgroundColor:cols.map(c=>c+'33'), borderColor:cols,
        borderWidth:1.5, borderRadius:6, borderSkipped:false }] },
      options:{ responsive:true, maintainAspectRatio:false, animation:{duration:700},
        scales:{
          x:{ grid:{display:false} },
          y:{ min:0, max:100, grid:{color:'#1e2d40'}, ticks:{callback:v=>v+'%'} }
        },
        plugins:{ legend:{display:false},
          tooltip:{ callbacks:{
            label: c => ` Health: ${c.parsed.y}%`,
            afterLabel: c => { const s=clientStats[c.dataIndex];
              return [` Monitors: ${s.monitorCount}`,` ✓${s.healthy} ⚠${s.warning} ✗${s.failed}`]; }
          }}
        }
      }
    });
    return inst[canvasId];
  }

  function statusPie(canvasId, monitors) {
    kill(canvasId);
    const ctx = document.getElementById(canvasId); if (!ctx) return;
    const h = monitors.filter(m=>m.status==='healthy').length;
    const w = monitors.filter(m=>m.status==='warning').length;
    const f = monitors.filter(m=>m.status==='failed').length;
    const k = monitors.filter(m=>m.status==='missing').length;
    inst[canvasId] = new Chart(ctx, {
      type:'doughnut',
      data:{ labels:['Healthy','Warning','Failed','Missing'],
        datasets:[{ data:[h,w,f,k],
          backgroundColor:[C.gd,C.yd,C.rd,'rgba(100,116,139,.15)'],
          borderColor:[C.green,C.yellow,C.red,C.gray],
          borderWidth:2, hoverOffset:8 }] },
      options:{ responsive:false, cutout:'65%', animation:{duration:700},
        plugins:{ legend:{display:true,position:'right',
          labels:{boxWidth:10,padding:12,font:{size:11}}},
          tooltip:{ callbacks:{
            label:c=>` ${c.label}: ${c.parsed} (${Math.round(c.parsed/monitors.length*100)}%)` }}
        }
      }
    });
    return inst[canvasId];
  }

  function sparkline(canvasId, data, status) {
    kill(canvasId);
    const ctx = document.getElementById(canvasId); if (!ctx) return;
    const col = status==='healthy'?C.green : status==='warning'?C.yellow : status==='failed'?C.red : C.gray;
    inst[canvasId] = new Chart(ctx, {
      type:'line',
      data:{ labels:data.map((_,i)=>i), datasets:[{
        data, borderColor:col, backgroundColor:col+'20', fill:true,
        tension:.4, pointRadius:0, borderWidth:1.5 }] },
      options:{ responsive:false, animation:false,
        scales:{ x:{display:false}, y:{display:false,min:0,max:105} },
        plugins:{ legend:{display:false}, tooltip:{enabled:false} }, events:[] }
    });
    return inst[canvasId];
  }

  function durationChart(canvasId, jobs) {
    kill(canvasId);
    const ctx = document.getElementById(canvasId); if (!ctx) return;
    const recent = jobs.slice(0, 14).reverse();
    const labels = recent.map(j => new Date(j.startTime).toLocaleDateString('en-GB',{month:'short',day:'numeric'}));
    const durations = recent.map(j => Math.round(j.duration / 60));
    const bgs   = recent.map(j => j.status==='success'?C.gd : j.status==='warning'?C.yd : C.rd);
    const bords = recent.map(j => j.status==='success'?C.green : j.status==='warning'?C.yellow : C.red);
    inst[canvasId] = new Chart(ctx, {
      type:'bar',
      data:{ labels, datasets:[{ data:durations, backgroundColor:bgs, borderColor:bords, borderWidth:1, borderRadius:3 }] },
      options:{ responsive:true, maintainAspectRatio:false, animation:{duration:400},
        scales:{
          x:{ grid:{display:false}, ticks:{maxRotation:40,font:{size:9}} },
          y:{ grid:{color:'#1e2d40'}, ticks:{callback:v=>v+'m'} }
        },
        plugins:{ legend:{display:false},
          tooltip:{ callbacks:{label:c=>` ${c.parsed.y}m`} }
        }
      }
    });
    return inst[canvasId];
  }

  function typeChart(canvasId, monitors) {
    kill(canvasId);
    const ctx = document.getElementById(canvasId); if (!ctx) return;
    const types = {}; monitors.forEach(m => { types[m.type]=(types[m.type]||0)+1; });
    const tc = {backup:C.blue,task:C.purple,ping:C.green,api:C.yellow,database:C.cyan};
    inst[canvasId] = new Chart(ctx, {
      type:'doughnut',
      data:{ labels:Object.keys(types).map(t=>t.charAt(0).toUpperCase()+t.slice(1)),
        datasets:[{ data:Object.values(types),
          backgroundColor:Object.keys(types).map(t=>(tc[t]||C.gray)+'33'),
          borderColor:Object.keys(types).map(t=>tc[t]||C.gray),
          borderWidth:2, hoverOffset:6 }] },
      options:{ responsive:false, cutout:'60%', animation:{duration:700},
        plugins:{ legend:{display:true,position:'right',
          labels:{boxWidth:10,padding:10,font:{size:11}}},
          tooltip:{callbacks:{label:c=>` ${c.label}: ${c.parsed}`}} }
      }
    });
    return inst[canvasId];
  }

  function destroyAll() {
    Object.keys(inst).forEach(id => { try { inst[id].destroy(); } catch(e){} delete inst[id]; });
  }

  return { healthRing, trendLine, slaChart, statusPie, sparkline, durationChart, typeChart, destroyAll, C };
})();

window.PW = PW;
