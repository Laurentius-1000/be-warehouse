import express from "express";
import {
  Login,
  addDataEmploye,
  editDataEmploye,
  deleteDataEmploye,
  editOwnData,
  getAllEmploye
} from "../controllers/Auth.js";
import { authenticateToken } from "../middleware/Authenticate.js";
import { checkRole } from "../middleware/CheckRole.js";
import { getAllProducts, addProducts, editProducts, deleteProducts } from "../controllers/Products.js";
import { getAllSupplier, addSupplier, editSupplier, deleteSupplier } from "../controllers/Supplier.js";

const router = express.Router();

router.post("/login", Login);

router.get('/employe', authenticateToken, checkRole(["hr"]), getAllEmploye);

router.post("/employe/add", authenticateToken, checkRole(["hr"]), addDataEmploye);
router.put("/employe/edit/:id", authenticateToken, checkRole(["hr"]), editDataEmploye);
router.delete("/employe/delete/:id", authenticateToken, checkRole(["hr"]), deleteDataEmploye);

// Semua role yang sudah login boleh edit data sendiri (email & address saja)
router.put("/employe/me/edit", authenticateToken, editOwnData);

router.get('/products', authenticateToken,
  checkRole(["owner", "inventory_manager", "staff_gudang"]), getAllProducts);

router.post('/products/new', authenticateToken,
  checkRole(["owner", "inventory_manager", "staff_gudang"]), addProducts);

router.put('/products/edit/:id', authenticateToken,
  checkRole(["owner", "inventory_manager", "staff_gudang"]), editProducts);

router.delete('/products/delete/:id', authenticateToken,
  checkRole(["owner", "inventory_manager"]), deleteProducts); // staff gudang tetap tidak boleh delete

router.get('/supplier', authenticateToken,
  checkRole(["inventory_manager"]), getAllSupplier);

router.post('/supplier/add', authenticateToken,
  checkRole(["inventory_manager"]), addSupplier);

router.put('/supplier/edit/:id', authenticateToken,
  checkRole(["inventory_manager"]), editSupplier);

router.delete('/supplier/delete/:id', authenticateToken,
  checkRole(["inventory_manager"]), deleteSupplier);

export default router;
