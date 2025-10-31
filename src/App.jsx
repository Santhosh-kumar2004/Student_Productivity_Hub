import React, { useEffect, useState } from 'react';
import './index.css';

/*
 Student Productivity Hub - Single File React App
 Uses localStorage to persist: users, attendance, assignments, notes, marks
*/

const STORAGE_KEYS = {
  USERS: 'sph_users_v1',
  SESS: 'sph_session_v1',
  ATT: 'sph_attendance_v1',
  ASSIGN: 'sph_assignments_v1',
  NOTES: 'sph_notes_v1',
  MARKS: 'sph_marks_v1'
};

function uid(prefix='id') {
  return prefix + '_' + Math.random().toString(36).slice(2,9);
}

function todayDate() {
  return new Date().toISOString().slice(0,10);
}

function nowTime() {
  return new Date().toTimeString().split(' ')[0];
}

function readStorage(key, fallback=[]) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch(e) {
    return fallback;
  }
}
function writeStorage(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

// bootstrap demo accounts once
function bootstrap() {
  const users = readStorage(STORAGE_KEYS.USERS, null);
  if (!users || users.length === 0) {
    const demo = [
      { id: uid('u'), name: 'Alice Student', email: 'alice@student.com', password: 'pass', role: 'student', roll_no: 'S001', created_at: Date.now() },
      { id: uid('u'), name: 'Bob Teacher', email: 'bob@teacher.com', password: 'pass', role: 'teacher', roll_no: '', created_at: Date.now() }
    ];
    writeStorage(STORAGE_KEYS.USERS, demo);
  }
  // ensure arrays exist
  ['ATT','ASSIGN','NOTES','MARKS'].forEach(k => {
    if (!readStorage(STORAGE_KEYS[k], null)) writeStorage(STORAGE_KEYS[k], []);
  });
}
bootstrap();

function App() {
  const [user, setUser] = useState(readStorage(STORAGE_KEYS.SESS, null));
  const [view, setView] = useState('dashboard'); // dashboard|attendance|assign|notes|reports|teacher|login|register
  useEffect(()=> {
    // sync session with localStorage
    window.addEventListener('storage', ()=> {
      setUser(readStorage(STORAGE_KEYS.SESS, null));
    });
    return ()=> window.removeEventListener('storage', ()=>{});
  }, []);

  const logout = () => {
    localStorage.removeItem(STORAGE_KEYS.SESS);
    setUser(null); setView('login');
  };

  return (
    <div className="app">
      <Header user={user} onNav={setView} onLogout={logout} />
      <main className="container">
        {!user && view !== 'register' && <Login onLogin={u => { setUser(u); writeStorage(STORAGE_KEYS.SESS, u); setView('dashboard'); }} onGoRegister={() => setView('register')} />}
        {!user && view === 'register' && <Register onRegistered={(u)=>{ setUser(u); writeStorage(STORAGE_KEYS.SESS, u); setView('dashboard'); }} onCancel={() => setView('login')} />}
        {user && view === 'dashboard' && <Dashboard user={user} setView={setView} />}
        {user && view === 'attendance' && <Attendance user={user} />}
        {user && view === 'assignments' && <Assignments user={user} />}
        {user && view === 'notes' && <Notes user={user} />}
        {user && view === 'reports' && <Reports user={user} />}
        {user && user.role === 'teacher' && view === 'teacher' && <TeacherDashboard user={user} />}
      </main>
      <footer className="footer">
        Student Productivity Hub — Demo (all data stored in browser). Hackathon-ready quick prototype.
      </footer>
    </div>
  );
}

function Header({ user, onNav, onLogout }) {
  return (
    <header className="header">
      <div className="logo">📚 Student Productivity Hub</div>
      <nav className="nav">
        {user ? (
          <>
            <button onClick={()=>onNav('dashboard')}>Dashboard</button>
            <button onClick={()=>onNav('attendance')}>Attendance</button>
            <button onClick={()=>onNav('assignments')}>Assignments</button>
            <button onClick={()=>onNav('notes')}>Study Notes</button>
            <button onClick={()=>onNav('reports')}>Reports</button>
            {user.role === 'teacher' && <button onClick={()=>onNav('teacher')}>Teacher</button>}
            <span className="spacer" />
            <span className="user">Hi, {user.name} ({user.role})</span>
            <button className="btn-logout" onClick={onLogout}>Logout</button>
          </>
        ) : (
          <>
            <button onClick={()=>onNav('login')}>Login</button>
            <button onClick={()=>onNav('register')}>Register</button>
          </>
        )}
      </nav>
    </header>
  );
}

/* ---------- AUTH UI ---------- */
function Login({ onLogin, onGoRegister }) {
  const [email,setEmail] = useState('');
  const [pass,setPass] = useState('');
  const [msg,setMsg] = useState('');
  const tryLogin = () => {
    const users = readStorage(STORAGE_KEYS.USERS, []);
    const u = users.find(x => x.email.toLowerCase() === email.toLowerCase() && x.password === pass);
    if (!u) { setMsg('Invalid credentials. Try demo: alice@student.com / pass OR bob@teacher.com / pass'); return; }
    const sess = { id: u.id, name: u.name, role: u.role, email: u.email, roll_no: u.roll_no };
    writeStorage(STORAGE_KEYS.SESS, sess);
    onLogin(sess);
  };
  return (
    <div className="card auth">
      <h2>Login</h2>
      <input placeholder="email" value={email} onChange={e=>setEmail(e.target.value)} />
      <input placeholder="password" type="password" value={pass} onChange={e=>setPass(e.target.value)} />
      <div className="row">
        <button onClick={tryLogin}>Login</button>
        <button className="muted" onClick={onGoRegister}>Register</button>
      </div>
      <div className="msg">{msg}</div>
      <div className="hint">Demo students: alice@student.com / pass — demo teacher: bob@teacher.com / pass</div>
    </div>
  );
}

function Register({ onRegistered, onCancel }) {
  const [name,setName] = useState('');
  const [email,setEmail] = useState('');
  const [pass,setPass] = useState('');
  const [role,setRole] = useState('student');
  const [roll,setRoll] = useState('');
  const [msg,setMsg] = useState('');
  const doRegister = () => {
    if (!name||!email||!pass) { setMsg('Fill name, email, password'); return; }
    const users = readStorage(STORAGE_KEYS.USERS, []);
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) { setMsg('Email already registered'); return; }
    const u = { id: uid('u'), name, email, password: pass, role, roll_no: role === 'student' ? roll : '', created_at: Date.now() };
    users.push(u);
    writeStorage(STORAGE_KEYS.USERS, users);
    const sess = { id: u.id, name: u.name, role: u.role, email: u.email, roll_no: u.roll_no };
    writeStorage(STORAGE_KEYS.SESS, sess);
    onRegistered(sess);
  };
  return (
    <div className="card auth">
      <h2>Register</h2>
      <input placeholder="Full name" value={name} onChange={e=>setName(e.target.value)} />
      <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
      <input placeholder="Password" value={pass} onChange={e=>setPass(e.target.value)} />
      <div className="row">
        <select value={role} onChange={e=>setRole(e.target.value)}>
          <option value="student">Student</option>
          <option value="teacher">Teacher</option>
        </select>
        {role === 'student' && <input placeholder="Roll number" value={roll} onChange={e=>setRoll(e.target.value)} />}
      </div>
      <div className="row">
        <button onClick={doRegister}>Create account</button>
        <button className="muted" onClick={onCancel}>Cancel</button>
      </div>
      <div className="msg">{msg}</div>
    </div>
  );
}

