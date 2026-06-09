// middlewares/roleMiddleware.js
// Usage: router.get('/admin', auth, role(['tech_lead']), handler)

module.exports = (roles) => {
  const allowedRoles = Array.isArray(roles) ? roles : [roles];

  return (req, res, next) => {
    const userRole = req.user && req.user.role_name;

    if (!userRole || !allowedRoles.includes(userRole)) {
      return res.status(403).json({ message: 'Forbidden: insufficient role' });
    }
    next();
  };
};