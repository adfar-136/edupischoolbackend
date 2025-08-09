const mongoose = require('mongoose');
const Forum = require('./models/Forum');
const Topic = require('./models/Topic');
const Reply = require('./models/Reply');
const Admin = require('./models/Admin');
const Student = require('./models/Student');
const Course = require('./models/Course');

async function seedForums() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/edupischool');
    console.log('Connected to MongoDB for forum seeding');

    // Get admin and student for seeding
    const admin = await Admin.findOne({ username: 'admin' });
    const student = await Student.findOne({ email: 'student@edupi.com' });
    const scienceCourse = await Course.findOne({ title: 'Science - Class 10th' });

    if (!admin || !student) {
      console.log('Admin or student not found. Please run the main seeding first.');
      return;
    }

    // Clear existing forum data
    await Reply.deleteMany({});
    await Topic.deleteMany({});
    await Forum.deleteMany({});
    console.log('Cleared existing forum data');

    // Create forums
    const forums = [
      {
        name: 'General Discussion',
        description: 'General topics and discussions for all students and teachers',
        category: 'general',
        createdBy: admin._id,
        createdByModel: 'Admin'
      },
      {
        name: 'Academic Help',
        description: 'Get help with your studies, homework, and academic questions',
        category: 'academics',
        createdBy: admin._id,
        createdByModel: 'Admin'
      },
      {
        name: 'Technical Support',
        description: 'Technical issues, platform questions, and IT support',
        category: 'technical',
        createdBy: admin._id,
        createdByModel: 'Admin'
      },
      {
        name: 'Announcements',
        description: 'Important announcements from the school administration',
        category: 'announcements',
        createdBy: admin._id,
        createdByModel: 'Admin'
      }
    ];

    if (scienceCourse) {
      forums.push({
        name: 'Science - Class 10th Discussion',
        description: 'Discussion forum specifically for Science Class 10th students',
        category: 'course-specific',
        courseId: scienceCourse._id,
        createdBy: admin._id,
        createdByModel: 'Admin'
      });
    }

    const createdForums = await Forum.insertMany(forums);
    console.log(`✅ Created ${createdForums.length} forums`);

    // Create sample topics
    const topics = [
      {
        title: 'Welcome to Edupi School Forums!',
        content: 'Welcome everyone to our new discussion forums! This is a place where students and teachers can connect, share knowledge, and help each other learn. Please read the community guidelines and be respectful to all members.',
        forumId: createdForums[0]._id, // General Discussion
        authorId: admin._id,
        authorModel: 'Admin',
        isPinned: true,
        tags: ['welcome', 'guidelines'],
        lastReplyBy: {
          authorId: admin._id,
          authorModel: 'Admin',
          authorName: admin.username
        }
      },
      {
        title: 'How to get help with homework?',
        content: 'I\'m struggling with my math homework. Can someone guide me on how to approach word problems? Any tips or techniques would be really helpful!',
        forumId: createdForums[1]._id, // Academic Help
        authorId: student._id,
        authorModel: 'Student',
        tags: ['homework', 'math', 'help'],
        lastReplyBy: {
          authorId: student._id,
          authorModel: 'Student',
          authorName: student.studentName
        }
      },
      {
        title: 'Video not playing in course content',
        content: 'I\'m having trouble playing the lecture videos in the Science course. The video player shows a loading icon but never starts. Has anyone else experienced this issue?',
        forumId: createdForums[2]._id, // Technical Support
        authorId: student._id,
        authorModel: 'Student',
        tags: ['video', 'technical-issue', 'course'],
        lastReplyBy: {
          authorId: student._id,
          authorModel: 'Student',
          authorName: student.studentName
        }
      },
      {
        title: 'New Course: Advanced Mathematics',
        content: 'We are excited to announce a new course: Advanced Mathematics for 11th and 12th grade students. The course will cover calculus, trigonometry, and statistics. Registration starts next week!',
        forumId: createdForums[3]._id, // Announcements
        authorId: admin._id,
        authorModel: 'Admin',
        isPinned: true,
        tags: ['announcement', 'new-course', 'mathematics'],
        lastReplyBy: {
          authorId: admin._id,
          authorModel: 'Admin',
          authorName: admin.username
        }
      }
    ];

    if (scienceCourse) {
      topics.push({
        title: 'Light Reflection - Discussion',
        content: 'Let\'s discuss the concepts we learned in the Light Reflection and Refraction module. What was the most interesting part for you? Any questions about the practical applications?',
        forumId: createdForums[4]._id, // Science Course Forum
        authorId: admin._id,
        authorModel: 'Admin',
        tags: ['physics', 'light', 'reflection'],
        lastReplyBy: {
          authorId: admin._id,
          authorModel: 'Admin',
          authorName: admin.username
        }
      });
    }

    const createdTopics = await Topic.insertMany(topics);
    console.log(`✅ Created ${createdTopics.length} topics`);

    // Create sample replies
    const replies = [
      {
        content: 'Thank you for the warm welcome! I\'m excited to be part of this learning community. Looking forward to engaging discussions and helping each other succeed.',
        topicId: createdTopics[0]._id,
        authorId: student._id,
        authorModel: 'Student'
      },
      {
        content: 'For word problems, I recommend:\n1. Read the problem carefully twice\n2. Identify what you\'re looking for\n3. List the given information\n4. Set up equations\n5. Solve step by step\n\nWould you like to share a specific problem you\'re stuck on?',
        topicId: createdTopics[1]._id,
        authorId: admin._id,
        authorModel: 'Admin'
      },
      {
        content: 'Thanks for the tip! Here\'s a problem I\'m working on: "A train travels 240 km in 3 hours. If it increases its speed by 20 km/h, how long will it take to travel the same distance?" Can you help me set this up?',
        topicId: createdTopics[1]._id,
        authorId: student._id,
        authorModel: 'Student'
      },
      {
        content: 'I had the same issue yesterday! Try clearing your browser cache and cookies. Also, make sure you have a stable internet connection. If the problem persists, you can download the videos for offline viewing.',
        topicId: createdTopics[2]._id,
        authorId: admin._id,
        authorModel: 'Admin'
      },
      {
        content: 'This is great news! Will there be any prerequisites for the Advanced Mathematics course? I\'m currently in 10th grade but very interested in getting ahead.',
        topicId: createdTopics[3]._id,
        authorId: student._id,
        authorModel: 'Student'
      }
    ];

    if (scienceCourse) {
      replies.push({
        content: 'I found the concept of total internal reflection fascinating! The explanation of how optical fibers work using this principle was mind-blowing. Can we explore more real-world applications?',
        topicId: createdTopics[4]._id,
        authorId: student._id,
        authorModel: 'Student'
      });
    }

    const createdReplies = await Reply.insertMany(replies);
    console.log(`✅ Created ${createdReplies.length} replies`);

    // Update forum and topic statistics
    for (const forum of createdForums) {
      const topicsCount = await Topic.countDocuments({ forumId: forum._id });
      const repliesCount = await Reply.countDocuments({ 
        topicId: { $in: await Topic.find({ forumId: forum._id }).distinct('_id') }
      });
      
      await Forum.findByIdAndUpdate(forum._id, {
        topicsCount,
        repliesCount,
        lastActivity: new Date()
      });
    }

    for (const topic of createdTopics) {
      const repliesCount = await Reply.countDocuments({ topicId: topic._id });
      const lastReply = await Reply.findOne({ topicId: topic._id }).sort({ createdAt: -1 });
      
      const updateData = {
        repliesCount,
        viewsCount: Math.floor(Math.random() * 50) + 10 // Random views for demo
      };

      if (lastReply) {
        updateData.lastReplyAt = lastReply.createdAt;
        const author = lastReply.authorModel === 'Admin' 
          ? await Admin.findById(lastReply.authorId)
          : await Student.findById(lastReply.authorId);
        
        updateData.lastReplyBy = {
          authorId: lastReply.authorId,
          authorModel: lastReply.authorModel,
          authorName: author ? (author.username || author.studentName) : 'Unknown'
        };
      }

      await Topic.findByIdAndUpdate(topic._id, updateData);
    }

    console.log('✅ Updated forum and topic statistics');

    console.log('\n🎉 Forum seeding completed successfully!');
    console.log('📊 Summary:');
    console.log(`Forums: ${createdForums.length}`);
    console.log(`Topics: ${createdTopics.length}`);
    console.log(`Replies: ${createdReplies.length}`);
    console.log('\n✨ You can now test the forum features:');
    console.log('1. Browse forums and topics');
    console.log('2. Create new topics and replies');
    console.log('3. Like replies and engage with content');
    console.log('4. Test moderation features (admin)');

    mongoose.connection.close();
  } catch (error) {
    console.error('Error seeding forums:', error);
    mongoose.connection.close();
  }
}

// Check if this script is being run directly
if (require.main === module) {
  seedForums();
}

module.exports = seedForums;