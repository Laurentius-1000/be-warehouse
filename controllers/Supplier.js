import pool from "../config/Database.js";

export const getAllSupplier = async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM supplier ORDER BY supplier_id ASC");
    return res.status(200).json(result.rows);
  } catch (err) {
    return res.status(500).json({ message: "Terjadi kesalahan pada server.", error: err.message });
  }
};

export const addSupplier = async (req, res) => {
  try {
    const { name, contact, address } = req.body;

    if (!name || name.trim() === "") {
      return res.status(400).json({ message: "Nama supplier wajib diisi." });
    }

    const existing = await pool.query(
      "SELECT supplier_id FROM supplier WHERE LOWER(name) = LOWER($1)",
      [name.trim()]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: "Supplier sudah terdaftar." });
    }

    const result = await pool.query(
      `INSERT INTO supplier (name, contact, address) VALUES ($1, $2, $3) RETURNING *`,
      [name.trim(), contact || "", address || ""]
    );

    return res.status(201).json({
      message: "Supplier berhasil ditambahkan!",
      data: result.rows[0],
    });
  } catch (err) {
    return res.status(500).json({ message: "Terjadi kesalahan pada server.", error: err.message });
  }
};

export const editSupplier = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, contact, address } = req.body;

    if (!name || name.trim() === "") {
      return res.status(400).json({ message: "Nama supplier wajib diisi." });
    }

    const existing = await pool.query(
      "SELECT supplier_id FROM supplier WHERE supplier_id = $1",
      [id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Supplier tidak ditemukan." });
    }

    // Cegah duplikat nama ke supplier LAIN (bukan dirinya sendiri)
    const duplicateCheck = await pool.query(
      "SELECT supplier_id FROM supplier WHERE LOWER(name) = LOWER($1) AND supplier_id != $2",
      [name.trim(), id]
    );
    if (duplicateCheck.rows.length > 0) {
      return res.status(400).json({ message: "Nama supplier sudah digunakan supplier lain." });
    }

    const result = await pool.query(
      `UPDATE supplier SET name = $1, contact = $2, address = $3 WHERE supplier_id = $4 RETURNING *`,
      [name.trim(), contact || "", address || "", id]
    );

    return res.status(200).json({
      message: "Supplier berhasil diperbarui!",
      data: result.rows[0],
    });
  } catch (err) {
    return res.status(500).json({ message: "Terjadi kesalahan pada server.", error: err.message });
  }
};

export const deleteSupplier = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await pool.query(
      "SELECT supplier_id FROM supplier WHERE supplier_id = $1",
      [id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Supplier tidak ditemukan atau sudah dihapus." });
    }

    await pool.query("DELETE FROM supplier WHERE supplier_id = $1", [id]);

    return res.status(200).json({ message: "Supplier berhasil dihapus." });
  } catch (err) {
    return res.status(500).json({ message: "Terjadi kesalahan pada server.", error: err.message });
  }
};
