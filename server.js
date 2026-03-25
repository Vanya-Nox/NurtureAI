// =============================================
// NurtureAI — Backend Server (Node.js + Express)
// =============================================
// This file IS your backend. It runs on a server
// (Railway) and your HTML pages talk to it via
// API calls. Your Supabase keys stay here —
// safely on the server, never in the browser.
// =============================================

// ── Load environment variables from .env file
require('dotenv').config();

// ── Import packages
const express   = require('express');
const cors      = require('cors');
const { createClient } = require('@supabase/supabase-js');

// ── Create the Express app (this IS the server)
const app = express();

// ── Connect to Supabase using the SERVICE key
// The service key has full database access — keep it secret!
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

// ── Middleware (code that runs on every request)
app.use(express.json()); // lets the server read JSON from requests

// CORS — tells the server which websites are allowed to talk to it
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// ── Serve your HTML/CSS/JS files as a website
// When someone visits your URL they get index.html
app.use(express.static('public'));

// =============================================
// HELPER — verify the user's login token
// Every protected route calls this first
// =============================================
async function getAuthUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;

  const token = authHeader.split(' ')[1];
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return null;
  return user;
}

// =============================================
// HEALTH CHECK
// Visit /api/health to confirm the server is running
// =============================================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'NurtureAI backend is running',
    timestamp: new Date().toISOString()
  });
});

// =============================================
// AUTH ROUTES
// =============================================

// POST /api/auth/signup
// Creates a new user account
app.post('/api/auth/signup', async (req, res) => {
  const { fullName, email, phone, password } = req.body;

  // Validate required fields
  if (!email || !password || !fullName) {
    return res.status(400).json({ error: 'Full name, email, and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  try {
    // 1. Create the user in Supabase Auth
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { full_name: fullName, phone },
      email_confirm: true  // skip email confirmation for now
    });

    if (error) return res.status(400).json({ error: error.message });

    // 2. Create their profile row
    await supabase.from('profiles').upsert({
      id:        data.user.id,
      full_name: fullName,
      email,
      phone,
      streak:    0
    });

    res.status(201).json({
      message: 'Account created successfully',
      userId: data.user.id
    });

  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

// POST /api/auth/login
// Signs in an existing user, returns a session token
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) return res.status(401).json({ error: 'Invalid email or password' });

    // Send back the token — the browser stores this and sends it with every request
    res.json({
      token:   data.session.access_token,
      user: {
        id:       data.user.id,
        email:    data.user.email,
        fullName: data.user.user_metadata?.full_name || ''
      }
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

// =============================================
// USER / PROFILE ROUTES
// =============================================

// GET /api/profile
// Returns the logged-in user's profile
app.get('/api/profile', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) return res.status(404).json({ error: 'Profile not found' });
  res.json(data);
});

// PUT /api/profile
// Updates the logged-in user's profile
app.put('/api/profile', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const { fullName, phone } = req.body;

  const { data, error } = await supabase
    .from('profiles')
    .update({ full_name: fullName, phone })
    .eq('id', user.id)
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });
  res.json({ message: 'Profile updated', profile: data });
});

// =============================================
// CHILDREN ROUTES
// =============================================

// GET /api/children
// Returns all children linked to this parent
app.get('/api/children', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const { data, error } = await supabase
    .from('children')
    .select('*')
    .eq('parent_id', user.id)
    .order('created_at');

  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

// POST /api/children
// Adds a new child to this parent's account
app.post('/api/children', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const { name, age, grade } = req.body;
  if (!name) return res.status(400).json({ error: 'Child name is required' });

  const { data, error } = await supabase
    .from('children')
    .insert({ parent_id: user.id, name, age, grade })
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json({ message: 'Child added', child: data });
});

