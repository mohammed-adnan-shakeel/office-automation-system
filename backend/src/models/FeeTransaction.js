// models/FeeTransaction.js
import mongoose from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

const feeTransactionSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true
    },
    amount: {
      type: Number,
      required: true
    },
    paymentMode: {
      type: String,
      enum: ['cash', 'cheque', 'online', 'card'],
      default: 'cash'
    },
    transactionType: {
      type: String,
      enum: ['payment', 'refund', 'adjustment'],
      default: 'payment'
    },
    transactionId: {
      type: String,
      unique: true
    },
    receiptNumber: {
      type: String,
      required: true,
      unique: true
    },
    paymentDate: {
      type: Date,
      default: Date.now
    },
    academicYear: {
      type: String,
      required: true
    },
    semester: {
      type: Number,
      required: true
    },
    collectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    remarks: {
      type: String
    },
    feeBreakdown: {
      tuitionFee: { type: Number, default: 0 },
      examinationFee: { type: Number, default: 0 },
      libraryFee: { type: Number, default: 0 },
      sportsFee: { type: Number, default: 0 },
      developmentFee: { type: Number, default: 0 },
      otherFee: { type: Number, default: 0 }
    }
  },
  {
    timestamps: true
  }
);

// ✅ ADD THIS LINE (CRITICAL)
feeTransactionSchema.plugin(mongoosePaginate);

// Generate receipt number before saving
feeTransactionSchema.pre('save', async function () {
  if (!this.receiptNumber) {
    const count = await this.constructor.countDocuments();
    const prefix = this.transactionType === 'refund' ? 'REF' : 'RCP';
    this.receiptNumber = `${prefix}-${new Date().getFullYear()}-${count + 1}`;
  }
  if (!this.transactionId) {
    this.transactionId = `TXN-${Date.now()}`;
  }
});

const FeeTransaction = mongoose.model(
  'FeeTransaction',
  feeTransactionSchema
);

export default FeeTransaction;