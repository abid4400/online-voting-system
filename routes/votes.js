const express      = require('express');
const router       = express.Router();
const Vote         = require('../models/Vote');
const { ensureAuthenticated } = require('../middleware/auth');
const detectFraud  = require('../middleware/fraudDetection');

// GET all votes (dashboard)
router.get('/', ensureAuthenticated, async (req, res) => {
  try {
    const votes    = await Vote.find({ voter: req.user._id }).sort({ createdAt: -1 });
    const allVotes = req.user.role === 'admin'
      ? await Vote.find().populate('voter', 'name email').sort({ createdAt: -1 })
      : [];
    res.render('votes/index', { title: 'My Votes', votes, allVotes, user: req.user });
  } catch (err) {
    res.redirect('/');
  }
});

// GET create form
router.get('/new', ensureAuthenticated, (req, res) => {
  // Block if already voted
  Vote.findOne({ voter: req.user._id }).then(existing => {
    if (existing) {
      req.flash('error_msg', '❌ You have already cast your vote.');
      return res.redirect('/votes');
    }
    res.render('votes/new', { title: 'Cast a Vote' });
  });
});

// POST create vote
router.post('/', ensureAuthenticated, detectFraud, async (req, res) => {
  try {
    const { title, description, candidate, category } = req.body;
    await Vote.create({
      title, description, candidate, category,
      voter:       req.user._id,
      voterEmail:  req.user.email,
      ipAddress:   req.voterIp,
      userAgent:   req.headers['user-agent'],
      fraudFlag:   req.fraudFlag,
      fraudReason: req.fraudReason,
      status:      req.fraudFlag ? 'suspicious' : 'valid'
    });
    if (req.fraudFlag) {
      req.flash('error_msg', `⚠️ Vote flagged: ${req.fraudReason}`);
    } else {
      req.flash('success_msg', '✅ Vote cast successfully!');
    }
    res.redirect('/votes');
  } catch (err) {
    req.flash('error_msg', 'Failed to cast vote.');
    res.redirect('/votes/new');
  }
});

// GET edit form
router.get('/:id/edit', ensureAuthenticated, async (req, res) => {
  try {
    const vote = await Vote.findOne({ _id: req.params.id, voter: req.user._id });
    if (!vote) { req.flash('error_msg', 'Vote not found.'); return res.redirect('/votes'); }
    res.render('votes/edit', { title: 'Edit Vote', vote });
  } catch (err) { res.redirect('/votes'); }
});

// PUT update vote
router.put('/:id', ensureAuthenticated, async (req, res) => {
  try {
    const { title, description, candidate, category } = req.body;
    await Vote.findOneAndUpdate(
      { _id: req.params.id, voter: req.user._id },
      { title, description, candidate, category }
    );
    req.flash('success_msg', 'Vote updated.');
    res.redirect('/votes');
  } catch (err) {
    req.flash('error_msg', 'Failed to update.');
    res.redirect('/votes');
  }
});

// DELETE vote
router.delete('/:id', ensureAuthenticated, async (req, res) => {
  try {
    await Vote.findOneAndDelete({ _id: req.params.id, voter: req.user._id });
    req.flash('success_msg', 'Vote deleted.');
    res.redirect('/votes');
  } catch (err) {
    req.flash('error_msg', 'Failed to delete.');
    res.redirect('/votes');
  }
});

module.exports = router;
