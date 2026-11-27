import pool from "../config/Database.js";

export const getAllProducts = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products ORDER BY id ASC');
    return res.status(200).json(result.rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const addProducts = async (req, res) => {
  try {
    const { nameProducts, stock } = req.body;

    if (!nameProducts || nameProducts.trim() === "") {
      return res.status(400).json({ message: "Nama product tidak boleh kosong" });
    }
    if (stock === undefined || stock === null || isNaN(stock) || stock < 0) {
      return res.status(400).json({ message: "Stock product tidak boleh minus" });
    }

    const checkQuery = `SELECT id FROM products WHERE LOWER(name) = LOWER($1)`;
    const existCheck = await pool.query(checkQuery, [nameProducts]);

    if (existCheck.rows.length > 0) {
      return res.status(400).json({ message: "Product Sudah ada" });
    }

    const queryText = `INSERT INTO products (name, stock) VALUES ($1, $2) RETURNING *`;
    const result = await pool.query(queryText, [nameProducts, stock]);

    return res.status(201).json({
      message: "Berhasil menambahkan products",
      data: result.rows[0]
    });
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ message: "Terjadi Kesalahan pada server/database" });
  }
};

export const editProducts = async (req, res) => {
  try {
    const { id } = req.params;
    const { nameProducts, stock } = req.body;

    if (!nameProducts || nameProducts.trim() === "") {
      return res.status(400).json({ message: "Nama product tidak boleh kosong" });
    }
    if (stock === undefined || stock === null || isNaN(stock) || stock < 0) {
      return res.status(400).json({ message: "Stock tidak boleh minus" });
    }

    const queryText = `UPDATE products SET name = $1, stock = $2 WHERE id = $3 RETURNING *`;
    const result = await pool.query(queryText, [nameProducts, stock, id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Produk tidak ditemukan" });
    }

    return res.status(200).json({
      message: "Berhasil memperbarui produk",
      data: result.rows[0]
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const deleteProducts = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ message: "ID produk wajib diisi" });
    }
    const queryText = `DELETE FROM products WHERE id = $1`;
    const result = await pool.query(queryText, [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Product tidak ditemukan atau sudah dihapus" });
    }
    return res.status(200).json({ message: "Berhasil menghapus product" });
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ message: "Terjadi Kesalahan pada server/database" });
  }
};
