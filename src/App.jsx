import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [authData, setAuthData] = useState({ username: '', password: '', role: 'Student' });
  
  const [items, setItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({ title: '', type: 'Lost', location: '', description: '', contact: '' });

  const handleAuth = async (e) => {
    e.preventDefault();
    const path = isRegistering ? 'register' : 'login';
    try {
      const res = await axios.post(`http://localhost:5000/api/${path}`, authData);
      if (isRegistering) { setIsRegistering(false); alert("User Created!"); }
      else { setCurrentUser(res.data); setIsLoggedIn(true); }
    } catch (err) { alert("Auth Failed"); }
  };

  useEffect(() => { if (isLoggedIn) fetchItems(); }, [isLoggedIn]);

  const fetchItems = async () => {
    const res = await axios.get('http://localhost:5000/api/items');
    setItems(res.data);
  };

  const handlePost = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    Object.keys(form).forEach(key => formData.append(key, form[key]));
    formData.append('reportedBy', currentUser.username);
    if (file) formData.append('image', file);

    await axios.post('http://localhost:5000/api/items', formData);
    setForm({ title: '', type: 'Lost', location: '', description: '', contact: '' });
    setFile(null);
    fetchItems();
  };

  if (!isLoggedIn) {
    return (
      <div className="login-overlay">
        <div className="login-box">
          <h1>{isRegistering ? "Register" : "College Login"}</h1>
          <form onSubmit={handleAuth}>
            <select onChange={e => setAuthData({...authData, role: e.target.value})}>
              <option value="Student">Student</option>
              <option value="Official">Official</option>
            </select>
            <input type="text" placeholder="Username" onChange={e => setAuthData({...authData, username: e.target.value})} required />
            <input type="password" placeholder="Password" onChange={e => setAuthData({...authData, password: e.target.value})} required />
            <button type="submit">{isRegistering ? "Sign Up" : "Login"}</button>
          </form>
          <p onClick={() => setIsRegistering(!isRegistering)} className="toggle">Toggle Login/Signup</p>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <nav className="navbar">
        <span>College Portal</span>
        <div className="user-nav">
          {currentUser.username} ({currentUser.role})
          <button onClick={() => setIsLoggedIn(false)} className="logout">Logout</button>
        </div>
      </nav>

      <div className="search-container">
        <input type="text" placeholder="Search items..." onChange={e => setSearchTerm(e.target.value)} />
      </div>

      <div className="main-content">
        <form className="report-form" onSubmit={handlePost}>
          <h2>Report Item</h2>
          <input placeholder="Item Name" value={form.title} onChange={e => setForm({...form, title: e.target.value})} required />
          <select value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
            <option value="Lost">Lost</option>
            <option value="Found">Found</option>
          </select>
          <input placeholder="Location" value={form.location} onChange={e => setForm({...form, location: e.target.value})} required />
          <input placeholder="Contact" value={form.contact} onChange={e => setForm({...form, contact: e.target.value})} required />
          <textarea placeholder="Description" value={form.description} onChange={e => setForm({...form, description: e.target.value})} required />
          <input type="file" accept="image/*" onChange={e => setFile(e.target.files[0])} />
          <button type="submit">Post Report</button>
        </form>

        <div className="feed">
          <div className="cards">
            {items.filter(i => i.title.toLowerCase().includes(searchTerm.toLowerCase())).map(item => (
              <div key={item._id} className={`item-card ${item.type.toLowerCase()} ${item.status}`}>
                {item.image && <img src={`http://localhost:5000${item.image}`} className="card-img" alt="item" />}
                <div className="card-header">
                  <span className="tag">{item.type}</span>
                  {item.status === 'Resolved' && <span className="resolved-tag">Returned ✅</span>}
                </div>
                <h3>{item.title}</h3>
                <p>📍 {item.location}</p>
                <small>By: {item.reportedBy}</small>
                {item.status === 'Active' && currentUser.role === 'Official' && (
                  <button onClick={() => axios.patch(`http://localhost:5000/api/items/${item._id}`).then(fetchItems)}>Mark Returned</button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;