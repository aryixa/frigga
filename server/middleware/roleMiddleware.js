function requireRole(...allowedRoles) {
  return function roleGuard(req, res, next) {
    const role = req.get('x-user-role') || 'engineer';
    if (!allowedRoles.includes(role)) {
      return res.status(403).json({
        message: 'Admin privileges required for this action',
      });
    }

    return next();
  };
}

function requireAdmin(req, res, next) {
  const role = req.get('x-user-role') || 'engineer';
  if (role !== 'admin') {
    return res.status(403).json({
      message: 'Admin privileges required',
    });
  }

  return next();
}

module.exports = { requireRole, requireAdmin };
