import jwt from "jsonwebtoken";
import pool from "../config/Database.js";

export const authenticateToken = async (req, res, next) => {

  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No token provided.'
    });
  }

  try {
    const verifiedData = jwt.verify(token, process.env.JWT_SECRET);
    const result = await pool.query("SELECT employe_id,name,email, position FROM employe WHERE employe_id = $1",
      [verifiedData.id]);

    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ message: "User tidak ditemukan atau sudah dihapus" });
    }
    req.user = {
      id: user.employe_id,
      name: user.name,
      email: user.email,
      position: user.position
    };
    next();
  } catch (error) {
    return res.status(403).json({
      message: 'Invalid or expired token.'
    });
  }
}
