// แถวสเปคของสินค้า ใช้ทั้งหน้ารายละเอียดและหน้าเปรียบเทียบ
export function specRows(p, lang, t) {
  return [
    ...(lang === 'en' && p.specs_en.length ? p.specs_en : p.specs),
    ...(p.warranty_months ? [[t('ประกัน', 'Warranty'), t(`${p.warranty_months} เดือน`, `${p.warranty_months} months`)]] : []),
    ...(p.socket ? [['Socket', p.socket]] : []),
    ...(p.ram_type ? [[t('ชนิดแรม', 'RAM type'), p.ram_type]] : []),
    ...(p.watts ? [[p.category === 'psu' ? t('จ่ายไฟได้', 'Output') : t('ใช้ไฟประมาณ', 'Power draw'), `${p.watts} W`]] : []),
  ];
}
