import { useEffect, useState, useCallback } from 'react';
import { Routes, Route, Link, NavLink, useParams } from 'react-router-dom';
import { api } from './api';
import Post, { Avatar } from './Post.jsx';

function Auth({ onLogin }) {
  const [join, setJoin] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const set = e => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async e => {
    e.preventDefault();
    try { onLogin(await api(join ? '/register' : '/login', 'POST', form)); }
    catch (err) { setError(err.message); }
  };
  return (
    <main className="auth">
      <section><h1>Circle</h1><p>Say something. See who answers.</p></section>
      <form className="card" onSubmit={submit}>
        <h2>{join ? 'Create your account' : 'Log in'}</h2>
        <label>Email<input name="email" type="email" autoComplete="email" value={form.email} onChange={set} required /></label>
        <label>Password<input name="password" type="password" value={form.password} onChange={set} required minLength={6} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button>{join ? 'Create account' : 'Log in'}</button>
        <button type="button" className="quiet" onClick={() => { setJoin(!join); setError(''); }}>{join ? 'I already have an account' : 'New here? Create an account'}</button>
      </form>
    </main>
  );
}

function usePosts(query) {
  const [posts, setPosts] = useState(null);
  useEffect(() => {
    let live = true;
    setPosts(null);
    if (query !== null) api('/posts' + query).then(p => live && setPosts(p)).catch(() => live && setPosts([]));
    return () => { live = false; };
  }, [query]);
  return [posts, setPosts];
}

const List = ({ posts, setPosts, me, empty }) =>
  !posts ? <p className="empty">Loading posts…</p> :
  !posts.length ? <p className="empty">{empty}</p> :
  posts.map(p => <Post key={p._id} post={p} me={me}
    onChange={n => setPosts(all => all.map(x => x._id === n._id ? n : x))}
    onDelete={id => setPosts(all => all.filter(x => x._id !== id))} />);

function Feed({ me }) {
  const [tab, setTab] = useState('all');
  const [posts, setPosts] = usePosts(`?feed=${tab}`);
  const [text, setText] = useState('');
  const publish = async e => {
    e.preventDefault();
    if (!text.trim()) return;
    try { const p = await api('/posts', 'POST', { text }); setPosts(all => [p, ...(all || [])]); setText(''); }
    catch (err) { alert(err.message); }
  };
  return (<>
    <form className="card composer" onSubmit={publish}>
      <textarea value={text} maxLength={500} onChange={e => setText(e.target.value)} placeholder="What’s on your mind?" />
      <div><small>{text.length}/500</small><button disabled={!text.trim()}>Publish</button></div>
    </form>
    <nav className="tabs">{[['all', 'Everyone'], ['following', 'Following']].map(([k, l]) =>
      <button key={k} className={tab === k ? 'chip on' : 'chip'} onClick={() => setTab(k)}>{l}</button>)}</nav>
    <List posts={posts} setPosts={setPosts} me={me} empty={tab === 'all' ? 'No posts yet. Publish the first one.' : 'Follow people to see their posts here.'} />
  </>);
}

function Profile({ me }) {
  const { name } = useParams();
  const [user, setUser] = useState(null);
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(() => api(`/users/${name}`).then(u => { setUser(u); setBio(u.bio); setError(''); }).catch(e => setError(e.message)), [name]);
  useEffect(() => { setUser(null); load(); }, [load]);
  const current = user?.username === name ? user : null;
  const [posts, setPosts] = usePosts(current ? `?author=${current._id}` : null);
  if (error) return <p className="empty">{error}</p>;
  if (!current) return <p className="empty">Loading profile…</p>;
  const mine = current._id === me._id;
  const following = current.followers.includes(me._id);
  const act = fn => fn().then(load).catch(e => alert(e.message));
  return (<>
    <section className="card profile">
      <Avatar name={current.username} />
      <h2>{current.username}</h2>
      <p>{current.bio || 'No bio yet.'}</p>
      <p><b>{current.followers.length}</b> followers, <b>{current.following.length}</b> following</p>
      {mine ? (
        <form onSubmit={e => { e.preventDefault(); act(() => api('/me', 'PUT', { bio })); }}>
          <input value={bio} maxLength={160} onChange={e => setBio(e.target.value)} placeholder="Add a short bio" /><button>Save bio</button>
        </form>
      ) : <button onClick={() => act(() => api(`/users/${current._id}/follow`, 'POST'))}>{following ? 'Unfollow' : 'Follow'}</button>}
    </section>
    <List posts={posts} setPosts={setPosts} me={me} empty="No posts yet." />
  </>);
}

function People() {
  const [users, setUsers] = useState([]);
  useEffect(() => { api('/users').then(setUsers).catch(() => {}); }, []);
  return (
    <aside className="card">
      <h3>People to meet</h3>
      {users.length ? users.map(u => <Link key={u._id} to={`/u/${u.username}`}><Avatar name={u.username} />{u.username}</Link>) : <p>No one else has joined yet.</p>}
    </aside>
  );
}

export default function App() {
  const [me, setMe] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const login = ({ token, user }) => { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); setMe(user); };
  if (!me) return <Auth onLogin={login} />;
  return (<>
    <div className="bar">
      <Link className="logo" to="/">Circle</Link>
      <NavLink to="/" end>Home</NavLink>
      <NavLink to={`/u/${me.username}`}>Profile</NavLink>
      <button className="quiet" onClick={() => { localStorage.clear(); setMe(null); }}>Log out</button>
    </div>
    <div className="layout">
      <main>
        <Routes>
          <Route path="/" element={<Feed me={me} />} />
          <Route path="/u/:name" element={<Profile me={me} />} />
          <Route path="*" element={<p className="empty">Page not found.</p>} />
        </Routes>
      </main>
      <People />
    </div>
  </>);
}
