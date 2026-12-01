import mongoose from "mongoose";
import Student from '../models/Student.js';
import FeeTransaction from '../models/FeeTransaction.js';

// @desc    Get all students with pagination
// @route   GET /api/students
// @access  Private
export const getStudents = async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', department, year, status } = req.query;

        console.log('📊 Fetching students with params:', {
            page, limit, search, department, year, status
        });

        const query = {};

        // Enhanced Search by multiple fields
        if (search && search.trim()) {
            const searchTerm = search.trim();
            const searchLower = searchTerm.toLowerCase();
            
            // Check if it's a number for rollNo search
            const isNumber = !isNaN(searchTerm) && !isNaN(parseFloat(searchTerm));
            
            // Create search conditions
            const orConditions = [];
            
            // Name search (case-insensitive)
            if (searchTerm.length > 0) {
                orConditions.push({ 
                    name: { $regex: searchTerm, $options: 'i' } 
                });
            }
            
            // Registration number search (case-insensitive)
            orConditions.push({ 
                registerNo: { $regex: searchTerm, $options: 'i' } 
            });
            
            // Email search (case-insensitive)
            orConditions.push({ 
                email: { $regex: searchTerm, $options: 'i' } 
            });
            
            // Phone search (exact or partial)
            orConditions.push({ 
                phone: { $regex: searchTerm.replace(/\s+/g, '') } 
            });
            
            // Roll number search if it's a number
            if (isNumber) {
                const rollNoValue = parseInt(searchTerm);
                if (!isNaN(rollNoValue)) {
                    orConditions.push({ rollNo: rollNoValue });
                }
            }
            
            // Only add $or if we have conditions
            if (orConditions.length > 0) {
                query.$or = orConditions;
            }
            
            console.log('🔍 Search conditions:', JSON.stringify(query, null, 2));
        }

        // Filter by department
        if (department && department !== 'all') {
            query.department = department;
        }

        // Filter by year
        if (year && !isNaN(year)) {
            query.year = parseInt(year);
        }

        // Filter by status
        if (status && status !== 'all') {
            query.status = status;
        }

        // Log final query for debugging
        console.log('🎯 Final query:', JSON.stringify(query, null, 2));

        const options = {
            page: parseInt(page),
            limit: parseInt(limit),
            sort: { createdAt: -1 }
        };

        // Execute query
        const students = await Student.paginate(query, options);

        console.log(`✅ Found ${students.totalDocs} students, showing ${students.docs.length} on page ${students.page}`);

        res.status(200).json({
            success: true,
            ...students
        });
    } catch (error) {
        console.error('❌ Error fetching students:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Internal server error',
            ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
        });
    }
};

