import Student from '../models/Student.js';
import FeeTransaction from '../models/FeeTransaction.js';

// @desc    Get dashboard statistics
// @route   GET /api/reports/dashboard
// @access  Private
export const getDashboardStats = async (req, res) => {
    try {
        // Total students
        const totalStudents = await Student.countDocuments();
        
        // Active students
        const activeStudents = await Student.countDocuments({ status: 'active' });
        
        // Total fees collected
        const totalFeesResult = await Student.aggregate([
            { $group: { _id: null, total: { $sum: '$paidFees' } } }
        ]);
        const totalFeesCollected = totalFeesResult[0]?.total || 0;
        
        // Total due amount
        const totalDueResult = await Student.aggregate([
            { $group: { _id: null, total: { $sum: '$dueFees' } } }
        ]);
        const totalDue = totalDueResult[0]?.total || 0;
        
        // Department-wise stats
        const departmentStats = await Student.aggregate([
            {
                $group: {
                    _id: '$department',
                    count: { $sum: 1 },
                    totalPaid: { $sum: '$paidFees' },
                    totalDue: { $sum: '$dueFees' }
                }
            }
        ]);
        
        // Monthly collection (last 6 months)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        
        const monthlyCollection = await FeeTransaction.aggregate([
            {
                $match: {
                    paymentDate: { $gte: sixMonthsAgo }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$paymentDate' },
                        month: { $month: '$paymentDate' }
                    },
                    total: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': -1, '_id.month': -1 } },
            { $limit: 6 }
        ]);

        res.status(200).json({
            success: true,
            data: {
                totalStudents,
                activeStudents,
                totalFeesCollected,
                totalDue,
                departmentStats,
                monthlyCollection
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get department-wise report
// @route   GET /api/reports/department
// @access  Private
// reportController.js - FIX THIS FUNCTION
export const getDepartmentReport = async (req, res) => {
    try {
        console.log("🔍 Starting department report aggregation...");
        
        // FIXED: Simple working aggregation
        const departmentStats = await Student.aggregate([
            {
                $group: {
                    _id: "$department",
                    totalStudents: { $sum: 1 },
                    totalFees: { $sum: "$totalFees" },
                    paidFees: { $sum: "$paidFees" },
                    dueFees: { $sum: "$dueFees" }
                }
            },
            {
                $project: {
                    _id: 0,
                    department: "$_id",
                    totalStudents: 1,
                    totalFees: 1,
                    paidFees: 1,
                    dueFees: 1
                }
            },
            { $sort: { department: 1 } }
        ]);

        console.log("📊 Department stats from aggregation:", JSON.stringify(departmentStats, null, 2));
        
        // Transform to match frontend expectations
        const transformedStats = departmentStats.map(dept => ({
            department: dept.department,
            totalStudents: dept.totalStudents,
            feesCollected: dept.paidFees || 0,
            dueAmount: dept.dueFees || 0
        }));

        res.status(200).json({
            success: true,
            data: transformedStats
        });
    } catch (error) {
        console.error("❌ Error in getDepartmentReport:", error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get monthly collection report
// @route   GET /api/reports/monthly-collection
// @access  Private
export const getMonthlyCollectionReport = async (req, res) => {
    try {
        const { year = new Date().getFullYear() } = req.query;

        const report = await FeeTransaction.aggregate([
            {
                $match: {
                    $expr: { $eq: [{ $year: '$paymentDate' }, parseInt(year)] }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$paymentDate' },
                        month: { $month: '$paymentDate' },
                        department: '$student.department'
                    },
                    amount: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            {
                $lookup: {
                    from: 'students',
                    localField: '_id.department',
                    foreignField: 'department',
                    as: 'departmentInfo'
                }
            },
            {
                $group: {
                    _id: {
                        year: '$_id.year',
                        month: '$_id.month'
                    },
                    departments: {
                        $push: {
                            department: '$_id.department',
                            amount: '$amount',
                            count: '$count'
                        }
                    },
                    totalAmount: { $sum: '$amount' },
                    totalCount: { $sum: '$count' }
                }
            },
            { $sort: { '_id.year': -1, '_id.month': -1 } }
        ]);

        res.status(200).json({
            success: true,
            data: report
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};