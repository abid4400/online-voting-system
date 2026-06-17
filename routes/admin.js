const express  = require('express');
const router   = express.Router();
const Vote     = require('../models/Vote');
const User     = require('../models/User');
const { voteTallyAlgorithm, fraudDetectionAlgorithm } = require('../algorithms/voteAlgorithms');
const { ensureAuthenticated } = require('../middleware/auth');

// Middleware: admin only
function ensureAdmin(req, res, next) {
  if (req.isAuthenticated() && req.user.role === 'admin') return next();
  req.flash('error_msg', '🚫 Admin access only.');
  res.redirect('/votes');
}

// ── GET /admin — main dashboard ──────────────────────────────
router.get('/', ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const votes = await Vote.find().populate('voter', 'name email').sort({ createdAt: -1 });
    const users = await User.find().select('-password').sort({ createdAt: -1 });

    // Run both algorithms
    const tally = await voteTallyAlgorithm(votes);
    const fraud = await fraudDetectionAlgorithm(votes);

    // Summary stats
    const stats = {
      totalVotes:      votes.length,
      totalUsers:      users.length,
      validVotes:      votes.filter(v => v.status === 'valid').length,
      suspiciousVotes: votes.filter(v => v.status === 'suspicious').length,
      fraudFlagged:    votes.filter(v => v.fraudFlag).length,
      totalCandidates: tally.results.length,
    };

    res.render('admin/dashboard', {
      title: 'Admin Dashboard',
      votes,
      users,
      stats,
      tally,
      fraud,
    });
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Failed to load admin dashboard.');
    res.redirect('/votes');
  }
});

// ── GET /admin/votes — all votes table ──────────────────────
router.get('/votes', ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const votes = await Vote.find().populate('voter', 'name email').sort({ createdAt: -1 });
    res.render('admin/votes', { title: 'All Votes', votes });
  } catch (err) {
    res.redirect('/admin');
  }
});

// ── GET /admin/users — all users ────────────────────────────
router.get('/users', ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.render('admin/users', { title: 'All Users', users });
  } catch (err) {
    res.redirect('/admin');
  }
});

// ── GET /admin/algorithms — live algorithm output ────────────
router.get('/algorithms', ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const votes = await Vote.find().sort({ createdAt: 1 });
    const tally = await voteTallyAlgorithm(votes);
    const fraud = await fraudDetectionAlgorithm(votes);
    res.render('admin/algorithms', { title: 'Algorithm Analysis', tally, fraud });
  } catch (err) {
    res.redirect('/admin');
  }
});

// ── DELETE /admin/votes/:id — delete any vote ───────────────
router.delete('/votes/:id', ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    await Vote.findByIdAndDelete(req.params.id);
    req.flash('success_msg', 'Vote deleted by admin.');
    res.redirect('/admin/votes');
  } catch (err) {
    req.flash('error_msg', 'Failed to delete.');
    res.redirect('/admin/votes');
  }
});

// ── POST /admin/users/:id/toggle-role ───────────────────────
router.post('/users/:id/make-admin', ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    user.role  = user.role === 'admin' ? 'voter' : 'admin';
    await user.save();
    req.flash('success_msg', `${user.name} is now ${user.role}.`);
    res.redirect('/admin/users');
  } catch (err) {
    res.redirect('/admin/users');
  }
});

module.exports = router;
