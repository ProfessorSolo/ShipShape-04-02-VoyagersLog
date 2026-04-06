const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const passport = require('./config/passport');
const path = require('path');

const Log = require('./models/Log');
const User = require('./models/User');
const requireAuth = require('./middleware/requireAuth');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const MONGO_URI = process.env.MONGO_URI;
const SESSION_SECRET = process.env.SESSION_SECRET;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    seedAdminUser();
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error);
  });

app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: MONGO_URI,
    }),
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'voyagers-log-api' });
});

app.get('/api/voyages', async (req, res) => {
  try {
    const logs = await Log.find({ status: 'approved' }).sort({ createdAt: -1 });
    res.json(logs);
  } catch (error) {
    console.error('Error fetching voyages:', error);
    res.status(500).json({ error: 'Failed to fetch voyage entries' });
  }
});

app.post('/api/voyages', async (req, res) => {
  try {
    const { voyagerName, message } = req.body;

    if (!voyagerName || !message) {
      return res.status(400).json({
        error: 'voyagerName and message are required',
      });
    }

    const newLog = await Log.create({
      voyagerName,
      message,
    });

    res.status(201).json({
      success: true,
      message: 'Voyage entry submitted for review',
      log: newLog,
    });
  } catch (error) {
    console.error('Error creating voyage entry:', error);
    res.status(500).json({ error: 'Failed to create voyage entry' });
  }
});

app.post('/api/login', passport.authenticate('local'), (req, res) => {
  res.json({
    success: true,
    message: 'Login successful',
    user: {
      username: req.user.username,
      role: req.user.role,
    },
  });
});

app.post('/api/logout', (req, res, next) => {
  req.logout((error) => {
    if (error) {
      return next(error);
    }

    req.session.destroy((sessionError) => {
      if (sessionError) {
        return next(sessionError);
      }

      res.clearCookie('connect.sid');
      res.json({ success: true, message: 'Logout successful' });
    });
  });
});

app.get('/api/admin/pending', requireAuth, async (req, res) => {
  try {
    const pendingLogs = await Log.find({ status: 'pending' }).sort({
      createdAt: -1,
    });
    res.json(pendingLogs);
  } catch (error) {
    console.error('Error fetching pending voyages:', error);
    res.status(500).json({ error: 'Failed to fetch pending entries' });
  }
});

app.patch('/api/admin/voyages/:id/approve', requireAuth, async (req, res) => {
  try {
    const updatedLog = await Log.findByIdAndUpdate(
      req.params.id,
      { status: 'approved' },
      { new: true }
    );

    if (!updatedLog) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    res.json({
      success: true,
      message: 'Entry approved',
      log: updatedLog,
    });
  } catch (error) {
    console.error('Error approving voyage entry:', error);
    res.status(500).json({ error: 'Failed to approve entry' });
  }
});

app.patch('/api/admin/voyages/:id/hide', requireAuth, async (req, res) => {
  try {
    const updatedLog = await Log.findByIdAndUpdate(
      req.params.id,
      { status: 'hidden' },
      { new: true }
    );

    if (!updatedLog) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    res.json({
      success: true,
      message: 'Entry hidden',
      log: updatedLog,
    });
  } catch (error) {
    console.error('Error hiding voyage entry:', error);
    res.status(500).json({ error: 'Failed to hide entry' });
  }
});

async function seedAdminUser() {
  const bcrypt = require('bcrypt');

  try {
    const existingAdmin = await User.findOne({
      username: process.env.ADMIN_USERNAME,
    });

    if (existingAdmin) {
      return;
    }

    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);

    await User.create({
      username: process.env.ADMIN_USERNAME,
      passwordHash,
      role: 'admin',
    });

    console.log('Seeded default admin user');
  } catch (error) {
    console.error('Error seeding admin user:', error);
  }
}

if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '../client/dist');

  app.use(express.static(distPath));

  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, HOST, () => {
  console.log(`Voyager's Log API listening on port ${PORT}`);
});
