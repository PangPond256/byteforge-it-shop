import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LangProvider } from './i18n.jsx';
import Shop from './pages/shop/Shop.jsx';
import Admin from './pages/admin/Admin.jsx';
import './styles/base.css';
import './styles/shop.css';
import './styles/admin.css';
import './styles/chat.css';

createRoot(document.getElementById('root')).render(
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
