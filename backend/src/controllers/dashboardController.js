import Student from '../models/Student.js';
import FeeTransaction from '../models/FeeTransaction.js';

// @desc    Get dashboard statistics
// @route   GET /api/dashboard/stats
// @access  Private
export const getDashboardStats = async (req, res) => {
    try {
        // Total students count
        const totalStudents = await Student.countDocuments();
        
        // Active students count
        const activeStudents = await Student.countDocuments({ status: 'active' });
        
        // Total fees collected (sum of paidFees from all students)
        const totalFeesResult = await Student.aggregate([
            { $group: { _id: null, total: { $sum: '$paidFees' } } }
        ]);
        const totalFeesCollected = totalFeesResult[0]?.total || 0;
        
        // Total due amount (sum of dueFees from all students)
        const totalDueResult = await Student.aggregate([
            { $group: { _id: null, total: { $sum: '$dueFees' } } }
        ]);
        const totalDueAmount = totalDueResult[0]?.total || 0;
        
        // Total advance amount (sum of advanceFees from all students)
        const totalAdvanceResult = await Student.aggregate([
            { $group: { _id: null, total: { $sum: '$advanceFees' } } }
        ]);
        const totalAdvanceAmount = totalAdvanceResult[0]?.total || 0;
        
        // Students with dues (dueFees > 0)
        const studentsWithDues = await Student.countDocuments({ dueFees: { $gt: 0 } });
        
        // Students with advance (advanceFees > 0)
        const studentsWithAdvance = await Student.countDocuments({ advanceFees: { $gt: 0 } });

        res.status(200).json({
            success: true,
            data: {
                totalStudents,
                activeStudents,
                totalFeesCollected,
                totalDueAmount,
                totalAdvanceAmount,
                studentsWithDues,
                studentsWithAdvance,
                totalCollections: totalFeesCollected // For backward compatibility
            }
        });
    } catch (error) {
        console.error('❌ Dashboard stats error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get department statistics
// @route   GET /api/dashboard/departments
// @access  Private
// In dashboardController.js - UPDATE getDepartmentStats function
export const getDepartmentStats = async (req, res) => {
    try {
        // Method 1: Direct aggregation (preferred)
        const departmentStats = await Student.aggregate([
            {
                $group: {
                    _id: "$department",
                    totalStudents: { $sum: 1 },
                    feesCollected: { $sum: "$paidFees" },
                    dueAmount: { $sum: "$dueFees" },
                    advanceAmount: { $sum: "$advanceFees" }
                }
            },
            {
                $project: {
                    department: "$_id",
                    totalStudents: 1,
                    feesCollected: 1,
                    dueAmount: 1,
                    advanceAmount: 1,
                    _id: 0
                }
            },
            { $sort: { totalStudents: -1 } }
        ]);

        // DEBUG: Check if data exists
        console.log("🔍 Raw Student Data Sample:");
        const sampleStudents = await Student.find().limit(5);
        console.log("Sample students with paidFees:", 
            sampleStudents.map(s => ({ 
                department: s.department, 
                paidFees: s.paidFees,
                totalFees: s.totalFees 
            }))
        );

        // Method 2: Manual calculation as fallback
        if (!departmentStats || departmentStats.length === 0 || departmentStats.every(d => d.feesCollected === 0)) {
            console.log("⚠️ Using manual department calculation...");
            
            const allStudents = await Student.find({});
            const manualStats = {};
            
            allStudents.forEach(student => {
                if (!manualStats[student.department]) {
                    manualStats[student.department] = {
                        department: student.department,
                        totalStudents: 0,
                        feesCollected: 0,
                        dueAmount: 0,
                        advanceAmount: 0
                    };
                }
                
                manualStats[student.department].totalStudents++;
                manualStats[student.department].feesCollected += student.paidFees || 0;
                manualStats[student.department].dueAmount += student.dueFees || 0;
                manualStats[student.department].advanceAmount += student.advanceFees || 0;
            });
            
            const statsArray = Object.values(manualStats);
            console.log("📊 Manual Department Stats:", statsArray);
            
            res.status(200).json({
                success: true,
                data: statsArray
            });
            return;
        }

        console.log("✅ Department Stats from Aggregation:", departmentStats);
        
        res.status(200).json({
            success: true,
            data: departmentStats
        });
    } catch (error) {
        console.error('❌ Department stats error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get monthly collections
// @route   GET /api/dashboard/monthly-collections
// @access  Private
export const getMonthlyCollections = async (req, res) => {
    try {
        // Get last 6 months of data
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        
        const monthlyCollections = await FeeTransaction.aggregate([
            {
                $match: {
                    paymentDate: { $gte: sixMonthsAgo } // Use paymentDate, not createdAt
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$paymentDate' }, // Use paymentDate
                        month: { $month: '$paymentDate' } // Use paymentDate
                    },
                    amount: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            {
                $project: {
                    _id: 0,
                    month: {
                        $concat: [
                            { $toString: '$_id.year' },
                            '-',
                            { 
                                $cond: [
                                    { $lt: ['$_id.month', 10] },
                                    { $concat: ['0', { $toString: '$_id.month' }] },
                                    { $toString: '$_id.month' }
                                ]
                            }
                        ]
                    },
                    amount: 1,
                    count: 1
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]);

        // FIX: Always return 6 months, even if empty
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        
        // Create array of last 6 months
        const last6Months = [];
        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const year = date.getFullYear();
            const month = date.getMonth() + 1;
            const monthKey = `${year}-${month.toString().padStart(2, '0')}`;
            
            // Find if we have data for this month
            const monthData = monthlyCollections.find(m => m.month === monthKey);
            
            last6Months.push({
                month: `${monthNames[month - 1]} ${year}`,
                amount: monthData ? monthData.amount : 0,
                rawMonth: monthKey // Keep for reference
            });
        }

        console.log("📊 Monthly collections (6 months):", last6Months);

        res.status(200).json({
            success: true,
            data: last6Months
        });
    } catch (error) {
        console.error('❌ Monthly collections error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get recent transactions
// @route   GET /api/dashboard/recent-transactions
// @access  Private
export const getRecentTransactions = async (req, res) => {
    try {
        const { limit = 10 } = req.query;
        
        const recentTransactions = await FeeTransaction.find()
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .populate('student', 'name rollNo registerNo department')
            .populate('collectedBy', 'fullName');

        // Transform the data to match frontend expectations
        const transformedData = recentTransactions.map(txn => ({
            id: txn._id,
            receiptNo: txn.receiptNumber,
            studentName: txn.student?.name || 'Unknown',
            rollNo: txn.student?.rollNo || 'N/A',
            registerNo: txn.student?.registerNo || 'N/A',
            department: txn.student?.department || 'N/A',
            amount: txn.amount,
            paymentMethod: txn.paymentMode,
            collectedBy: txn.collectedBy?.fullName || 'System',
            createdAt: txn.createdAt,
            updatedAt: txn.updatedAt
        }));

        res.status(200).json({
            success: true,
            data: transformedData
        });
    } catch (error) {
        console.error('❌ Recent transactions error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Generate comprehensive report
// @route   GET /api/reports/comprehensive
// @access  Private
export const generateComprehensiveReport = async (req, res) => {
    try {
        const { startDate, endDate, department } = req.query;
        
        let matchConditions = {};
        
        // Date filter
        if (startDate || endDate) {
            matchConditions.createdAt = {};
            if (startDate) {
                const start = new Date(startDate);
                start.setHours(0, 0, 0, 0);
                matchConditions.createdAt.$gte = start;
            }
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                matchConditions.createdAt.$lte = end;
            }
        }
        
        // Department filter
        if (department && department !== 'all') {
            matchConditions['student.department'] = department;
        }
        
        // Get transactions with filters
        const transactions = await FeeTransaction.aggregate([
            {
                $lookup: {
                    from: 'students',
                    localField: 'student',
                    foreignField: '_id',
                    as: 'student'
                }
            },
            { $unwind: { path: '$student', preserveNullAndEmptyArrays: true } },
            { $match: matchConditions },
            {
                $group: {
                    _id: null,
                    totalAmount: { $sum: '$amount' },
                    totalTransactions: { $sum: 1 },
                    cashTransactions: {
                        $sum: { $cond: [{ $eq: ['$paymentMode', 'cash'] }, 1, 0] }
                    },
                    onlineTransactions: {
                        $sum: { $cond: [{ $eq: ['$paymentMode', 'online'] }, 1, 0] }
                    },
                    cardTransactions: {
                        $sum: { $cond: [{ $eq: ['$paymentMode', 'card'] }, 1, 0] }
                    },
                    chequeTransactions: {
                        $sum: { $cond: [{ $eq: ['$paymentMode', 'cheque'] }, 1, 0] }
                    }
                }
            }
        ]);

        // Get department-wise breakdown
        const departmentStats = await FeeTransaction.aggregate([
            {
                $lookup: {
                    from: 'students',
                    localField: 'student',
                    foreignField: '_id',
                    as: 'student'
                }
            },
            { $unwind: { path: '$student', preserveNullAndEmptyArrays: true } },
            { $match: matchConditions },
            {
                $group: {
                    _id: '$student.department',
                    amount: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            {
                $project: {
                    department: '$_id',
                    amount: 1,
                    count: 1,
                    _id: 0
                }
            }
        ]);

        // Get monthly trend
        const monthlyTrend = await FeeTransaction.aggregate([
            { $match: matchConditions },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    amount: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            {
                $project: {
                    _id: 0,
                    month: {
                        $concat: [
                            { $toString: '$_id.year' },
                            '-',
                            { 
                                $cond: [
                                    { $lt: ['$_id.month', 10] },
                                    { $concat: ['0', { $toString: '$_id.month' }] },
                                    { $toString: '$_id.month' }
                                ]
                            }
                        ]
                    },
                    amount: 1,
                    count: 1
                }
            },
            { $sort: { 'month': 1 } }
        ]);

        // Get payment method distribution
        const paymentMethodStats = await FeeTransaction.aggregate([
            { $match: matchConditions },
            {
                $group: {
                    _id: '$paymentMode',
                    amount: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            {
                $project: {
                    method: '$_id',
                    amount: 1,
                    count: 1,
                    _id: 0
                }
            }
        ]);

        const report = {
            summary: transactions[0] || {
                totalAmount: 0,
                totalTransactions: 0,
                cashTransactions: 0,
                onlineTransactions: 0,
                cardTransactions: 0,
                chequeTransactions: 0
            },
            departmentStats,
            monthlyTrend,
            paymentMethodStats,
            generatedAt: new Date(),
            filters: {
                startDate: startDate || 'All time',
                endDate: endDate || 'Present',
                department: department || 'All departments'
            }
        };

        res.status(200).json({
            success: true,
            data: report
        });
    } catch (error) {
        console.error('❌ Comprehensive report error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Export report as CSV
// @route   GET /api/reports/export
// @access  Private
export const exportReport = async (req, res) => {
    try {
        const { type, startDate, endDate, department } = req.query;
        
        let data;
        let filename;
        let headers;
        
        if (type === 'transactions') {
            // Fetch transactions
            let matchConditions = {};
            if (startDate) {
                const start = new Date(startDate);
                start.setHours(0, 0, 0, 0);
                matchConditions.createdAt = { $gte: start };
            }
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                matchConditions.createdAt = { ...matchConditions.createdAt, $lte: end };
            }
            if (department && department !== 'all') {
                matchConditions['student.department'] = department;
            }
            
            const transactions = await FeeTransaction.find(matchConditions)
                .populate('student', 'name rollNo registerNo department')
                .populate('collectedBy', 'fullName')
                .sort({ createdAt: -1 });
            
            data = transactions.map(txn => [
                txn.receiptNumber || '',
                txn.student?.name || '',
                txn.student?.registerNo || '',
                txn.student?.rollNo || '',
                txn.student?.department || '',
                txn.amount,
                txn.paymentMode,
                txn.collectedBy?.fullName || '',
                new Date(txn.createdAt).toLocaleDateString(),
                new Date(txn.createdAt).toLocaleTimeString()
            ]);
            
            headers = ['Receipt No', 'Student Name', 'Register No', 'Roll No', 'Department', 'Amount', 'Payment Method', 'Collected By', 'Date', 'Time'];
            filename = `transactions-${new Date().toISOString().split('T')[0]}.csv`;
            
        } else if (type === 'students') {
            // Fetch students
            const students = await Student.find();
            
            data = students.map(student => [
                student.registerNo,
                student.name,
                student.rollNo,
                student.department,
                student.year,
                student.semester,
                student.email,
                student.phone,
                student.totalFees,
                student.paidFees,
                student.dueFees,
                student.advanceFees,
                student.status
            ]);
            
            headers = ['Register No', 'Name', 'Roll No', 'Department', 'Year', 'Semester', 'Email', 'Phone', 'Total Fees', 'Paid Fees', 'Due Fees', 'Advance Fees', 'Status'];
            filename = `students-${new Date().toISOString().split('T')[0]}.csv`;
        }
        
        // Create CSV content
        const csvContent = [
            headers.join(','),
            ...data.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');
        
        // Set response headers for CSV download
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        
        res.send(csvContent);
    } catch (error) {
        console.error('❌ Export report error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};