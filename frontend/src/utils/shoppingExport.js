import { itemText } from './shoppingList';

// Real downloadable PDF, with page breaks and no reliance on browser printing.
export function renderShoppingPDF(doc, items, week = null) {
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const left = 15, right = width - 15, bottom = height - 17;
  let y = 15;
  const title = week ? `Lista de compras | Semana ${week}` : 'Lista de compras';
  const header = () => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(83, 53, 79);
    doc.text('ReprogrAme-se', left, 15);
    doc.setFontSize(18); doc.text(title, left, 25);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(75, 75, 75);
    doc.text(`${items.filter(i => i.checked).length} de ${items.length} itens comprados`, left, 32);
    y = 41;
  };
  const ensure = space => { if (y + space > bottom) { doc.addPage(); header(); } };
  header();
  for (const category of [...new Set(items.map(i => i.category || 'Outros'))].sort()) {
    ensure(18);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(83, 105, 79);
    doc.text(category, left, y); y += 7;
    for (const item of items.filter(i => (i.category || 'Outros') === category).sort((a,b) => Number(a.checked) - Number(b.checked))) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(48, 48, 48);
      const lines = doc.splitTextToSize(`${item.checked ? '[X]' : '[ ]'} ${itemText(item)}`, right - left);
      for (const line of lines) { ensure(6); doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(48,48,48); doc.text(line, left, y); y += 6; }
      y += 1;
    }
    y += 4;
  }
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page); doc.setFontSize(9); doc.setTextColor(100, 100, 100);
    doc.text(`${page} / ${pages}`, right, height - 9, { align: 'right' });
  }
  return doc;
}
export async function downloadShoppingPDF(items, week = null) {
  if (!items.length) return;
  const { jsPDF } = await import('jspdf');
  const doc = renderShoppingPDF(new jsPDF({ unit: 'mm', format: 'a4' }), items, week);
  doc.save(`ReprogrAme-se-lista-de-compras${week ? '-semana-' + week : ''}.pdf`);
}
