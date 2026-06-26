import React, { useEffect, useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  GraduationCap, Users, Mail, Building2, BookOpen,
  Calendar, TrendingUp, TrendingDown,
} from 'lucide-react';
import { usePortalApi } from '../../shared/context/PortalApiContext';

/* ── Brand palette ─────────────────────────────── */
const C = {
  blue:   '#0a55c5',
  dark:   '#00377a',
  pink:   '#ff0062',
  green:  '#01956a',
  yellow: '#ffc700',
  purple: '#3b1c63',
  teal:   '#0891b2',
  orange: '#ea580c',
};

/* ── Custom recharts tooltip ───────────────────── */
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      <p className="chart-tip-label">{label}</p>
      {payload.map(p => (
        <div key={p.dataKey} className="chart-tip-row">
          <span className="chart-tip-dot" style={{ background: p.color }} />
          <span className="chart-tip-name">{p.name}</span>
          <span className="chart-tip-val">{Number(p.value).toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
};

/* ── Stat card ─────────────────────────────────── */
const StatCard = ({ icon: Icon, label, value, sub, color, trend }) => (
  <div className={`stat-card ${color}`}>
    <div className="stat-card-row">
      <div className="stat-icon"><Icon /></div>
      {trend !== undefined && (
        <div className={`stat-trend ${trend >= 0 ? 'up' : 'down'}`}>
          {trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {Math.abs(trend)}%
        </div>
      )}
    </div>
    <div>
      <p className="stat-value">{typeof value === 'number' ? value.toLocaleString() : value}</p>
      <p className="stat-label">{label}</p>
      {sub && <p className="stat-sub">{sub}</p>}
    </div>
  </div>
);

/* ── Activity icon map ─────────────────────────── */
const ACT_ICONS = { enrollment: '🎓', contact: '✉️', franchise: '🏢', news: '📰' };

/* ═══════════════════════════════════════════════ */
export default function DashboardPage() {
  const api = usePortalApi();
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [range,   setRange]   = useState(14);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(res => setData(res.data))
      .catch(() => setError('Failed to load dashboard data. Make sure the backend is running.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="dash-loading">
      <div className="admin-boot-spinner" />
      <p>Loading dashboard…</p>
    </div>
  );
  if (error)  return <div className="dash-error">{error}</div>;

  const { stats, charts, recentActivities, upcomingClasses, upcomingEvents } = data;
  const visitorData = charts.dailyVisitors.slice(-range);

  return (
    <div className="dash">

      {/* ══ Stat cards ═══════════════════════════════════ */}
      <div className="stats-grid">
        <StatCard icon={GraduationCap} label="Total Enrollments"   value={stats.totalEnrollments}    color="blue"   trend={8.2}  />
        <StatCard icon={TrendingUp}    label="New This Month"       value={stats.newEnrollmentsMonth} color="green"  trend={12.4} sub="June 2025" />
        <StatCard icon={Users}         label="Total Visitors"       value={stats.totalVisitors}       color="dark"   trend={5.1}  />
        <StatCard icon={Users}         label="Visitors Today"       value={stats.visitorsToday}       color="teal"   sub="Real-time" />
        <StatCard icon={Mail}          label="Contact Requests"     value={stats.contactRequests}     color="pink"   trend={-2.3} />
        <StatCard icon={Building2}     label="Franchise Inquiries"  value={stats.franchiseRequests}   color="purple" trend={18.0} />
        <StatCard icon={Calendar}      label="Upcoming Classes"     value={stats.upcomingClassesCount} color="yellow" sub="This week" />
        <StatCard icon={BookOpen}      label="Active Courses"       value={stats.activeCourses}       color="orange" sub="Live programmes" />
      </div>

      {/* ══ Visitor trend ════════════════════════════════ */}
      <div className="dash-card">
        <div className="dash-card-hdr">
          <div>
            <h3 className="dash-card-title">Visitor Trend</h3>
            <p className="dash-card-sub">Daily unique visitors and page views</p>
          </div>
          <div className="range-tabs">
            {[7, 14, 30].map(d => (
              <button key={d} className={`range-tab${range === d ? ' active' : ''}`} onClick={() => setRange(d)}>
                {d}d
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={visitorData}>
            <defs>
              <linearGradient id="gBlue"  x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={C.blue}  stopOpacity={0.25} />
                <stop offset="95%" stopColor={C.blue}  stopOpacity={0}    />
              </linearGradient>
              <linearGradient id="gGreen" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={C.green} stopOpacity={0.2}  />
                <stop offset="95%" stopColor={C.green} stopOpacity={0}    />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,55,122,0.07)" vertical={false} />
            <XAxis dataKey="date" tick={{ fill: '#7390b0', fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: '#7390b0', fontSize: 11 }} tickLine={false} axisLine={false} width={40} />
            <Tooltip content={<ChartTooltip />} />
            <Legend wrapperStyle={{ fontSize: 12, color: '#7390b0', paddingTop: 12 }} />
            <Area type="monotone" dataKey="visitors"  name="Visitors"   stroke={C.blue}  fill="url(#gBlue)"  strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: C.blue }} />
            <Area type="monotone" dataKey="pageViews" name="Page Views" stroke={C.green} fill="url(#gGreen)" strokeWidth={2}   dot={false} activeDot={{ r: 5, fill: C.green }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* ══ Monthly overview + Popular courses ═══════════ */}
      <div className="dash-2col">
        <div className="dash-card">
          <div className="dash-card-hdr">
            <div>
              <h3 className="dash-card-title">Monthly Overview</h3>
              <p className="dash-card-sub">Visitors &amp; enrollments — last 12 months</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={charts.monthlyData} barSize={12} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,55,122,0.07)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#7390b0', fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis yAxisId="v" orientation="left"  tick={{ fill: '#7390b0', fontSize: 11 }} tickLine={false} axisLine={false} width={40} />
              <YAxis yAxisId="e" orientation="right" tick={{ fill: '#7390b0', fontSize: 11 }} tickLine={false} axisLine={false} width={32} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: '#7390b0', paddingTop: 12 }} />
              <Bar yAxisId="v" dataKey="visitors"    name="Visitors"    fill={C.blue}  radius={[4,4,0,0]} />
              <Bar yAxisId="e" dataKey="enrollments" name="Enrollments" fill={C.green} radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="dash-card">
          <div className="dash-card-hdr">
            <div>
              <h3 className="dash-card-title">Popular Courses</h3>
              <p className="dash-card-sub">By total views this month</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={charts.popularCourses} layout="vertical" barSize={12}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,55,122,0.07)" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#7390b0', fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" width={124} tick={{ fill: '#7390b0', fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="views" name="Views" fill={C.dark} radius={[0,4,4,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ══ Top pages ════════════════════════════════════ */}
      <div className="dash-card">
        <div className="dash-card-hdr">
          <div>
            <h3 className="dash-card-title">Most Visited Pages</h3>
            <p className="dash-card-sub">Top 8 pages by total views</p>
          </div>
        </div>
        <div className="page-rows">
          {charts.topPages.map((p, i) => (
            <div key={p.path} className="page-row">
              <span className="page-rank">{i + 1}</span>
              <div className="page-info">
                <p className="page-name">{p.label}</p>
                <div className="page-bar-track">
                  <div className="page-bar-fill" style={{ width: `${p.pct}%` }} />
                </div>
              </div>
              <span className="page-views">{p.views.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ══ Activities + Classes ═════════════════════════ */}
      <div className="dash-3col">
        <div className="dash-card">
          <div className="dash-card-hdr">
            <div>
              <h3 className="dash-card-title">Recent Activities</h3>
              <p className="dash-card-sub">Latest events across the platform</p>
            </div>
          </div>
          <div className="activity-feed">
            {recentActivities.map((a, i) => (
              <div key={i} className="activity-row">
                <div className={`activity-dot ${a.type}`}>{ACT_ICONS[a.type] || '📌'}</div>
                <div className="activity-body">
                  <p className="activity-text">{a.text}</p>
                  <p className="activity-time">{a.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-hdr">
            <div>
              <h3 className="dash-card-title">Upcoming Classes</h3>
              <p className="dash-card-sub">This week's schedule</p>
            </div>
          </div>
          <div className="class-list">
            {upcomingClasses.map((c, i) => (
              <div key={i} className="class-row">
                <div className="class-badge" />
                <div className="class-info">
                  <p className="class-name">{c.course}</p>
                  <p className="class-detail">{c.level} · {c.day} · {c.time}</p>
                </div>
                <div className="class-count">{c.students}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══ Events table ═════════════════════════════════ */}
      <div className="dash-card">
        <div className="dash-card-hdr">
          <div>
            <h3 className="dash-card-title">Upcoming Events</h3>
            <p className="dash-card-sub">Scheduled events and bootcamps</p>
          </div>
        </div>
        <div className="events-wrap">
          <table className="events-table">
            <thead>
              <tr>
                <th>Event Name</th>
                <th>Date</th>
                <th>Location</th>
                <th>Registered</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {upcomingEvents.map((ev, i) => (
                <tr key={i}>
                  <td className="ev-name">{ev.name}</td>
                  <td>{new Date(ev.date).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' })}</td>
                  <td>{ev.location}</td>
                  <td><strong>{ev.registered}</strong></td>
                  <td><span className="ev-badge upcoming">Upcoming</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