/* ---------- DASHBOARD ---------- */
function Dashboard({ user, setView }) {
  const attendance = readStorage(STORAGE_KEYS.ATT, []);
  const myAtt = attendance.filter(a => a.user_id === user.id).slice(0,5);
  const assignments = readStorage(STORAGE_KEYS.ASSIGN, []).filter(a => a.user_id === user.id).slice(0,5);
  const notes = readStorage(STORAGE_KEYS.NOTES, []).filter(n => n.user_id === user.id).slice(0,5);
  return (
    <div className="grid">
      <div className="card">
        <h2>Welcome, {user.name}</h2>
        <p>Role: <b>{user.role}</b> {user.roll_no && <>| Roll: <b>{user.roll_no}</b></>}</p>
        <div className="row">
          <button onClick={()=>setView('attendance')}>Mark Attendance</button>
          <button onClick={()=>setView('assignments')}>Upload Assignment</button>
          <button onClick={()=>setView('notes')}>Study Notes</button>
          <button onClick={()=>setView('reports')}>Performance</button>
        </div>
      </div>

      <div className="card">
        <h3>Recent Attendance</h3>
        {myAtt.length === 0 ? <p>No attendance yet</p> : (
          <ul className="list">
            {myAtt.map(a => <li key={a.id}>{a.date} {a.time} — {a.location || 'No location'}</li>)}
          </ul>
        )}
      </div>

      <div className="card">
        <h3>Recent Assignments</h3>
        {assignments.length===0 ? <p>No uploads</p> : (
          <ul className="list">
            {assignments.map(s=> <li key={s.id}><a href={s.file_data} target="_blank" rel="noreferrer">{s.filename}</a> <small>({new Date(s.uploaded_at).toLocaleString()})</small></li>)}
          </ul>
        )}
      </div>

      <div className="card">
        <h3>Recent Notes</h3>
        {notes.length===0 ? <p>No notes</p> : (<ul className="list">{notes.map(n => <li key={n.id}><b>{n.title}</b> — {n.content.slice(0,50)}{n.reminder ? <><br/><small>Reminder: {new Date(n.reminder).toLocaleString()}</small></> : ''}</li>)}</ul>)}
      </div>
    </div>
  );
}

