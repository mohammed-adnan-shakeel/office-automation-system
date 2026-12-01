import mongoose from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

const studentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    rollNo: {
        type: Number,
        required: true
    },
    registerNo: {
        type: String,
        required: true,
        unique: true
    },
    department: {
        type: String,
        enum: ['CSE', 'ECE', 'ME', 'CIVIL', 'EEE'],
        required: true
    },
    year: {
        type: Number,
        required: true,
        min: 1,
        max: 4
    },
    semester: {
        type: Number,
        required: true,
        min: 1,
        max: 8
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },
    phone: {
        type: String,
        required: true
    },
    address: {
        type: String,
        required: true
    },
    totalFees: {
        type: Number,
        required: true,
        default: 0
    },
    paidFees: {
        type: Number,
        default: 0
    },
    dueFees: {
        type: Number,
        default: 0
    },
    advanceFees: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    }
}, {
    timestamps: true
});

// Virtual for calculating due/advance
studentSchema.pre('save', async function () {
  this.dueFees = Math.max(this.totalFees - this.paidFees, 0);
  this.advanceFees = Math.max(this.paidFees - this.totalFees, 0);
});

// Indexes for faster queries
studentSchema.index({ department: 1 });
studentSchema.index({ status: 1 });
studentSchema.index({ dueFees: -1 });

// Add pagination plugin
studentSchema.plugin(mongoosePaginate);

const Student = mongoose.model('Student', studentSchema);
export default Student;