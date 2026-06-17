const express  = require('express');
const router   = express.Router();
const bcrypt   = require('bcryptjs');
const passport = require('passport');
const User     = require('../models/User');
const { forwardAuthenticated } = require('../middleware/auth');

// Register Page
router.get('/register', forwardAuthenticated, (req, res) => {
  res.render('auth/register', { title: 'Register', errors: [], name: '', email: '' });
});

// Register Handle
router.post('/register', async (req, res) => {
  const { name, email, password, password2 } = req.body;
  let errors = [];

  if (!name || !email || !password || !password2) errors.push({ msg: 'Please fill in all fields.' });
  if (password !== password2)   errors.push({ msg: 'Passwords do not match.' });
  if (password && password.length < 6) errors.push({ msg: 'Password must be at least 6 characters.' });

  if (errors.length > 0) return res.render('auth/register', { errors, name, email, title: 'Register' });

  try {
    const existing = await User.findOne({ email });
    if (existing) {
      errors.push({ msg: 'Email already registered.' });
      return res.render('auth/register', { errors, name, email, title: 'Register' });
    }
    const hash = await bcrypt.hash(password, 10);
    const ip   = req.ip || req.connection.remoteAddress;
    await User.create({ name, email, password: hash, ipAddress: ip });
    req.flash('success_msg', 'Registered successfully! Please log in.');
    res.redirect('/auth/login');
  } catch (err) {
    console.error(err);
    res.render('auth/register', { errors: [{ msg: 'Server error.' }], name: '', email: '', title: 'Register' });
  }
});

// Login Page
router.get('/login', forwardAuthenticated, (req, res) => {
  res.render('auth/login', { title: 'Login' });
});

// Login Handle
router.post('/login', (req, res, next) => {
  passport.authenticate('local', {
    successRedirect: '/votes',
    failureRedirect: '/auth/login',
    failureFlash: true
  })(req, res, next);
});

// Logout
router.get('/logout', (req, res, next) => {
  req.logout(err => {
    if (err) return next(err);
    req.flash('success_msg', 'You have been logged out.');
    res.redirect('/auth/login');
  });
});

module.exports = router;
