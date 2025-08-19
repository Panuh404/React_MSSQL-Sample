import { useEffect, useState } from 'react';
import axios from 'axios';
import './App.css';

const emptyForm = { id: null, name: '', description: ''};

export default function App() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  // Wait till the items load
  async function load() {
    setLoading(true);
    setErr('');
    try {
      const { data } = await axios.get(`/api/items`);
      setItems(data);
    }
    catch (exception) {
      setErr('Failed to load items: ' + exception.message);
    }
    finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  // Submit the form
  async function onSubmit(event) {
    event.preventDefault();
    if (!form.name.trim()) return;

    try {
      if(form.id == null) {
        const { data } = await axios.post(`/api/items`, {
          Name: form.name,
          Description: form.description
        });
        setItems(prev => [data, ...prev]);
      }

      else {
        const { data } = await axios.put(`/api/items/${form.id}`, {
          Name: form.name,
          Description: form.description
        });
        setItems(prev => prev.map(it => it.Id === data.Id ? data : it));
      }
      setForm(emptyForm);
    }
    catch (exception) {
      setErr('Failed to save item: ' + exception.message);
    }
  }

  // delete item
  async function onDelete(id) {
    try {
      await axios.delete(`/api/items/${id}`);
      setItems(prev => prev.filter(it => it.Id !== id));
      if (form.id === id) setForm(emptyForm);
    }
    catch (exception) {
      setErr('Failed to delete item: ' + exception.message);
    }
  }

  // edit item
  function onEdit(it) {
    setForm({ id: it.Id, name: it.Name, description: it.Description ?? '' });
  }


  return (
    <div style={{ maxWidth: 1200, margin: '2rem auto', padding: '0 1rem' }}>
      <h1>Super Awesome App</h1>

      <form onSubmit={onSubmit} style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
        <input
          placeholder="Name"
          value={form.name}
          onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
        />
        <textarea
          placeholder="Description"
          rows={3}
          value={form.description}
          onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
        />
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit">{form.id == null ? 'Create' : 'Update'}</button>
          {form.id != null && <button type="button" onClick={() => setForm(emptyForm)}>Cancel</button>}
        </div>
      </form>

      {err && <div style={{ color: 'crimson', marginBottom: 12 }}>{err}</div>}
      {loading ? <p>Loading…</p> : (
        <table width="100%" cellPadding="5" style={{ borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th align="left">Id</th>
              <th align="left">Name</th>
              <th align="left">Description</th>
              <th align="left">CreatedAt (Local)</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map(it => (
              <tr key={it.Id} style={{ borderTop: '1px solid #ddd' }}>
                <td>{it.Id}</td>
                <td>{it.Name}</td>
                <td>{it.Description}</td>
                <td>{new Date(it.CreatedAt).toLocaleString()}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button onClick={() => onEdit(it)}>Edit</button>{' '}
                  <button onClick={() => onDelete(it.Id)}>Delete</button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan="5" style={{ opacity: .7 }}>No items yet</td></tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}