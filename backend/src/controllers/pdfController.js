// controllers/pdfController.js
import PDFDocument from "pdfkit";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import FeeTransaction from "../models/FeeTransaction.js";
import Student from "../models/Student.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper function to convert number to words
function amountToWords(amount) {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];
  const teens = [
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];

  function convertLessThanThousand(num) {
    if (num === 0) return "";
    let result = "";

    if (num >= 100) {
      result += ones[Math.floor(num / 100)] + " Hundred ";
      num %= 100;
    }

    if (num >= 10 && num <= 19) {
      result += teens[num - 10] + " ";
    } else if (num >= 20) {
      result += tens[Math.floor(num / 10)] + " ";
      num %= 10;
    }

    if (num >= 1 && num <= 9) {
      result += ones[num] + " ";
    }

    return result;
  }

  if (amount === 0) return "Zero Rupees";

  let result = "";
  let crore = Math.floor(amount / 10000000);
  amount %= 10000000;
  let lakh = Math.floor(amount / 100000);
  amount %= 100000;
  let thousand = Math.floor(amount / 1000);
  amount %= 1000;
  let hundred = Math.floor(amount / 100);
  amount %= 100;

  if (crore > 0) {
    result += convertLessThanThousand(crore) + "Crore ";
  }
  if (lakh > 0) {
    result += convertLessThanThousand(lakh) + "Lakh ";
  }
  if (thousand > 0) {
    result += convertLessThanThousand(thousand) + "Thousand ";
  }
  if (hundred > 0) {
    result += convertLessThanThousand(hundred) + "Hundred ";
  }
  if (amount > 0) {
    result += convertLessThanThousand(amount);
  }

  return result.trim() + " Rupees Only";
}

