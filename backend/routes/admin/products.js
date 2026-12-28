import { integer, productId } from '../../lib/validate.js';
import { PRODUCTS_SQL, addImage, createProduct, deleteProduct, removeImage, setBulkSale, updateProduct } from '../../services/products.js';

export function productRoutes(router, db) {
  router.get('/products', async (req, res) => {
    res.json(await db.all(`${PRODUCTS_SQL} ORDER BY p.category, p.name`));
  });

  router.post('/sale', async (req, res) => res.json(await setBulkSale(db, req.body)));

  router.post('/products', async (req, res) => {
    res.json(await createProduct(db, req.body));
  });

  router.put('/products/:id', async (req, res) => {
    await updateProduct(db, productId(req.params.id), req.body);
    res.json({ ok: true });
  });

  router.post('/products/:id/delete', async (req, res) => {
    await deleteProduct(db, productId(req.params.id));
    res.json({ ok: true });
  });

  router.post('/products/:id/images', async (req, res) => {
    await addImage(db, productId(req.params.id), req.body.data);
    res.json({ ok: true });
  });

  router.post('/images/:id/delete', async (req, res) => {
    await removeImage(db, integer(req.params.id, ['รหัสรูป', 'image id'], 1));
    res.json({ ok: true });
  });
}
