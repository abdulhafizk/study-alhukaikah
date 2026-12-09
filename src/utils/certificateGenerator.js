import { jsPDF } from "jspdf";

export function downloadCourseCertificate({
  studentName,
  courseTitle,
  courseLevel,
  completedDate = new Date(),
  certificateId,
}) {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();

  // Latar belakang ivory hangat
  doc.setFillColor(250, 248, 245);
  doc.rect(0, 0, width, height, "F");

  // Bingkai luar & dalam aksen emas
  doc.setDrawColor(180, 120, 40);
  doc.setLineWidth(1.2);
  doc.rect(12, 12, width - 24, height - 24);

  doc.setDrawColor(214, 206, 194);
  doc.setLineWidth(0.4);
  doc.rect(16, 16, width - 32, height - 32);

  // Header Portal
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(154, 91, 19);
  doc.text("STUDY.ALHUKAIKAH.MY.ID", width / 2, 34, { align: "center" });

  // Judul Sertifikat
  doc.setFont("times", "bold");
  doc.setFontSize(34);
  doc.setTextColor(24, 22, 20);
  doc.text("SERTIFIKAT KELULUSAN", width / 2, 54, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(92, 86, 78);
  doc.text("Diberikan kepada:", width / 2, 72, { align: "center" });

  // Nama Peserta
  doc.setFont("times", "bolditalic");
  doc.setFontSize(30);
  doc.setTextColor(24, 22, 20);
  doc.text(studentName || "Peserta Kelas", width / 2, 90, { align: "center" });

  // Garis pemisah di bawah nama
  doc.setDrawColor(180, 120, 40);
  doc.setLineWidth(0.6);
  doc.line(width / 2 - 65, 95, width / 2 + 65, 95);

  // Keterangan Kelulusan Kelas
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(92, 86, 78);
  doc.text(
    "Telah berhasil menyelesaikan seluruh modul materi dan evaluasi pada kelas:",
    width / 2,
    110,
    { align: "center" }
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(154, 91, 19);
  doc.text(courseTitle, width / 2, 123, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(92, 86, 78);
  doc.text(`Tingkat Kurikulum: ${courseLevel || "Beginner"}`, width / 2, 132, {
    align: "center",
  });

  // Footer: Tanggal, Tanda Tangan & ID Sertifikat
  const formattedDate = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(completedDate));

  doc.setFontSize(10);
  doc.setTextColor(92, 86, 78);
  doc.text(`Diterbitkan pada: ${formattedDate}`, 32, 165);
  doc.text(`ID Kredensial: ${certificateId}`, 32, 172);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(24, 22, 20);
  doc.text("Abdul Hafizh Kustiawan", width - 32, 165, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setTextColor(92, 86, 78);
  doc.text("Pengajar & Pengelola Platform", width - 32, 172, {
    align: "right",
  });

  const safeSlug = courseTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  doc.save(`Sertifikat-${safeSlug || "Kelas"}.pdf`);
}