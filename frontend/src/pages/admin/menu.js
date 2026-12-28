// เมนูหลังบ้าน: ชื่อ คำอธิบายว่าหน้านี้ใช้ทำอะไร และตัวเลขงานค้าง
export const MENU = [
  {
    title: ['งานประจำวัน', 'Daily work'],
    pages: [
      { path: '/admin', icon: '🏠', name: ['ภาพรวม', 'Overview'], help: ['งานที่ต้องทำวันนี้และตัวเลขสำคัญของร้าน', 'What needs doing today and the key numbers'] },
      { path: '/admin/orders', icon: '🧾', name: ['คำสั่งซื้อ', 'Orders'], help: ['ตรวจสลิป จัดส่ง และปิดคำสั่งซื้อ กดปุ่ม "เปลี่ยนเป็น" เพื่อไปขั้นถัดไป', 'Check slips, ship and close orders. The "Change to" buttons move an order to its next step.'], count: (s) => s && s.slips + s.toShip + s.disputed },
      { path: '/admin/claims', icon: '🛠', name: ['เคลมประกัน', 'Claims'], help: ['อัปเดตสถานะและพิมพ์ข้อความถึงลูกค้า ลูกค้าเห็นในหน้าเช็กคำสั่งซื้อ', 'Update status and leave a note; the customer sees it on the order tracking page'], count: (s) => s?.claims },
      { path: '/admin/members', icon: '👤', name: ['สมาชิก', 'Members'], help: ['ดูบัญชีลูกค้า และออกรหัสผ่านชั่วคราวให้คนที่ลืมรหัส', 'Customer accounts, and temporary passwords for people who forgot theirs'], count: (s) => s?.resets },
    ],
  },
  {
    title: ['สินค้าและคลัง', 'Products & stock'],
    pages: [
      { path: '/admin/products', icon: '📦', name: ['สินค้าและสต็อก', 'Products & stock'], help: ['เพิ่มสินค้า แก้ราคา ใส่รูป และปรับจำนวนสต็อก', 'Add products, change prices and photos, adjust stock'], count: (s) => s?.lowStock.filter((p) => !p.stock).length },
      { path: '/admin/categories', icon: '🗂️', name: ['หมวดหมู่สินค้า', 'Categories'], help: ['เพิ่มหมวด เปิด/ปิดหมวด และจัดสินค้าเข้าหมวด', 'Add categories, open or close them and organise their products'] },
      { path: '/admin/count', icon: '📋', name: ['ตรวจนับคลัง', 'Stock count'], help: ['เทียบจำนวนที่คลังนับได้กับในระบบ', 'Compare the warehouse count with the system'] },
      { path: '/admin/moves', icon: '🕘', name: ['ประวัติสต็อก', 'Stock history'], help: ['ทุกครั้งที่สต็อกเพิ่มหรือลด พร้อมเหตุผล', 'Every stock change and its reason'] },
      { path: '/admin/activity', icon: '📝', name: ['บันทึกกิจกรรม', 'Activity log'], help: ['ใครทำอะไรเมื่อไร: เพิ่ม แก้ ลบสินค้า คำสั่งซื้อ และการเคลม', 'Who did what and when: products, orders and claims'] },
    ],
  },
  {
    title: ['ตั้งค่าร้าน', 'Shop'],
    pages: [
      { path: '/admin/promotions', icon: '📣', name: ['สไลด์และป้ายโปร', 'Slides & promo tiles'], help: ['ภาพสไลด์และป้ายโปรเล็กบนหน้าแรก ส่วนราคาลดตั้งที่หน้าสินค้า', 'The home page slides and small tiles. Discounts are set on the product.'] },
      { path: '/admin/sets', icon: '🖥️', name: ['เซตคอมของร้าน', 'PC sets'], help: ['จัดชุดคอมที่ร้านแนะนำ แสดงในหน้า "เซตคอม" ราคารวมคิดจากราคาสินค้าปัจจุบัน', 'Curate the builds shown on the PC sets page. Totals follow current product prices.'] },
      { path: '/admin/articles', icon: '✍️', name: ['บทความ', 'Articles'], help: ['เขียนบทความแนะนำการเลือกซื้อ แสดงในหน้า "บทความ"', 'Write buying guides for the Articles page'] },
      { path: '/admin/coupons', icon: '🎟️', name: ['ลดราคาและคูปอง', 'Sales & coupons'], help: ['ลดราคาทั้งหมวด และสร้างรหัสคูปองพร้อมยอดขั้นต่ำ จำนวนสิทธิ์ วันหมดอายุ', 'Discount whole categories and create coupon codes with a minimum spend, limit and expiry'] },
      { path: '/admin/reviews', icon: '⭐', name: ['รีวิวสินค้า', 'Reviews'], help: ['รีวิวจากผู้ซื้อจริง ซ่อนข้อความที่ไม่เหมาะสมได้', 'Reviews from real buyers; hide anything inappropriate'] },
      { path: '/admin/service', icon: '🚚', name: ['ค่าส่ง ประกัน สต็อก', 'Shipping, warranty, stock'], help: ['ค่าจัดส่ง ข้อมูลร้านบนใบเสร็จ ระยะประกันทั้งหมวด และเกณฑ์เตือนสต็อก', 'Delivery fee, receipt details, category warranty and the stock alert level'] },
      { path: '/admin/sales', icon: '📈', name: ['รายงานยอดขาย', 'Sales report'], help: ['รายได้ตามช่วงวันที่ ดาวน์โหลดเป็น CSV ได้', 'Revenue for a date range, downloadable as CSV'] },
    ],
  },
];
