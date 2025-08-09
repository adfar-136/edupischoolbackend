const mongoose = require('mongoose');
const Course = require('../models/Course');
const Admin = require('../models/Admin');
require('dotenv').config();

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected for seeding...');
  } catch (error) {
    console.error('Database connection error:', error.message);
    process.exit(1);
  }
};

const sampleCourses = [
  {
    title: "Advanced Mathematics for Kashmir Students",
    category: "Mathematics",
    description: "Comprehensive mathematics course covering algebra, calculus, and statistics with practical applications relevant to Kashmir's development needs.",
    duration: "4 weeks",
    mode: "Hybrid",
    curriculum: [
      { week: 1, title: "Algebra Fundamentals", topics: ["Linear equations", "Quadratic equations", "Mathematical modeling"] },
      { week: 2, title: "Calculus Basics", topics: ["Derivatives", "Integration", "Real-world applications"] },
      { week: 3, title: "Statistics & Probability", topics: ["Data analysis", "Probability theory", "Statistical inference"] },
      { week: 4, title: "Applied Mathematics", topics: ["Mathematical modeling", "Problem solving", "Project work"] }
    ],
    instructor: "Dr. Rahul Sharma",
    image: "https://images.pexels.com/photos/6256297/pexels-photo-6256297.jpeg?auto=compress&cs=tinysrgb&w=500",
    price: 2999,
    level: "Intermediate"
  },
  {
    title: "Science Exploration: Kashmir's Natural Wonders",
    category: "Science",
    description: "Discover the scientific principles behind Kashmir's unique ecosystem, from Dal Lake's ecology to the physics of snowfall in the mountains.",
    duration: "4 weeks",
    mode: "Online",
    curriculum: [
      { week: 1, title: "Environmental Science", topics: ["Kashmir's ecosystem", "Climate patterns", "Biodiversity studies"] },
      { week: 2, title: "Physics in Nature", topics: ["Weather phenomena", "Optics in lakes", "Mountain physics"] },
      { week: 3, title: "Chemistry of Life", topics: ["Water chemistry", "Soil science", "Plant biochemistry"] },
      { week: 4, title: "Research Project", topics: ["Field studies", "Data collection", "Scientific reporting"] }
    ],
    instructor: "Prof. Priya Devi",
    image: "https://images.pexels.com/photos/2280571/pexels-photo-2280571.jpeg?auto=compress&cs=tinysrgb&w=500",
    price: 2499,
    level: "Beginner"
  },
  {
    title: "Web Development: Building Digital Kashmir",
    category: "Web Development",
    description: "Learn modern web development while creating projects that showcase Kashmir's beauty and promote local businesses and tourism.",
    duration: "4 weeks",
    mode: "Online",
    curriculum: [
      { week: 1, title: "HTML & CSS Foundations", topics: ["Semantic HTML", "CSS Grid & Flexbox", "Responsive design"] },
      { week: 2, title: "JavaScript Essentials", topics: ["DOM manipulation", "Event handling", "API integration"] },
      { week: 3, title: "React Development", topics: ["Components", "State management", "Modern React patterns"] },
      { week: 4, title: "Full Stack Project", topics: ["Backend basics", "Database integration", "Deployment"] }
    ],
    instructor: "Arjun Singh",
    image: "https://images.pexels.com/photos/1181675/pexels-photo-1181675.jpeg?auto=compress&cs=tinysrgb&w=500",
    price: 3999,
    level: "Intermediate"
  },
  {
    title: "Data Science for Kashmir Development",
    category: "Data Science",
    description: "Use data science techniques to analyze and solve real challenges in Kashmir, from tourism patterns to agricultural optimization.",
    duration: "4 weeks",
    mode: "Hybrid",
    curriculum: [
      { week: 1, title: "Python & Data Fundamentals", topics: ["Python basics", "Pandas & NumPy", "Data cleaning"] },
      { week: 2, title: "Data Visualization", topics: ["Matplotlib", "Seaborn", "Interactive plots"] },
      { week: 3, title: "Machine Learning Basics", topics: ["Supervised learning", "Model evaluation", "Prediction models"] },
      { week: 4, title: "Kashmir Data Project", topics: ["Real dataset analysis", "Insights generation", "Presentation"] }
    ],
    instructor: "Dr. Meera Koul",
    image: "https://images.pexels.com/photos/590022/pexels-photo-590022.jpeg?auto=compress&cs=tinysrgb&w=500",
    price: 4499,
    level: "Advanced"
  },
  {
    title: "Robotics: Innovation for Kashmir's Future",
    category: "Robotics",
    description: "Explore robotics engineering with projects designed to solve practical problems in Kashmir's agriculture, tourism, and daily life.",
    duration: "4 weeks",
    mode: "Offline",
    curriculum: [
      { week: 1, title: "Robotics Fundamentals", topics: ["Basic electronics", "Sensors & actuators", "Programming basics"] },
      { week: 2, title: "Arduino & Microcontrollers", topics: ["Circuit design", "Programming microcontrollers", "Sensor integration"] },
      { week: 3, title: "Advanced Robotics", topics: ["Motor control", "Autonomous navigation", "IoT integration"] },
      { week: 4, title: "Final Robot Project", topics: ["Project planning", "Assembly & testing", "Demonstration"] }
    ],
    instructor: "Eng. Rajesh Kumar",
    image: "https://images.pexels.com/photos/8386440/pexels-photo-8386440.jpeg?auto=compress&cs=tinysrgb&w=500",
    price: 5999,
    level: "Intermediate"
  },
  {
    title: "Machine Learning: AI for Kashmir's Growth",
    category: "Machine Learning",
    description: "Master machine learning algorithms and create AI solutions for Kashmir's unique challenges in agriculture, healthcare, and education.",
    duration: "4 weeks",
    mode: "Online",
    curriculum: [
      { week: 1, title: "ML Foundations", topics: ["Mathematical foundations", "Python for ML", "Data preprocessing"] },
      { week: 2, title: "Supervised Learning", topics: ["Linear regression", "Classification", "Model validation"] },
      { week: 3, title: "Advanced Algorithms", topics: ["Decision trees", "Neural networks", "Ensemble methods"] },
      { week: 4, title: "AI Project", topics: ["Problem identification", "Model development", "Deployment strategies"] }
    ],
    instructor: "Dr. Ananya Pandita",
    image: "https://images.pexels.com/photos/8386434/pexels-photo-8386434.jpeg?auto=compress&cs=tinysrgb&w=500",
    price: 6999,
    level: "Advanced"
  }
];

const seedData = async () => {
  try {
    // Clear existing data
    await Course.deleteMany({});
    await Admin.deleteMany({});

    // Insert courses
    const courses = await Course.insertMany(sampleCourses);
    console.log(`✅ Inserted ${courses.length} courses`);

    // Create admin user
    const admin = new Admin({
      username: 'admin',
      email: 'admin@edupi.com',
      password: 'admin123'
    });
    await admin.save();
    console.log('✅ Created admin user - Username: admin, Password: admin123');

    console.log('🌟 Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

connectDB().then(seedData);