// DELETE /api/children/:id
// Removes a child profile
app.delete('/api/children/:id', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const { error } = await supabase
    .from('children')
    .delete()
    .eq('id', req.params.id)
    .eq('parent_id', user.id); // ensures parent can only delete their own child

  if (error) return res.status(400).json({ error: error.message });
  res.json({ message: 'Child removed' });
});

// =============================================
// SAVED ACTIVITIES ROUTES
// =============================================

// GET /api/activities
// Returns all saved activities for this user
app.get('/api/activities', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const { data, error } = await supabase
    .from('saved_activities')
    .select('*, children(name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

// POST /api/activities
// Saves a generated activity
app.post('/api/activities', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const { topic, subject, content, childId } = req.body;
  if (!topic || !subject) return res.status(400).json({ error: 'Topic and subject are required' });

  const { data, error } = await supabase
    .from('saved_activities')
    .insert({ user_id: user.id, child_id: childId || null, topic, subject, content })
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json({ message: 'Activity saved', activity: data });
});

// DELETE /api/activities/:id
app.delete('/api/activities/:id', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const { error } = await supabase
    .from('saved_activities')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', user.id);

  if (error) return res.status(400).json({ error: error.message });
  res.json({ message: 'Activity deleted' });
});

// =============================================
// PROGRESS ROUTES
// =============================================

// GET /api/progress
// Returns full progress history, optionally filtered by child
app.get('/api/progress', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const { childId } = req.query;

  let query = supabase
    .from('progress_log')
    .select('*, children(name)')
    .eq('user_id', user.id)
    .order('completed_at', { ascending: false });

  if (childId) query = query.eq('child_id', childId);

  const { data, error } = await query;
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

// POST /api/progress
// Logs a completed activity session
app.post('/api/progress', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const { childId, subject, topic, score, durationMin } = req.body;
  if (!subject || !topic) return res.status(400).json({ error: 'Subject and topic are required' });

  const { data, error } = await supabase
    .from('progress_log')
    .insert({
      user_id:      user.id,
      child_id:     childId || null,
      subject,
      topic,
      score:        score || null,
      duration_min: durationMin || null,
      completed_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });

  // Recalculate and update streak after logging progress
  const streak = await recalculateStreak(user.id);
  await supabase.from('profiles').update({ streak }).eq('id', user.id);

  res.status(201).json({ message: 'Progress logged', entry: data, streak });
});

// GET /api/progress/stats
// Returns summary stats: total sessions, subjects, streak
app.get('/api/progress/stats', async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const { data, error } = await supabase
    .from('progress_log')
    .select('subject, completed_at')
    .eq('user_id', user.id)
    .order('completed_at', { ascending: false });

  if (error) return res.status(400).json({ error: error.message });

  const subjects = [...new Set((data || []).map(r => r.subject))];
  const streak   = calculateStreak((data || []).map(r => r.completed_at));

  res.json({
    totalSessions:   data?.length || 0,
    subjectsCovered: subjects.length,
    subjects,
    streak
  });
});

// ── Streak calculation helper ──
function calculateStreak(timestamps) {
  const days = [...new Set(timestamps.map(t => t.slice(0, 10)))].sort().reverse();
  let streak  = 0;
  let current = new Date().toISOString().slice(0, 10);
  for (const day of days) {
    if (day === current) {
      streak++;
      const d = new Date(current);
      d.setDate(d.getDate() - 1);
      current = d.toISOString().slice(0, 10);
    } else break;
  }
  return streak;
}

async function recalculateStreak(userId) {
  const { data } = await supabase
    .from('progress_log')
    .select('completed_at')
    .eq('user_id', userId);
  return calculateStreak((data || []).map(r => r.completed_at));
}

// =============================================
// CATCH-ALL — serve index.html for any unknown route
// This makes navigation work when someone refreshes a page
// =============================================
app.get('*', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

// =============================================
// START THE SERVER
// =============================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════╗
  ║   🌱 NurtureAI Server Running        ║
  ║   http://localhost:${PORT}             ║
  ╚══════════════════════════════════════╝
  `);
});