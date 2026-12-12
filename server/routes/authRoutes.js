const express = require('express');

const router = express.Router();

const DEMO_ACCOUNTS = [
  {
    email: 'admin@frigga',
    password: 'admin123',
    name: 'Admin User',
    role: 'admin',
  },
  {
    email: 'engineer@frigga',
    password: 'eng123',
    name: 'On-Call Engineer',
    role: 'engineer',
  },
];

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const account = DEMO_ACCOUNTS.find(
    (candidate) =>
      candidate.email === email && candidate.password === password
  );

  if (!account) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  return res.json({
    email: account.email,
    name: account.name,
    role: account.role,
  });
});

module.exports = router;
