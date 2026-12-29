import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';

export const Avatar = ({ name }) => {
  const label = name || '?';
  const hue = [...label].reduce((a, c) => a + c.charCodeAt(0) * 7, 0) % 360;
  return <span className="avatar" style={{ background: `hsl(${hue} 65% 82%)` }}>{label[0].toUpperCase()}</span>;
};
export default function Post({ post, me, onChange, onDelete }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const liked = post.likes.includes(me._id);
  const name = post.author?.username || 'deleted';
  const run = fn => fn().catch(e => alert(e.message));

  const comment = e => {
    e.preventDefault();
    if (!text.trim()) return;
    run(async () => { onChange(await api(`/posts/${post._id}/comments`, 'POST', { text })); setText(''); });
  };

  return (
    <article className="card">
      <header>
        <Avatar name={name} />
        <div><Link to={`/u/${name}`}>{name}</Link><time>{new Date(post.createdAt).toLocaleString()}</time></div>
        {post.author?._id === me._id && (
          <button className="quiet" onClick={() => confirm('Delete this post?') && run(async () => { await api(`/posts/${post._id}`, 'DELETE'); onDelete(post._id); })}>Delete</button>
        )}
      </header>
      <p className="body">{post.text}</p>
      <footer>
        <button className={liked ? 'chip on' : 'chip'} aria-pressed={liked} onClick={() => run(async () => onChange(await api(`/posts/${post._id}/like`, 'POST')))}>♥ {post.likes.length}</button>
        <button className="chip" aria-expanded={open} onClick={() => setOpen(!open)}>Comments {post.comments.length}</button>
      </footer>
      {open && (
        <div className="comments">
          {post.comments.map(c => <p key={c._id}><b>{c.author?.username}</b> {c.text}</p>)}
          <form onSubmit={comment}>
            <input value={text} maxLength={300} onChange={e => setText(e.target.value)} placeholder="Write a comment" />
            <button>Reply</button>
          </form>
        </div>
      )}
    </article>
  );
}
