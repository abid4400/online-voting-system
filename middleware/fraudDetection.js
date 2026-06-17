const Vote = require('../models/Vote');

const detectFraud = async (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  const userId = req.user._id;

  // Rule 1: Each user can only vote ONCE total
  const existingVote = await Vote.findOne({ voter: userId });
  if (existingVote) {
    req.flash('error_msg', '❌ You have already cast your vote. Each user is only allowed to vote once.');
    return res.redirect('/votes');
  }

  // Rule 2: More than 3 votes from same IP in 10 minutes = suspicious
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const recentIpVotes = await Vote.countDocuments({
    ipAddress: ip,
    createdAt: { $gte: tenMinutesAgo }
  });

  req.fraudFlag   = recentIpVotes >= 3;
  req.fraudReason = recentIpVotes >= 3 ? `Suspicious activity: too many votes from IP ${ip}` : null;
  req.voterIp     = ip;
  next();
};

module.exports = detectFraud;