// Generate PES-style PDF receipt
export const generatePESReceipt = async (req, res) => {
  try {
    const transaction = await FeeTransaction.findById(req.params.id)
      .populate("student")
      .populate("collectedBy", "fullName");

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    const isRefund = transaction.transactionType === "refund";

    // Create PDF Document
    const doc = new PDFDocument({
      margin: 50,
      size: "A4",
    });

    // Set response headers
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=receipt-${transaction.receiptNumber}.pdf`,
    );

    // Pipe PDF to response
    doc.pipe(res);

    // Define colors (only black for bold text)
    const black = "#000000";
    
    // Define font
    const regularFont = "Times-Roman";
    const boldFont = "Times-Bold";

    // ========== LOGO SECTION ==========
    try {
      // IMPORTANT: Place your pesce-logo.png in the backend directory
      // Recommended location: public/images/pesce-logo.png or assets/pesce-logo.png
      const logoPath = path.join(__dirname, "../assets/pesce-logo.png");
      // Alternative locations to try:
      // const logoPath = path.join(__dirname, "../public/images/pesce-logo.png");
      // const logoPath = path.join(__dirname, "../uploads/pesce-logo.png");
      
      if (fs.existsSync(logoPath)) {
        // Add logo to top-left corner
        doc.image(logoPath, 50, 40, { width: 80, height: 80 });
      } else {
        console.warn("Logo file not found at:", logoPath);
        // Placeholder text if logo not found
        doc.fontSize(10)
           .font(boldFont)
           .fillColor(black)
           .text("PESCE LOGO", 50, 60, { width: 80, align: "center" });
      }
    } catch (logoError) {
      console.error("Error loading logo:", logoError);
    }

    // ========== HEADER SECTION ==========
    // Draw border for entire receipt
    doc.rect(40, 40, 515, 690).stroke();

    // College Header (positioned next to logo)
    doc.fontSize(16)
      .font(boldFont)
      .fillColor(black)
      .text("P.E.S COLLEGE OF ENGINEERING", 140, 50, {
        width: 350,
        align: "center"
      });

    doc.fontSize(11)
      .font(regularFont)
      .text("Autonomous Institution", 140, 75, {
        width: 350,
        align: "center"
      });

    doc.fontSize(10)
      .text("K V Shankaragowda Road, Mandya - 571401", 140, 95, {
        width: 350,
        align: "center"
      });

    // Main Title
    doc.fontSize(14)
      .font(boldFont)
      .text("FEE PAYMENT RECEIPT", 50, 130, {
        align: "center",
        width: 500
      });

    // Divider line
    doc.moveTo(50, 150).lineTo(550, 150).stroke();

    // ========== STUDENT & RECEIPT DETAILS (Two Columns) ==========
    let y = 170;

    // Left Column - Student Details Box
    doc.rect(50, y - 5, 240, 105).stroke();
    doc.fontSize(11)
      .font(boldFont)
      .fillColor(black)
      .text("STUDENT DETAILS:", 60, y);

    y += 20;
    doc.fontSize(10)
      .font(regularFont)
      .text(`Name: ${transaction.student.name}`, 60, y);
    y += 15;
    doc.text(`Register No: ${transaction.student.registerNo}`, 60, y);
    y += 15;
    doc.text(`Department: ${transaction.student.department}`, 60, y);
    y += 15;
    doc.text(
      `Year / Semester: ${transaction.student.year} / ${transaction.semester}`,
      60,
      y
    );
    y += 15;
    doc.text(`Academic Year: ${transaction.academicYear}`, 60, y);

    // Right Column - Receipt Details Box
    y = 170;
    doc.rect(300, y - 5, 250, 105).stroke();
    doc.fontSize(11)
      .font(boldFont)
      .fillColor(black)
      .text("RECEIPT DETAILS:", 310, y);

    y += 20;
    const paymentDate =
      transaction.paymentDate || transaction.createdAt || new Date();

    doc.fontSize(10)
      .font(regularFont)
      .text(`Receipt No: ${transaction.receiptNumber}`, 310, y);
    y += 15;

    doc.text(`Date: ${paymentDate.toLocaleDateString("en-IN")}`, 310, y);
    y += 15;

    doc.text(
      `Time: ${paymentDate.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })}`,
      310,
      y
    );
    y += 15;

    doc.text(`Payment Mode: ${transaction.paymentMode.toUpperCase()}`, 310, y);

    // ========== FEE BREAKDOWN TABLE ==========
    y = 285;

    // Table Header with background
    doc.rect(50, y, 500, 25).fill("#f0f0f0").stroke();
    doc.fontSize(11)
      .font(boldFont)
      .fillColor(black);
    
    // Calculate column positions
    const col1 = 60;  // Serial No
    const col2 = 100; // Particulars
    const col3 = 450; // Amount (right-aligned)
    
    doc.text("Sl. No.", col1, y + 8);
    doc.text("Particulars", col2, y + 8);
    doc.text("Amount", col3, y + 8, { align: "right" });

    y += 25;

    // Table Rows
    doc.fontSize(10).font(regularFont);
    
    // Use actual fee breakdown if available, otherwise use percentages
    const feeItems = [
      { 
        sl: 1, 
        particular: "Tuition Fee", 
        amount: transaction.tuitionFee || transaction.amount * 0.6 
      },
      {
        sl: 2,
        particular: "Examination Fee",
        amount: transaction.examFee || transaction.amount * 0.2,
      },
      { 
        sl: 3, 
        particular: "Library Fee", 
        amount: transaction.libraryFee || transaction.amount * 0.1 
      },
      {
        sl: 4,
        particular: "Development Fee",
        amount: transaction.developmentFee || transaction.amount * 0.1,
      },
    ];

    let totalAmount = 0;
    feeItems.forEach((item, index) => {
      // Alternate row background
      if (index % 2 === 0) {
        doc.rect(50, y, 500, 25).fill("#ffffff").stroke();
      } else {
        doc.rect(50, y, 500, 25).fill("#f9f9f9").stroke();
      }
      
      doc.fillColor(black);
      doc.text(item.sl.toString(), col1, y + 8);
      doc.text(item.particular, col2, y + 8);
      doc.text(item.amount.toFixed(2), col3, y + 8, { align: "right" });
      
      totalAmount += item.amount;
      y += 25;
    });

    // Total Row
    doc.rect(50, y, 500, 30).fill("#e0e0e0").stroke();
    doc.fontSize(11)
      .font(boldFont)
      .fillColor(black);
    doc.text("TOTAL", col2, y + 10);
    doc.text(`${totalAmount.toFixed(2)}`, col3, y + 10, { align: "right" });

    y += 35;

    // ========== AMOUNT IN WORDS ==========
    doc.rect(50, y, 500, 40).stroke();
    doc.fontSize(10)
      .font(boldFont)
      .fillColor(black)
      .text("Amount in Words:", 60, y + 5);
    
    doc.fontSize(10)
      .font(regularFont)
      .text(amountToWords(totalAmount), 60, y + 20, { width: 480 });
    
    y += 50;

    // ========== BALANCE STATUS ==========
    doc.fontSize(10).font(regularFont).fillColor(black);
    
    const student = await Student.findById(transaction.student._id);
    if (student.dueFees > 0) {
      doc.text(`Balance Due: ${student.dueFees.toFixed(2)}`, 50, y);
    } else if (student.advanceFees > 0) {
      doc.text(`Advance Balance: ${student.advanceFees.toFixed(2)}`, 50, y);
    } else {
      doc.text("All Fees Paid", 50, y);
    }
    
    y += 20;

    // ========== COLLECTED BY ==========
    doc.text(
      `Collected By: ${transaction.collectedBy?.fullName || "System"}`,
      50,
      y
    );
    
    y += 40;

    // ========== FOOTER SECTION ==========
    // Left side: College stamp/office info
    doc.rect(50, y, 200, 60).stroke();
    doc.fontSize(10)
      .font(boldFont)
      .fillColor(black)
      .text("P.E.S COLLEGE OFFICE", 55, y + 10, { width: 190, align: "center" });
    
    doc.fontSize(10)
      .font(regularFont)
      .text("Mandya", 55, y + 30, { width: 190, align: "center" });
    
    // Right side: Signature
    doc.rect(350, y, 200, 60).stroke();
    doc.moveTo(350, y + 40).lineTo(550, y + 40).stroke();
    
    doc.fontSize(10)
      .font(regularFont)
      .text("Authorized Signature", 350, y + 45, { width: 200, align: "center" });

    // ========== RECEIPT FOOTNOTE ==========
    y += 70;
    doc.fontSize(8)
      .font(regularFont)
      .fillColor("#666666")
      .text("This is a computer generated receipt. No signature required.", 
        50, y, { width: 500, align: "center" });
    
    y += 10;
    doc.text(`Generated on: ${new Date().toLocaleString("en-IN")}`, 
      50, y, { width: 500, align: "center" });

    // Finalize PDF
    doc.end();
  } catch (error) {
    console.error("PDF Generation Error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};