// @desc    Get single student
// @route   GET /api/students/:id
// @access  Private
export const getStudent = async (req, res) => {
    try {
        const { id } = req.params;

        let student;

        // ✅ If MongoDB ObjectId → find by _id
        if (mongoose.Types.ObjectId.isValid(id)) {
            student = await Student.findById(id);
        } 
        // ✅ Else → treat as Register Number
        else {
            student = await Student.findOne({ registerNo: id });
        }

        if (!student) {
            return res.status(404).json({
                success: false,
                message: 'Student not found'
            });
        }

        // Get student's fee transactions
        const transactions = await FeeTransaction.find({ student: student._id })
            .sort({ paymentDate: -1 })
            .populate('collectedBy', 'fullName');

        res.status(200).json({
            success: true,
            data: {
                student,
                transactions
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Create student
// @route   POST /api/students
// @access  Private (Admin, Staff)
export const createStudent = async (req, res) => {
  console.log('📝 Creating student with data:', JSON.stringify(req.body, null, 2));
  
  try {
    // Validate required fields
    const requiredFields = ['name', 'rollNo', 'registerNo', 'department', 'year', 'semester', 'email', 'phone', 'address', 'totalFees'];
    const missingFields = requiredFields.filter(field => !req.body[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    // ONLY check for duplicate registerNo (primary key) and email
    const duplicateStudent = await Student.findOne({
      $or: [
        { registerNo: req.body.registerNo },
        { email: req.body.email.toLowerCase() }
      ]
    });

    if (duplicateStudent) {
      let field = '';
      if (duplicateStudent.registerNo === req.body.registerNo) {
        field = 'Register Number';
      } else if (duplicateStudent.email === req.body.email.toLowerCase()) {
        field = 'Email';
      }
      
      console.log(`⚠️ Duplicate ${field} found`);
      return res.status(400).json({
        success: false,
        message: `${field} already exists`
      });
    }

    // DON'T check for duplicate rollNo - it's allowed to repeat
    // Roll numbers can be same across departments and years

    // Create student with proper data
    const studentData = {
      ...req.body,
      email: req.body.email.toLowerCase(),
      paidFees: req.body.paidFees || 0,
      dueFees: 0, // Will be calculated in pre-save hook
      advanceFees: 0 // Will be calculated in pre-save hook
    };

    console.log('📦 Student data to save:', studentData);

    const student = await Student.create(studentData);

    console.log('✅ Student created successfully:', student._id);

    res.status(201).json({
      success: true,
      data: student
    });
  } catch (error) {
    console.error('❌ Student creation error:', error);
    console.error('Error stack:', error.stack);
    
    // Handle duplicate key errors (registerNo or email)
    if (error.code === 11000) {
      let errorMessage = 'Duplicate entry. ';
      
      if (error.keyPattern && error.keyPattern.registerNo) {
        errorMessage = 'Register number already exists. Please use a different register number.';
      } else if (error.keyPattern && error.keyPattern.email) {
        errorMessage = 'Email already exists. Please use a different email.';
      }
      
      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: `Validation error: ${messages.join(', ')}`
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create student. Please try again.',
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
  }
};

// @desc    Update student
// @route   PUT /api/students/:id
// @access  Private (Admin, Staff)
export const updateStudent = async (req, res) => {
    try {
        const studentId = req.params.id;
        let student = await Student.findById(studentId);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: 'Student not found'
            });
        }

        // If registerNo or email is being updated, check for duplicates
        if (req.body.registerNo || req.body.email) {
            const newRegisterNo = req.body.registerNo || student.registerNo;
            const newEmail = req.body.email ? req.body.email.toLowerCase() : student.email;

            // Check if another student has the same registerNo or email
            const duplicate = await Student.findOne({
                _id: { $ne: studentId }, // Exclude current student
                $or: [
                    { registerNo: newRegisterNo },
                    { email: newEmail }
                ]
            });

            if (duplicate) {
                let field = '';
                if (duplicate.registerNo === newRegisterNo) {
                    field = 'Register Number';
                } else if (duplicate.email === newEmail) {
                    field = 'Email';
                }
                
                return res.status(400).json({
                    success: false,
                    message: `${field} already exists`
                });
            }
        }

        // Update only provided fields
        Object.keys(req.body).forEach(key => {
            if (key in student) {
                student[key] = req.body[key];
            }
        });

        // Convert email to lowercase if being updated
        if (req.body.email) {
            student.email = req.body.email.toLowerCase();
        }

        await student.save();

        res.status(200).json({
            success: true,
            data: student
        });
    } catch (error) {
        if (error.code === 11000) {
            let errorMessage = 'Duplicate entry. ';
            
            if (error.keyPattern && error.keyPattern.registerNo) {
                errorMessage = 'Register number already exists. Please use a different register number.';
            } else if (error.keyPattern && error.keyPattern.email) {
                errorMessage = 'Email already exists. Please use a different email.';
            }
            
            return res.status(400).json({
                success: false,
                message: errorMessage
            });
        }
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Delete student
// @route   DELETE /api/students/:id
// @access  Private (Admin)
export const deleteStudent = async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: 'Student not found'
            });
        }

        // 🔒 Prevent deletion if payments exist
        const payments = await FeeTransaction.countDocuments({
            student: student._id
        });

        if (payments > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete student with payment records'
            });
        }

        await student.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Student deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get students with dues
// @route   GET /api/students/dues
// @access  Private
export const getStudentsWithDues = async (req, res) => {
    try {
        const { limit = 100, department, search } = req.query;
        
        const query = { dueFees: { $gt: 0 } };
        
        // Filter by department
        if (department && department !== 'all') {
            query.department = department;
        }
        
        // Add search functionality
        if (search && search.trim()) {
            const searchTerm = search.trim();
            const searchLower = searchTerm.toLowerCase();
            const isNumber = !isNaN(searchTerm) && !isNaN(parseFloat(searchTerm));
            
            const orConditions = [];
            
            // Name search
            orConditions.push({ 
                name: { $regex: searchTerm, $options: 'i' } 
            });
            
            // Registration number search
            orConditions.push({ 
                registerNo: { $regex: searchTerm, $options: 'i' } 
            });
            
            // Email search
            orConditions.push({ 
                email: { $regex: searchTerm, $options: 'i' } 
            });
            
            // Phone search
            orConditions.push({ 
                phone: { $regex: searchTerm.replace(/\s+/g, '') } 
            });
            
            // Roll number search
            if (isNumber) {
                const rollNoValue = parseInt(searchTerm);
                if (!isNaN(rollNoValue)) {
                    orConditions.push({ rollNo: rollNoValue });
                }
            }
            
            // Add search conditions to query
            if (orConditions.length > 0) {
                if (query.$or) {
                    // If there's already an $or condition, merge them
                    query.$and = [{ $or: query.$or }, { $or: orConditions }];
                    delete query.$or;
                } else {
                    query.$or = orConditions;
                }
            }
        }

        const students = await Student.find(query)
            .sort({ dueFees: -1 })
            .limit(parseInt(limit));

        const totalDue = students.reduce((sum, student) => sum + student.dueFees, 0);

        res.status(200).json({
            success: true,
            count: students.length,
            totalDue,
            data: students
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get students with advance
// @route   GET /api/students/advance
// @access  Private
export const getStudentsWithAdvance = async (req, res) => {
    try {
        const { limit = 100, department, search } = req.query;
        
        const query = { advanceFees: { $gt: 0 } };
        
        // Filter by department
        if (department && department !== 'all') {
            query.department = department;
        }
        
        // Add search functionality
        if (search && search.trim()) {
            const searchTerm = search.trim();
            const searchLower = searchTerm.toLowerCase();
            const isNumber = !isNaN(searchTerm) && !isNaN(parseFloat(searchTerm));
            
            const orConditions = [];
            
            // Name search
            orConditions.push({ 
                name: { $regex: searchTerm, $options: 'i' } 
            });
            
            // Registration number search
            orConditions.push({ 
                registerNo: { $regex: searchTerm, $options: 'i' } 
            });
            
            // Email search
            orConditions.push({ 
                email: { $regex: searchTerm, $options: 'i' } 
            });
            
            // Phone search
            orConditions.push({ 
                phone: { $regex: searchTerm.replace(/\s+/g, '') } 
            });
            
            // Roll number search
            if (isNumber) {
                const rollNoValue = parseInt(searchTerm);
                if (!isNaN(rollNoValue)) {
                    orConditions.push({ rollNo: rollNoValue });
                }
            }
            
            // Add search conditions to query
            if (orConditions.length > 0) {
                if (query.$or) {
                    // If there's already an $or condition, merge them
                    query.$and = [{ $or: query.$or }, { $or: orConditions }];
                    delete query.$or;
                } else {
                    query.$or = orConditions;
                }
            }
        }

        const students = await Student.find(query)
            .sort({ advanceFees: -1 })
            .limit(parseInt(limit));

        const totalAdvance = students.reduce((sum, student) => sum + student.advanceFees, 0);

        res.status(200).json({
            success: true,
            count: students.length,
            totalAdvance,
            data: students
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};