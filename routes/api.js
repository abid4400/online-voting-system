const express = require('express');
const router  = express.Router();
const Vote    = require('../models/Vote');
const { ensureAuthenticated } = require('../middleware/auth');

// GET /api/votes
router.get('/', ensureAuthenticated, async (req, res) => {
  try {
    const votes = req.user.role === 'admin'
      ? await Vote.find().populate('voter', 'name email')
      : await Vote.find({ voter: req.user._id });
    res.json({ success: true, count: votes.length, data: votes });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// GET /api/votes/:id
router.get('/:id', ensureAuthenticated, async (req, res) => {
  try {
    const vote = await Vote.findById(req.params.id).populate('voter', 'name email');
    if (!vote) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: vote });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// POST /api/votes
router.post('/', ensureAuthenticated, async (req, res) => {
  try {
    const { title, description, candidate, category } = req.body;
    const ip   = req.ip || req.connection.remoteAddress;
    const vote = await Vote.create({
      title, description, candidate, category,
      voter: req.user._id, voterEmail: req.user.email,
      ipAddress: ip, userAgent: req.headers['user-agent']
    });
    res.status(201).json({ success: true, data: vote });
  } catch (err) { res.status(400).json({ success: false, error: err.message }); }
});

// PUT /api/votes/:id
router.put('/:id', ensureAuthenticated, async (req, res) => {
  try {
    const vote = await Vote.findOneAndUpdate(
      { _id: req.params.id, voter: req.user._id },
      req.body, { new: true, runValidators: true }
    );
    if (!vote) return res.status(404).json({ success: false, error: 'Not found or unauthorized' });
    res.json({ success: true, data: vote });
  } catch (err) { res.status(400).json({ success: false, error: err.message }); }
});

// DELETE /api/votes/:id
router.delete('/:id', ensureAuthenticated, async (req, res) => {
  try {
    const vote = await Vote.findOneAndDelete({ _id: req.params.id, voter: req.user._id });
    if (!vote) return res.status(404).json({ success: false, error: 'Not found or unauthorized' });
    res.json({ success: true, data: {} });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

module.exports = router;
