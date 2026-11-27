import pool from "../config/Database.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const Login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || email.trim() === "" || !password || password.trim() === "") {
      return res.status(400).json({ message: "Email dan password wajib diisi." });
    }

    const result = await pool.query(
      "SELECT * FROM employe WHERE email = $1",
      [email.trim().toLowerCase()]
    );

    const user = result.rows[0];
    if (!user) {
      return res.status(401).json({ message: "Email atau password salah." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Email atau password salah." });
    }



    const token = jwt.sign(
      { id: user.employe_id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      message: "Login berhasil!",
      token,
      user_data: {
        id: user.employe_id,
        name: user.name,
        email: user.email,
        position: user.position,
        address: user.address
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan pada server.",
      error: error.message,
    });
  }
};

export const addDataEmploye = async (req, res) => {
  try {
    const { name, email, password, position, salary, address } = req.body;

    if (
      !name || name.trim() === "" ||
      !email || email.trim() === "" ||
      !password || password.trim() === ""
    ) {
      return res.status(400).json({
        message: "Nama, email, dan password wajib diisi dan tidak boleh hanya spasi.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Format email tidak valid." });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password minimal harus 6 karakter." });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await pool.query(
      "SELECT employe_id FROM employe WHERE email = $1",
      [normalizedEmail]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: "Email sudah terdaftar." });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const insertResult = await pool.query(
      `INSERT INTO employe (name, email, password, position, salary, address)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING employe_id, name, email, position`,
      [
        name.trim(),
        normalizedEmail,
        hashedPassword,
        position || "Kasir",
        salary || 0,
        address || "",
      ]
    );

    return res.status(201).json({
      message: "Akun berhasil didaftarkan!",
      data: insertResult.rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan pada server.",
      error: error.message,
    });
  }
};

export const editDataEmploye = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password, position, salary, address } = req.body;

    const existing = await pool.query(
      "SELECT * FROM employe WHERE employe_id = $1",
      [id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Karyawan tidak ditemukan." });
    }

    const allowedFields = { name, email, password, position, salary, address };

    const fieldsToUpdate = {};
    for (const [key, value] of Object.entries(allowedFields)) {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        fieldsToUpdate[key] = value;
      }
    }

    if (Object.keys(fieldsToUpdate).length === 0) {
      return res.status(400).json({
        message: "Tidak ada data valid yang dikirim untuk diupdate.",
      });
    }

    if (fieldsToUpdate.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(fieldsToUpdate.email)) {
        return res.status(400).json({ message: "Format email tidak valid." });
      }
      fieldsToUpdate.email = fieldsToUpdate.email.trim().toLowerCase();

      const emailCheck = await pool.query(
        "SELECT employe_id FROM employe WHERE email = $1 AND employe_id != $2",
        [fieldsToUpdate.email, id]
      );
      if (emailCheck.rows.length > 0) {
        return res.status(400).json({ message: "Email sudah digunakan oleh karyawan lain." });
      }
    }

    if (fieldsToUpdate.password) {
      if (fieldsToUpdate.password.length < 6) {
        return res.status(400).json({ message: "Password minimal harus 6 karakter." });
      }
      const salt = await bcrypt.genSalt(10);
      fieldsToUpdate.password = await bcrypt.hash(fieldsToUpdate.password, salt);
    }

    if (fieldsToUpdate.name) {
      fieldsToUpdate.name = fieldsToUpdate.name.trim();
    }

    const keys = Object.keys(fieldsToUpdate);
    const values = Object.values(fieldsToUpdate);
    const setClause = keys.map((key, i) => `${key} = $${i + 1}`).join(", ");

    const query = `
      UPDATE employe
      SET ${setClause}
      WHERE employe_id = $${keys.length + 1}
      RETURNING employe_id, name, email, position, salary, address
    `;

    const result = await pool.query(query, [...values, id]);

    return res.status(200).json({
      message: "Data karyawan berhasil diperbarui!",
      data: result.rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan pada server.",
      error: error.message,
    });
  }
};

export const deleteDataEmploye = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await pool.query(
      "SELECT employe_id FROM employe WHERE employe_id = $1",
      [id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Karyawan tidak ditemukan." });
    }

    // Opsional tapi disarankan: cegah HR/Owner menghapus akunnya sendiri
    if (req.user.id === id) {
      return res.status(400).json({ message: "Anda tidak bisa menghapus akun Anda sendiri." });
    }

    await pool.query("DELETE FROM employe WHERE employe_id = $1", [id]);

    return res.status(200).json({ message: "Karyawan berhasil dihapus." });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan pada server.",
      error: error.message,
    });
  }
};

export const editOwnData = async (req, res) => {
  try {
    const requesterId = req.user.id; // dari authenticateToken (fresh dari DB)
    const { email, address } = req.body;

    const allowedFields = { email, address };
    const fieldsToUpdate = {};
    for (const [key, value] of Object.entries(allowedFields)) {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        fieldsToUpdate[key] = value;
      }
    }

    if (Object.keys(fieldsToUpdate).length === 0) {
      return res.status(400).json({ message: "Tidak ada data valid untuk diupdate." });
    }

    if (fieldsToUpdate.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(fieldsToUpdate.email)) {
        return res.status(400).json({ message: "Format email tidak valid." });
      }
      fieldsToUpdate.email = fieldsToUpdate.email.trim().toLowerCase();

      const emailCheck = await pool.query(
        "SELECT employe_id FROM employe WHERE email = $1 AND employe_id != $2",
        [fieldsToUpdate.email, requesterId]
      );
      if (emailCheck.rows.length > 0) {
        return res.status(400).json({ message: "Email sudah digunakan." });
      }
    }

    const keys = Object.keys(fieldsToUpdate);
    const values = Object.values(fieldsToUpdate);
    const setClause = keys.map((key, i) => `${key} = $${i + 1}`).join(", ");

    const query = `
      UPDATE employe
      SET ${setClause}
      WHERE employe_id = $${keys.length + 1}
      RETURNING employe_id, name, email, position, address
    `;

    const result = await pool.query(query, [...values, requesterId]);

    return res.status(200).json({
      message: "Data Anda berhasil diperbarui!",
      data: result.rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan pada server.",
      error: error.message,
    });
  }
};

export const getAllEmploye = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT employe_id, name, email, position, salary, address FROM employe ORDER BY employe_id ASC"
    );
    return res.status(200).json(result.rows);
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan pada server.",
      error: error.message,
    });
  }
};