/* ---------- ATTENDANCE ---------- */
function Attendance({ user }) {
  const [msg,setMsg] = useState('');
  const [myList, setMyList] = useState(readStorage(STORAGE_KEYS.ATT, []).filter(a=>a.user_id===user.id).reverse());
  async function markWithGeo() {
    setMsg('Getting location...');
    if (!navigator.geolocation) { setMsg('Geolocation not supported'); return; }
    navigator.geolocation.getCurrentPosition(pos => {
      const loc = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
      saveAttendance(loc);
    }, err => {
      console.warn(err);
      saveAttendance('Location denied');
    }, { timeout: 10000 });
  }
  function saveAttendance(location) {
    const att = readStorage(STORAGE_KEYS.ATT, []);
    const record = { id: uid('a'), user_id: user.id, date: todayDate(), time: nowTime(), location, created_at: Date.now() };
    att.push(record);
    writeStorage(STORAGE_KEYS.ATT, att);
    setMyList(att.filter(a=>a.user_id===user.id).reverse());
    setMsg('Attendance marked ✓');
    setTimeout(()=>setMsg(''), 2500);
  }
  return (
    <div className="card">
      <h2>Mark Attendance</h2>
      <p>Click to mark attendance — date & time will be stored. You may allow geolocation to store location.</p>
      <div className="row">
        <button onClick={markWithGeo}>Mark Attendance (with geolocation)</button>
        <button onClick={()=>{ saveAttendance('Manual'); }}>Mark Attendance (manual)</button>
      </div>
      <div className="msg">{msg}</div>
      <h3>Your Attendance</h3>
      <table className="table">
        <thead><tr><th>Date</th><th>Time</th><th>Location</th></tr></thead>
        <tbody>
          {myList.map(r=> <tr key={r.id}><td>{r.date}</td><td>{r.time}</td><td>{r.location}</td></tr>)}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- ASSIGNMENTS ---------- */
function Assignments({ user }) {
  const [file, setFile] = useState(null);
  const [comment, setComment] = useState('');
  const [list, setList] = useState(readStorage(STORAGE_KEYS.ASSIGN, []).filter(a=>a.user_id===user.id).reverse());
  const [msg,setMsg] = useState('');

  function handleFile(e) {
    setFile(e.target.files[0]);
  }
  if (!file) {
    // no-op
  }

  function upload() {
    if (!file) { setMsg('Choose a file'); return; }
    const reader = new FileReader();
    reader.onload = function(ev) {
      const data = ev.target.result; // base64
      const assignments = readStorage(STORAGE_KEYS.ASSIGN, []);
      const rec = { id: uid('as'), user_id: user.id, filename: file.name, file_data: data, comment, uploaded_at: Date.now() };
      assignments.push(rec);
      writeStorage(STORAGE_KEYS.ASSIGN, assignments);
      setList(assignments.filter(a=>a.user_id===user.id).reverse());
      setMsg('Uploaded ✓');
      setFile(null); setComment('');
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="card">
      <h2>Assignments</h2>
      <p>Upload PDF/Word/Image files. Files are stored locally (base64) for demo purposes.</p>
      <input type="file" onChange={handleFile} />
      <input placeholder="Comments (optional)" value={comment} onChange={e=>setComment(e.target.value)} />
      <div className="row">
        <button onClick={upload}>Upload</button>
      </div>
      <div className="msg">{msg}</div>

      <h3>Your Uploads</h3>
      {list.length===0 ? <p>No uploads yet</p> : (
        <ul className="list">
          {list.map(s => <li key={s.id}><a href={s.file_data} target="_blank" rel="noreferrer">{s.filename}</a> <small>{new Date(s.uploaded_at).toLocaleString()}</small><div className="muted small">{s.comment}</div></li>)}
        </ul>
      )}
    </div>
  );
}

/* ---------- NOTES ---------- */
function Notes({ user }) {
  const [title,setTitle] = useState('');
  const [content,setContent] = useState('');
  const [reminder,setReminder] = useState('');
  const [list, setList] = useState(readStorage(STORAGE_KEYS.NOTES, []).filter(n=>n.user_id===user.id).reverse());
  const [msg,setMsg] = useState('');

  function createNote() {
    if (!title||!content) { setMsg('Add title and content'); return; }
    const notes = readStorage(STORAGE_KEYS.NOTES, []);
    const rec = { id: uid('n'), user_id: user.id, title, content, reminder: reminder || null, created_at: Date.now() };
    notes.push(rec);
    writeStorage(STORAGE_KEYS.NOTES, notes);
    setList(notes.filter(n=>n.user_id===user.id).reverse());
    setTitle(''); setContent(''); setReminder(''); setMsg('Saved ✓');
    setTimeout(()=>setMsg(''),2000);
  }
  function del(id) {
    let notes = readStorage(STORAGE_KEYS.NOTES, []);
    notes = notes.filter(n=>n.id!==id);
    writeStorage(STORAGE_KEYS.NOTES, notes);
    setList(notes.filter(n=>n.user_id===user.id).reverse());
  }

  return (
    <div className="card">
      <h2>Study Notes</h2>
      <input placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
      <textarea placeholder="Write your notes..." value={content} onChange={e=>setContent(e.target.value)} />
      <div className="row">
        <label>Reminder (optional) <input type="datetime-local" value={reminder} onChange={e=>setReminder(e.target.value)} /></label>
      </div>
      <div className="row">
        <button onClick={createNote}>Add Note</button>
      </div>
      <div className="msg">{msg}</div>

      <h3>Your Notes</h3>
      {list.length===0 ? <p>No notes yet</p> : (
        <ul className="notes">
          {list.map(n=>(
            <li key={n.id}>
              <div className="note-head"><b>{n.title}</b> <button onClick={()=>del(n.id)} className="muted">Delete</button></div>
              <div className="note-body">{n.content}</div>
              {n.reminder && <div className="small muted">Reminder: {new Date(n.reminder).toLocaleString()}</div>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- REPORTS ---------- */
function Reports({ user }) {
  const [from,setFrom] = useState('');
  const [to,setTo] = useState('');
  const [report, setReport] = useState(null);

  function buildReport() {
    // default range: last 30 days
    const toDate = to ? new Date(to) : new Date();
    const fromDate = from ? new Date(from) : new Date(Date.now() - 1000*60*60*24*30);
    const att = readStorage(STORAGE_KEYS.ATT, []).filter(a => a.user_id === user.id);
    const marks = readStorage(STORAGE_KEYS.MARKS, []).filter(m => m.user_id === user.id);
    const assigns = readStorage(STORAGE_KEYS.ASSIGN, []).filter(a => a.user_id === user.id);
    const attInRange = att.filter(a => {
      const d = new Date(a.date + 'T00:00:00');
      return d >= fromDate && d <= toDate;
    });
    // attendance percentage: number of unique dates attended / total days in range
    const uniqueDates = Array.from(new Set(attInRange.map(a=>a.date)));
    const totalDays = Math.max(1, Math.ceil((toDate - fromDate)/(1000*60*60*24))+1);
    const percent = Math.round((uniqueDates.length / totalDays) * 100);
    const r = {
      attendance_days: uniqueDates.length,
      total_days: totalDays,
      attendance_percent: percent,
      assignments_submitted: assigns.length,
      marks: marks
    };
    setReport(r);
  }

  return (
    <div className="card">
      <h2>Performance Report</h2>
      <div className="row">
        <label>From <input type="date" value={from} onChange={e=>setFrom(e.target.value)} /></label>
        <label>To <input type="date" value={to} onChange={e=>setTo(e.target.value)} /></label>
        <button onClick={buildReport}>Generate</button>
      </div>
      {report && (
        <div className="report">
          <p>Attendance: <b>{report.attendance_days}</b> days / <b>{report.total_days}</b> days ({report.attendance_percent}%)</p>
          <p>Assignments submitted: <b>{report.assignments_submitted}</b></p>
          <h4>Marks</h4>
          {report.marks.length===0 ? <p>No marks recorded</p> : (
            <table className="table"><thead><tr><th>Subject</th><th>Marks</th><th>Total</th></tr></thead>
              <tbody>{report.marks.map(m=> <tr key={m.id}><td>{m.subject}</td><td>{m.marks}</td><td>{m.total_marks}</td></tr>)}</tbody>
            </table>
          )}
        </div>
      )}
      <p className="muted small">Note: This demo computes attendance % simply as unique attended days / total days in range.</p>
    </div>
  );
}

/* ---------- TEACHER DASHBOARD ---------- */
function TeacherDashboard({ user }) {
  const users = readStorage(STORAGE_KEYS.USERS, []);
  const attendance = readStorage(STORAGE_KEYS.ATT, []);
  const [from,setFrom] = useState('');
  const [to,setTo] = useState('');
  const [filterUser,setFilterUser] = useState('');
  const [results,setResults] = useState([]);

  function query() {
    const toDate = to ? new Date(to) : new Date();
    const fromDate = from ? new Date(from) : new Date(Date.now() - 1000*60*60*24*30);
    const rows = attendance.filter(a => {
      const d = new Date(a.date + 'T00:00:00');
      if (d < fromDate || d > toDate) return false;
      if (filterUser && a.user_id !== filterUser) return false;
      return true;
    }).map(r => {
      const u = users.find(x => x.id === r.user_id) || { name: 'Unknown' };
      return { ...r, name: u.name, email: u.email, roll_no: u.roll_no };
    }).sort((a,b)=> b.created_at - a.created_at);
    setResults(rows);
  }

  function downloadCSV() {
    if (results.length === 0) return;
    const rows = [['Name','Email','Roll','Date','Time','Location']];
    results.forEach(r => rows.push([r.name, r.email || '', r.roll_no || '', r.date, r.time, r.location.replace(/,/g,';')]));
    const csv = rows.map(r => r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `attendance_${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  function printTable() {
    const html = renderHTMLForPrint(results);
    const w = window.open('', '_blank');
    w.document.write(html);
    w.document.close();
    w.print();
  }

  return (
    <div className="card">
      <h2>Teacher — Attendance Viewer</h2>
      <div className="row">
        <label>From <input type="date" value={from} onChange={e=>setFrom(e.target.value)} /></label>
        <label>To <input type="date" value={to} onChange={e=>setTo(e.target.value)} /></label>
        <label>Student <select value={filterUser} onChange={e=>setFilterUser(e.target.value)}><option value="">All students</option>{users.filter(u=>u.role==='student').map(s=> <option key={s.id} value={s.id}>{s.name} ({s.roll_no})</option>)}</select></label>
        <button onClick={query}>Query</button>
      </div>

      <div className="row">
        <button onClick={downloadCSV}>Download CSV</button>
        <button onClick={printTable}>Print</button>
      </div>

      <h3>Results ({results.length})</h3>
      {results.length === 0 ? <p>No records</p> : (
        <table className="table">
          <thead><tr><th>Name</th><th>Roll</th><th>Date</th><th>Time</th><th>Location</th></tr></thead>
          <tbody>
            {results.map(r => <tr key={r.id}><td>{r.name}</td><td>{r.roll_no}</td><td>{r.date}</td><td>{r.time}</td><td>{r.location}</td></tr>)}
          </tbody>
        </table>
      )}
    </div>
  );
}
function renderHTMLForPrint(rows) {
  const rowsHtml = rows.map(r => `<tr><td>${r.name}</td><td>${r.roll_no}</td><td>${r.date}</td><td>${r.time}</td><td>${r.location}</td></tr>`).join('');
  return `<!doctype html><html><head><title>Attendance</title><style>table{width:100%;border-collapse:collapse}td,th{border:1px solid #222;padding:6px}</style></head><body><h2>Attendance Export</h2><table><thead><tr><th>Name</th><th>Roll</th><th>Date</th><th>Time</th><th>Location</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
}

/* ---------- STYLES (index.css imported) ---------- */

export default App;
