export const checkRole = (allowedPositions) => {
  return (req, res, next) => {
    if (!req.user || !req.user.position) {
      return res.status(401).json({ message: "Unauthorized: user tidak terverifikasi." });
    }

    if (req.user.position === "owner" || allowedPositions.includes(req.user.position)) {
      return next();
    }

    return res.status(403).json({ message: "Akses ditolak, role tidak sesuai." });
  };
};
