import mongoose from "mongoose";
import FeeTransaction from "../models/FeeTransaction.js";
import Student from "../models/Student.js";
import PDFDocument from "pdfkit";

// @desc    Record fee payment
// @route   POST /api/fees/pay
// @access  Private (Staff, Accountant, Admin)
export const recordPayment = async (req, res) => {
  try {
    const { studentId, amount, paymentMode, academicYear, semester, remarks } =
      req.body;

    // Find student
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // Generate receipt number
    const receiptNumber = `RCP-${new Date().getFullYear()}-${Date.now()}`;
    const transactionId = `TXN-${Date.now()}`;

    // Update student's fees
    student.paidFees += amount;
    await student.save(); // This will trigger the pre-save hook to update due/advance

    // Create fee transaction
    const feeTransaction = await FeeTransaction.create({
      student: studentId,
      amount,
      paymentMode,
      academicYear,
      semester,
      collectedBy: req.user._id,
      receiptNumber,
      transactionId,
      remarks,
    });

    // Populate the created transaction
    const populatedTransaction = await FeeTransaction.findById(
      feeTransaction._id,
    )
      .populate(
        "student",
        "name rollNo registerNo department year semester email phone",
      )
      .populate("collectedBy", "fullName");

    // Transform the response to match frontend expectations
    const transformedTransaction = {
      id: populatedTransaction._id.toString(),
      receiptNo: populatedTransaction.receiptNumber,
      studentName: populatedTransaction.student?.name || "Unknown",
      rollNo: populatedTransaction.student?.rollNo || "N/A",
      registerNo: populatedTransaction.student?.registerNo || "N/A",
      department: populatedTransaction.student?.department || "N/A",
      amount: populatedTransaction.amount,
      paymentMethod: populatedTransaction.paymentMode,
      paymentMode: populatedTransaction.paymentMode,
      collectedBy: populatedTransaction.collectedBy?.fullName || "System",
      collectedByFull: populatedTransaction.collectedBy,
      student: populatedTransaction.student,
      academicYear: populatedTransaction.academicYear,
      semester: populatedTransaction.semester,
      remarks: populatedTransaction.remarks,
      paymentDate: populatedTransaction.paymentDate,
      createdAt: populatedTransaction.createdAt,
      updatedAt: populatedTransaction.updatedAt,
      transactionId: populatedTransaction.transactionId,
      __v: populatedTransaction.__v,
    };

    res.status(201).json({
      success: true,
      data: transformedTransaction,
      student: {
        paidFees: student.paidFees,
        dueFees: student.dueFees,
        advanceFees: student.advanceFees,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get all transactions
// @route   GET /api/fees/transactions
// @access  Private
export const getTransactions = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      startDate,
      endDate,
      studentId,
      department,
      paymentMethod,
    } = req.query;

    const query = {};

    // Filter by date range (FIX: use createdAt instead of paymentDate)
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        // Make sure date is at start of day
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        query.createdAt.$gte = start;
      }
      if (endDate) {
        // Make sure date is at end of day
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    // Filter by student ID
    if (studentId) {
      // Convert string to ObjectId
      if (mongoose.Types.ObjectId.isValid(studentId)) {
        query.student = new mongoose.Types.ObjectId(studentId);
      }
    }

    // Filter by department
    if (department && department !== "all") {
      // We'll handle this in population
      query["student.department"] = department;
    }

    // Filter by payment method
    if (paymentMethod && paymentMethod !== "all") {
      query.paymentMode = paymentMethod;
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { createdAt: -1 },
      populate: [
        {
          path: "student",
          select: "name rollNo registerNo department year semester email phone",
          // Apply department filter to student population
          match:
            department && department !== "all"
              ? { department: department }
              : {},
        },
        { path: "collectedBy", select: "fullName" },
      ],
    };

    const transactions = await FeeTransaction.paginate(query, options);

    // Transform the data to match frontend expectations
    const transformedData = transactions.docs.map((doc) => {
      return {
        id: doc._id.toString(),
        receiptNo: doc.receiptNumber,
        studentName: doc.student?.name || "Unknown",
        rollNo: doc.student?.rollNo || "N/A",
        registerNo: doc.student?.registerNo || "N/A",
        department: doc.student?.department || "N/A",
        amount: doc.amount,
        paymentMethod: doc.paymentMode, // Map paymentMode to paymentMethod
        paymentMode: doc.paymentMode, // Keep original for compatibility
        collectedBy: doc.collectedBy?.fullName || "System",
        collectedByFull: doc.collectedBy, // Keep original object
        student: doc.student, // Keep original student object
        academicYear: doc.academicYear,
        semester: doc.semester,
        remarks: doc.remarks,
        paymentDate: doc.paymentDate,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
        transactionId: doc.transactionId,
        __v: doc.__v,
      };
    });

    // Filter out transactions where student doesn't match department filter
    let filteredData = transformedData;
    if (department && department !== "all") {
      filteredData = transformedData.filter(
        (txn) => txn.student && txn.student.department === department,
      );
    }

    res.status(200).json({
      success: true,
      data: filteredData,
      total: filteredData.length,
      totalDocs: transactions.totalDocs,
      limit: parseInt(limit),
      totalPages: transactions.totalPages,
      page: parseInt(page),
      pagingCounter: transactions.pagingCounter,
      hasPrevPage: transactions.hasPrevPage,
      hasNextPage: transactions.hasNextPage,
      prevPage: transactions.prevPage,
      nextPage: transactions.nextPage,
    });
  } catch (error) {
    console.error("getTransactions error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get single transaction
// @route   GET /api/fees/transactions/:id
// @access  Private
export const getTransaction = async (req, res) => {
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

    res.status(200).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Generate PDF receipt
// @route   GET /api/fees/receipt/:id
// @access  Private
export const generateReceipt = async (req, res) => {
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

    // Create PDF document
    const doc = new PDFDocument({ margin: 50 });

    // Set response headers
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=receipt-${transaction.receiptNumber}.pdf`,
    );

    // Pipe PDF to response
    doc.pipe(res);

    // Add content to PDF
    doc.fontSize(20).text("FEE PAYMENT RECEIPT", { align: "center" });
    doc.moveDown();

    doc.fontSize(12);
    doc.text(`Receipt Number: ${transaction.receiptNumber}`);
    doc.text(`Date: ${transaction.paymentDate.toLocaleDateString()}`);
    doc.moveDown();

    doc.text(`Student Name: ${transaction.student.name}`);
    doc.text(`Roll No: ${transaction.student.rollNo}`);
    doc.text(`Register No: ${transaction.student.registerNo}`);
    doc.text(`Department: ${transaction.student.department}`);
    doc.text(
      `Year: ${transaction.student.year}, Semester: ${transaction.student.semester}`,
    );
    doc.moveDown();

    doc.text(`Amount Paid: ₹${transaction.amount.toFixed(2)}`);
    doc.text(`Payment Mode: ${transaction.paymentMode}`);
    doc.text(`Academic Year: ${transaction.academicYear}`);
    doc.moveDown();

    doc.text(`Collected By: ${transaction.collectedBy.fullName}`);

    if (transaction.remarks) {
      doc.moveDown();
      doc.text(`Remarks: ${transaction.remarks}`);
    }

    doc.moveDown(2);
    doc.text("_________________________", { align: "center" });
    doc.text("Authorized Signature", { align: "center" });

    // Finalize PDF
    doc.end();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Process refund
// @route   POST /api/fees/refund
// @access  Private (Admin, Accountant)
export const processRefund = async (req, res) => {
  try {
    const { studentId, amount, paymentMode, academicYear, semester, remarks } =
      req.body;

    // Find student
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // Check if student has sufficient advance for refund
    if (student.advanceFees < amount) {
      return res.status(400).json({
        success: false,
        message: "Insufficient advance balance for refund",
      });
    }

    // Apply refund correctly
    student.paidFees -= amount;

    // Recalculate dues / advance
    if (student.paidFees < student.totalFees) {
      student.dueFees = student.totalFees - student.paidFees;
      student.advanceFees = 0;
    } else {
      student.dueFees = 0;
      student.advanceFees = student.paidFees - student.totalFees;
    }

    await student.save();

    const receiptNumber = `REF-${new Date().getFullYear()}-${Date.now()}`;

    const refundTransaction = await FeeTransaction.create({
      student: studentId,
      amount: -Math.abs(amount), // negative for refund
      paymentMode,
      academicYear,
      semester,
      collectedBy: req.user._id,
      transactionType: "refund",
      receiptNumber, // ✅ REQUIRED FIELD
      remarks,
    });

    const populatedTransaction = await FeeTransaction.findById(
      refundTransaction._id,
    )
      .populate(
        "student",
        "name rollNo registerNo department year semester email phone",
      )
      .populate("collectedBy", "fullName");

    res.status(201).json({
      success: true,
      data: populatedTransaction,
      message: "Refund processed successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Adjust fees (transfer advance to next semester)
// @route   POST /api/fees/adjust
// @access  Private (Admin, Accountant)
export const adjustAdvance = async (req, res) => {
  try {
    const { studentId, academicYear, semester, amount, remarks } = req.body;

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    if (student.advanceFees < amount) {
      return res.status(400).json({
        success: false,
        message: "Insufficient advance balance",
      });
    }

    // Create adjustment transaction
    const adjustmentTransaction = await FeeTransaction.create({
      student: studentId,
      amount: amount,
      paymentMode: "adjustment",
      academicYear,
      semester,
      collectedBy: req.user._id,
      transactionType: "adjustment",
      remarks: `Advance adjustment for ${academicYear} Sem ${semester}: ${remarks}`,
    });

    // Update student - reduce advance and add to paid fees
    student.advanceFees -= amount;
    student.paidFees += amount;
    await student.save();

    res.status(201).json({
      success: true,
      data: adjustmentTransaction,
      message: "Advance adjusted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
