const mongoose = require('mongoose');

// Import essential models
const Admin = require('./models/Admin');
const Course = require('./models/Course');
const Student = require('./models/Student');
const Curriculum = require('./models/Curriculum');
const Assessment = require('./models/Assessment');
const Enrollment = require('./models/Enrollment');
const DemoRequest = require('./models/DemoRequest');

// MongoDB Atlas connection
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/edupischool';
    await mongoose.connect(mongoURI);
    console.log('✅ MongoDB Connected Successfully');
    console.log(`🌍 Connected to: ${mongoURI.includes('mongodb.net') ? 'MongoDB Atlas' : 'Local MongoDB'}`);
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

const seedEssentialData = async () => {
  try {
    console.log('🗑️  Clearing existing data...');
    
    // Clear essential collections
    await Admin.deleteMany({});
    await Course.deleteMany({});
    await Student.deleteMany({});
    await Curriculum.deleteMany({});
    await Assessment.deleteMany({});
    await Enrollment.deleteMany({});
    await DemoRequest.deleteMany({});

    console.log('✅ Essential collections cleared');

    // 1. Seed Admin User
    console.log('👨‍💼 Creating admin user...');
    const bcrypt = require('bcryptjs');
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash('admin123', saltRounds);

    const admin = new Admin({
      username: 'admin',
      email: 'admin@edupi.com',
      password: hashedPassword,
      fullName: 'Edupi School Admin',
      role: 'super_admin'
    });
    await admin.save();
    console.log('✅ Admin user created successfully');

    // 2. Seed Courses
    console.log('📚 Creating courses...');
    const courses = [
      {
        title: 'Science - Class 10th',
        description: 'Comprehensive Science course covering Physics, Chemistry, and Biology for Class 10th students.',
        instructor: 'Adfar Rasheed',
        duration: '6 months',
        price: 2500,
        level: 'Intermediate',
        category: 'Science',
        mode: 'Online',
        image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=400',
        hasCustomCurriculum: true,
        enrollmentCount: 45,
        maxEnrollments: 50
      },
      {
        title: 'Mathematics - Class 10th',
        description: 'Complete Mathematics course for Class 10th covering Algebra, Geometry, and Trigonometry.',
        instructor: 'Mustansir Nisar',
        duration: '6 months',
        price: 2000,
        level: 'Intermediate',
        category: 'Mathematics',
        mode: 'Online',
        image: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=400',
        hasCustomCurriculum: true,
        enrollmentCount: 38,
        maxEnrollments: 50
      },
      {
        title: 'Web Development Fundamentals',
        description: 'Learn HTML, CSS, JavaScript, and responsive design. Build real projects.',
        instructor: 'Shahid ul Islam',
        duration: '4 months',
        price: 3500,
        level: 'Beginner',
        category: 'Web Development',
        mode: 'Online',
        image: 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=400',
        hasCustomCurriculum: true,
        enrollmentCount: 32,
        maxEnrollments: 40
      },
      {
        title: 'React Masterclass',
        description: 'Advanced React course covering hooks, context, and state management.',
        instructor: 'Adfar Rasheed',
        duration: '3 months',
        price: 4000,
        level: 'Advanced',
        category: 'Web Development',
        mode: 'Online',
        image: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=400',
        hasCustomCurriculum: true,
        enrollmentCount: 28,
        maxEnrollments: 35
      },
      {
        title: 'Data Science Basics',
        description: 'Introduction to data science, statistics, and Python programming.',
        instructor: 'Roohul ul Amin',
        duration: '5 months',
        price: 4500,
        level: 'Intermediate',
        category: 'Data Science',
        mode: 'Hybrid',
        image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400',
        hasCustomCurriculum: true,
        enrollmentCount: 18,
        maxEnrollments: 25
      },
      {
        title: 'Robotics for Beginners',
        description: 'Learn robotics fundamentals and build your own robots.',
        instructor: 'Shahid ul Islam',
        duration: '4 months',
        price: 3800,
        level: 'Beginner',
        category: 'Robotics',
        mode: 'Offline',
        image: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=400',
        hasCustomCurriculum: true,
        enrollmentCount: 22,
        maxEnrollments: 20
      }
    ];

    const savedCourses = await Course.insertMany(courses);
    console.log(`✅ ${savedCourses.length} courses created successfully`);

    // 3. Seed Students
    console.log('👨‍🎓 Creating students...');
    const students = [
      {
        email: 'arjun.malik@student.com',
        password: await bcrypt.hash('student123', saltRounds),
        studentName: 'Arjun Malik',
        phone: '+91-9876543210',
        dateOfBirth: new Date('2005-03-15'),
        address: 'Srinagar, Jammu and Kashmir'
      },
      {
        email: 'sakshi.sharma@student.com',
        password: await bcrypt.hash('student123', saltRounds),
        studentName: 'Sakshi Sharma',
        phone: '+91-9876543211',
        dateOfBirth: new Date('2004-07-22'),
        address: 'Jammu, Jammu and Kashmir'
      },
      {
        email: 'rohit.kumar@student.com',
        password: await bcrypt.hash('student123', saltRounds),
        studentName: 'Rohit Kumar',
        phone: '+91-9876543212',
        dateOfBirth: new Date('2005-11-08'),
        address: 'Anantnag, Jammu and Kashmir'
      },
      {
        email: 'demo.student@student.com',
        password: await bcrypt.hash('demo123', saltRounds),
        studentName: 'Demo Student',
        phone: '+91-9876543213',
        dateOfBirth: new Date('2005-01-01'),
        address: 'Kashmir, Jammu and Kashmir'
      }
    ];

    const savedStudents = await Student.insertMany(students);
    console.log(`✅ ${savedStudents.length} students created successfully`);

    // 4. Seed Science Course Curriculum
    console.log('📖 Creating curriculum for Science course...');
    const scienceCourse = savedCourses[0];

    const scienceCurriculum = new Curriculum({
      courseId: scienceCourse._id,
      modules: [
        {
          title: 'Physics Fundamentals',
          description: 'Basic concepts of Physics including motion, force, and energy',
          order: 1,
          lectures: [
            {
              title: 'Introduction to Motion',
              description: 'Understanding motion, speed, velocity, and acceleration',
              duration: 45,
              videoUrl: 'https://www.youtube.com/watch?v=sample1',
              order: 1
            },
            {
              title: 'Laws of Motion',
              description: 'Newton\'s three laws of motion with practical examples',
              duration: 50,
              videoUrl: 'https://www.youtube.com/watch?v=sample2',
              order: 2
            }
          ]
        },
        {
          title: 'Chemistry Basics',
          description: 'Introduction to chemical reactions and periodic table',
          order: 2,
          lectures: [
            {
              title: 'Atomic Structure',
              description: 'Understanding atoms, protons, neutrons, and electrons',
              duration: 40,
              videoUrl: 'https://www.youtube.com/watch?v=sample3',
              order: 1
            },
            {
              title: 'Chemical Bonding',
              description: 'Types of chemical bonds and their properties',
              duration: 45,
              videoUrl: 'https://www.youtube.com/watch?v=sample4',
              order: 2
            }
          ]
        }
      ]
    });

    await scienceCurriculum.save();

    // Create assessments for Science course
    const scienceAssessments = [
      {
        courseId: scienceCourse._id,
        title: 'Physics Motion Quiz',
        description: 'Test your understanding of motion and Newton\'s laws',
        type: 'quiz',
        timeLimit: 30,
        totalPoints: 15,
        passingScore: 9,
        questions: [
          {
            question: 'What is the SI unit of acceleration?',
            type: 'multiple-choice',
            options: [
              { text: 'm/s²', isCorrect: true },
              { text: 'm/s', isCorrect: false },
              { text: 'km/h', isCorrect: false },
              { text: 'm²/s', isCorrect: false }
            ],
            points: 5
          },
          {
            question: 'Newton\'s first law is also known as the law of:',
            type: 'multiple-choice',
            options: [
              { text: 'Action and Reaction', isCorrect: false },
              { text: 'Inertia', isCorrect: true },
              { text: 'Acceleration', isCorrect: false },
              { text: 'Momentum', isCorrect: false }
            ],
            points: 5
          },
          {
            question: 'State Newton\'s second law of motion.',
            type: 'short-answer',
            correctAnswer: 'The acceleration of an object is directly proportional to the net force acting on it and inversely proportional to its mass.',
            points: 5
          }
        ]
      }
    ];

    await Assessment.insertMany(scienceAssessments);
    console.log('✅ Science course curriculum and assessments created');

    // 5. Seed Enrollments
    console.log('📝 Creating student enrollments...');
    const enrollments = [
      {
        studentId: savedStudents[0]._id,
        courseId: savedCourses[0]._id,
        status: 'approved',
        enrollmentDate: new Date('2024-01-15'),
        paymentReceived: true,
        feesPaid: 2500,
        overallProgress: 35
      },
      {
        studentId: savedStudents[1]._id,
        courseId: savedCourses[1]._id,
        status: 'approved',
        enrollmentDate: new Date('2024-01-20'),
        paymentReceived: true,
        feesPaid: 2000,
        overallProgress: 68
      },
      {
        studentId: savedStudents[2]._id,
        courseId: savedCourses[2]._id,
        status: 'approved',
        enrollmentDate: new Date('2024-02-01'),
        paymentReceived: true,
        feesPaid: 3500,
        overallProgress: 22
      },
      {
        studentId: savedStudents[3]._id,
        courseId: savedCourses[0]._id,
        status: 'pending',
        enrollmentDate: new Date(),
        paymentReceived: false,
        feesPaid: 0,
        overallProgress: 0
      }
    ];

    await Enrollment.insertMany(enrollments);
    console.log(`✅ ${enrollments.length} enrollments created`);

    // 6. Seed Demo Requests
    console.log('🎥 Creating demo requests...');
    const demoRequests = [
      {
        name: 'Priya Gupta',
        email: 'priya.gupta@example.com',
        phone: '+91-9876543220',
        course: 'web-development',
        preferredTime: 'evening',
        message: 'I am interested in learning web development and would like to see a demo.',
        status: 'pending',
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        name: 'Rajesh Sharma',
        email: 'rajesh.sharma@example.com',
        phone: '+91-9876543221',
        course: 'react-masterclass',
        preferredTime: 'morning',
        message: 'I have basic JavaScript knowledge and want to learn React.',
        status: 'scheduled',
        scheduledDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
      },
      {
        name: 'Anita Devi',
        email: 'anita.devi@example.com',
        phone: '+91-9876543222',
        course: 'science-class-10',
        preferredTime: 'afternoon',
        message: 'My daughter needs help with Class 10th Science.',
        status: 'completed',
        scheduledDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        notes: 'Successful demo completed. Student enrolled in Science course.'
      }
    ];

    await DemoRequest.insertMany(demoRequests);
    console.log(`✅ ${demoRequests.length} demo requests created`);

    console.log('\n🎉 ESSENTIAL DATA SEEDED SUCCESSFULLY! 🎉');
    console.log('\n📊 Summary:');
    console.log(`👨‍💼 Admins: 1`);
    console.log(`📚 Courses: ${savedCourses.length}`);
    console.log(`👨‍🎓 Students: ${savedStudents.length}`);
    console.log(`📝 Enrollments: ${enrollments.length}`);
    console.log(`📖 Curriculum: 1 (Science course)`);
    console.log(`✅ Assessments: 1 (Science quiz)`);
    console.log(`🎥 Demo Requests: ${demoRequests.length}`);
    
    console.log('\n🔑 Login Credentials:');
    console.log('👨‍💼 Admin: username: admin, password: admin123');
    console.log('👨‍🎓 Demo Student: email: demo.student@student.com, password: demo123');
    console.log('👨‍🎓 Arjun (Science): email: arjun.malik@student.com, password: student123');
    console.log('👨‍🎓 Sakshi (Math): email: sakshi.sharma@student.com, password: student123');
    console.log('👨‍🎓 Rohit (Web Dev): email: rohit.kumar@student.com, password: student123');
    
  } catch (error) {
    console.error('❌ Error seeding data:', error);
  }
};

const main = async () => {
  await connectDB();
  await seedEssentialData();
  await mongoose.connection.close();
  console.log('\n✅ Database connection closed. Essential seeding complete!');
  process.exit(0);
};

main().catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});