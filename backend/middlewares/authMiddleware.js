const jwt = require('jsonwebtoken');

const protect = (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
      next();
    } catch (error) {
      res.status(401).json({ message: 'Не авторизовано: токен недійсний' });
    }
  }
  if (!token) res.status(401).json({ message: 'Не авторизовано: немає токена' });
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: `Доступ заборонено. Ваша роль (${req.user.role}) не має прав` });
    }
    next();
  };
};

module.exports = { protect, authorizeRoles };