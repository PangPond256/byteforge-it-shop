import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LangProvider } from './i18n.jsx';
import Shop from './pages/shop/Shop.jsx';
import { api } from './lib/api.js';
import { setCategories } from '../../shared/catalog.js';
import Admin from './pages/admin/Admin.jsx';
import './styles/base.css';
import './styles/shop.css';
import './styles/admin.css';
import './styles/chat.css';

// โหลดหมวดหมู่ล่าสุดก่อนแสดงหน้า ถ้าโหลดไม่ได้ใช้หมวดพื้นฐานในโค้ด
const root = createRoot(document.getElementById('root'));
const render = () => root.render(
  <StrictMode>
    <LangProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/admin/*" element={<Admin />} />
          <Route path="/*" element={<Shop />} />
        </Routes>
      </BrowserRouter>
    </LangProvider>
  </StrictMode>,
);
api('/api/categories').then(setCategories).catch(() => {}).finally(render);
