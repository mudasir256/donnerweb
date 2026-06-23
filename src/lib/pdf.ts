import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Donor, DonorCategory, CATEGORY_LABELS } from "@/types/donor";
import { formatCurrency, formatDate, formatMonth } from "./utils";
import { getSettings } from "./storage";

function addHeader(doc: jsPDF, title: string) {
  const settings = getSettings();
  doc.setFontSize(18);
  doc.setTextColor(22, 101, 52);
  doc.text(settings.ngoName, 14, 20);
  doc.setFontSize(12);
  doc.setTextColor(60, 60, 60);
  doc.text(title, 14, 30);
  doc.text(`Date: ${formatDate()}`, 14, 38);
  if (settings.ngoAddress) {
    doc.text(settings.ngoAddress, 14, 46);
  }
}

export function exportAllDonorsPDF(donors: Donor[]) {
  const doc = new jsPDF();
  const settings = getSettings();

  addHeader(doc, "Complete Donor Report");

  const paidDonors = donors.filter((d) => d.paymentReceived);
  const totalCollection = paidDonors.reduce((s, d) => s + d.amount, 0);

  doc.setFontSize(10);
  doc.text(`Total Donors: ${donors.length}`, 14, 58);
  doc.text(`Total Collection: ${formatCurrency(totalCollection)}`, 14, 65);
  doc.text(
    `Pending Payments: ${donors.filter((d) => !d.paymentReceived).length}`,
    14,
    72
  );

  const categories: DonorCategory[] = [
    "monthly",
    "yearly",
    "ramzan",
    "qurbani",
    "reference",
  ];

  const summaryData = categories.map((cat) => {
    const catDonors = donors.filter((d) => d.category === cat);
    const catTotal = catDonors
      .filter((d) => d.paymentReceived)
      .reduce((s, d) => s + d.amount, 0);
    return [
      CATEGORY_LABELS[cat],
      catDonors.length.toString(),
      formatCurrency(catTotal),
      catDonors.filter((d) => !d.paymentReceived).length.toString(),
    ];
  });

  autoTable(doc, {
    startY: 80,
    head: [["Category", "Donors", "Collection", "Pending"]],
    body: summaryData,
    theme: "grid",
    headStyles: { fillColor: [22, 101, 52] },
  });

  const allData = donors.map((d) => [
    d.donorName,
    CATEGORY_LABELS[d.category],
    formatCurrency(d.amount),
    d.contact,
    d.paymentReceived ? "Paid" : "Pending",
  ]);

  autoTable(doc, {
    startY: (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable
      .finalY + 10,
    head: [["Name", "Category", "Amount", "Contact", "Status"]],
    body: allData,
    theme: "striped",
    headStyles: { fillColor: [22, 101, 52] },
  });

  doc.save(`${settings.ngoName.replace(/\s+/g, "_")}_All_Donors.pdf`);
}

export function exportCategoryPDF(donors: Donor[], category: DonorCategory) {
  const doc = new jsPDF();
  const settings = getSettings();
  const catDonors = donors.filter((d) => d.category === category);

  addHeader(doc, `${CATEGORY_LABELS[category]} Donors Report`);

  const total = catDonors
    .filter((d) => d.paymentReceived)
    .reduce((s, d) => s + d.amount, 0);

  doc.setFontSize(10);
  doc.text(`Total ${CATEGORY_LABELS[category]} Donors: ${catDonors.length}`, 14, 58);
  doc.text(`Total Collection: ${formatCurrency(total)}`, 14, 65);

  const tableData = catDonors.map((d) => [
    d.donorName,
    formatCurrency(d.amount),
    d.contact,
    d.address || "-",
    d.paymentReceived ? "Paid" : "Pending",
  ]);

  autoTable(doc, {
    startY: 75,
    head: [["Name", "Amount", "Contact", "Address", "Status"]],
    body: tableData,
    theme: "striped",
    headStyles: { fillColor: [22, 101, 52] },
    didParseCell: (data) => {
      if (data.column.index === 4 && data.cell.raw === "Pending") {
        data.cell.styles.textColor = [220, 38, 38];
      }
      if (data.column.index === 4 && data.cell.raw === "Paid") {
        data.cell.styles.textColor = [22, 163, 74];
      }
    },
  });

  doc.save(
    `${settings.ngoName.replace(/\s+/g, "_")}_${CATEGORY_LABELS[category].replace(/\s+/g, "_")}.pdf`
  );
}

export function exportIndividualDonorPDF(donor: Donor) {
  const doc = new jsPDF();
  const settings = getSettings();

  addHeader(doc, "Individual Donor Report");

  let y = 58;
  doc.setFontSize(11);
  doc.setTextColor(30, 30, 30);

  const fields: [string, string][] = [
    ["Donor Name", donor.donorName],
    ["Category", CATEGORY_LABELS[donor.category]],
    ["Amount", formatCurrency(donor.amount)],
    ["Contact", donor.contact],
    ["Address", donor.address || "-"],
    ["Message", donor.message || "-"],
    ["Payment Status", donor.paymentReceived ? "Paid" : "Pending"],
  ];

  if (donor.referenceName) {
    fields.splice(2, 0, ["Reference Person", donor.referenceName]);
  }

  fields.forEach(([label, value]) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${label}:`, 14, y);
    doc.setFont("helvetica", "normal");
    doc.text(value, 60, y);
    y += 8;
  });

  const totalDonations = donor.history
    .filter((h) => h.status)
    .reduce((s, h) => s + h.amount, 0);

  y += 5;
  doc.setFont("helvetica", "bold");
  doc.text(`Total Donations: ${formatCurrency(totalDonations)}`, 14, y);
  y += 12;

  const historyData = donor.history.map((h) => [
    formatMonth(h.month),
    formatCurrency(h.amount),
    h.status ? "Paid" : "Pending",
  ]);

  autoTable(doc, {
    startY: y,
    head: [["Month", "Amount", "Status"]],
    body: historyData,
    theme: "striped",
    headStyles: { fillColor: [22, 101, 52] },
    didParseCell: (data) => {
      if (data.column.index === 2 && data.cell.raw === "Pending") {
        data.cell.styles.textColor = [220, 38, 38];
      }
      if (data.column.index === 2 && data.cell.raw === "Paid") {
        data.cell.styles.textColor = [22, 163, 74];
      }
    },
  });

  doc.save(
    `${settings.ngoName.replace(/\s+/g, "_")}_${donor.donorName.replace(/\s+/g, "_")}.pdf`
  );
}
