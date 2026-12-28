import {
  createCategory, deleteCategory, listCategories, moveProducts, updateCategory,
} from '../../services/categories.js';
import { setProductActive } from '../../services/products.js';
import { productId } from '../../lib/validate.js';

export function categoryRoutes(router, db) {
  router.get('/categories', async (req, res) => res.json(await listCategories(db)));
  router.post('/categories', async (req, res) => res.json(await createCategory(db, req.body)));
  router.put('/categories/:key', async (req, res) => {
    await updateCategory(db, req.params.key, req.body);
    res.json({ ok: true });
  });
  router.delete('/categories/:key', async (req, res) => {
    await deleteCategory(db, req.params.key);
    res.json({ ok: true });
  });
  router.post('/categories/:key/products', async (req, res) => {
    res.json(await moveProducts(db, req.params.key, req.body));
  });
  // เปิด/ปิดการขายรายตัว โดยไม่ต้องเปิดฟอร์มแก้สินค้า
  router.put('/products/:id/active', async (req, res) => {
    await setProductActive(db, productId(req.params.id), req.body.active === true);
    res.json({ ok: true });
  });
}
