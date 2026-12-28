// API หลังบ้าน ผ่านการตรวจสิทธิ์จาก app.js มาแล้ว
import { Router } from 'express';
import { adminContext } from '../../ai/context.js';
import { assistantData } from './assistant.js';
import { bannerRoutes } from './banners.js';
import { categoryRoutes } from './categories.js';
import { contentRoutes } from './content.js';
import { dashboardRoutes } from './dashboard.js';
import { eventRoutes } from './events.js';
import { marketingRoutes } from './marketing.js';
import { memberRoutes } from './members.js';
import { orderRoutes } from './orders.js';
import { productRoutes } from './products.js';
import { reportRoutes } from './reports.js';
import { serviceRoutes } from './service.js';
import { stockRoutes } from './stock.js';

export function adminRouter(db, chatRouter) {
  const router = Router();
  for (const register of [dashboardRoutes, productRoutes, orderRoutes, stockRoutes, reportRoutes, bannerRoutes, serviceRoutes, eventRoutes, marketingRoutes, categoryRoutes, memberRoutes, contentRoutes]) {
    register(router, db);
  }
  router.use('/chat', chatRouter('admin', async (history, message, lang) =>
    adminContext(await assistantData(db), lang)));
  return router;
}
