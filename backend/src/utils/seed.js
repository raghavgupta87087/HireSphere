require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { connectDB, disconnectDB } = require('../config/db');
const { getUploadRoot } = require('../middleware/upload');
const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const InterviewFeedback = require('../models/InterviewFeedback');
const Notification = require('../models/Notification');

const ensureSampleResumePdf = () => {
  const resumesDir = path.join(getUploadRoot(), 'resumes');
  if (!fs.existsSync(resumesDir)) {
    fs.mkdirSync(resumesDir, { recursive: true });
  }
  const samplePath = path.join(resumesDir, 'sample-resume.pdf');
  if (!fs.existsSync(samplePath)) {
    const pdfBytes = Buffer.from(
      '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n190\n%%EOF'
    );
    fs.writeFileSync(samplePath, pdfBytes);
  }
};

const seedDatabase = async ({ reset = true } = {}) => {
  if (!reset) {
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) return false;
  }

  ensureSampleResumePdf();

  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      CandidateProfile.deleteMany({}),
      Company.deleteMany({}),
      Job.deleteMany({}),
      Application.deleteMany({}),
      Interview.deleteMany({}),
      InterviewFeedback.deleteMany({}),
      Notification.deleteMany({}),
    ]);
  }

  const admin = await User.create({
    name: 'Platform Admin',
    email: 'admin@hiresphere.io',
    password: 'Password123!',
    role: 'admin',
  });

  const recruiter1 = await User.create({
    name: 'Elena Vance',
    email: 'recruiter@novatech.io',
    password: 'Password123!',
    role: 'recruiter',
  });

  const recruiter2 = await User.create({
    name: 'Marcus Chen',
    email: 'hiring@cloudpulse.io',
    password: 'Password123!',
    role: 'recruiter',
  });

  const candidate1 = await User.create({
    name: 'Aarav Sharma',
    email: 'candidate@hiresphere.io',
    password: 'Password123!',
    role: 'candidate',
  });

  const candidate2 = await User.create({
    name: 'Maya Patel',
    email: 'maya@example.com',
    password: 'Password123!',
    role: 'candidate',
  });

  await CandidateProfile.create({
    user: candidate1._id,
    headline: 'Full-Stack MERN Engineer | React & Node.js',
    phone: '+1-555-0142',
    location: 'Bengaluru, India',
    summary:
      'Software engineer with 3 years of experience building scalable REST APIs, real-time dashboards, and cloud-native web apps.',
    skills: ['JavaScript', 'TypeScript', 'React', 'Redux', 'Node.js', 'Express', 'MongoDB', 'Docker'],
    totalExperienceYears: 3,
    education: [
      {
        institution: 'National Institute of Technology',
        degree: 'B.Tech',
        fieldOfStudy: 'Computer Science',
        startDate: '2019',
        endDate: '2023',
        grade: '8.9 CGPA',
      },
    ],
    experience: [
      {
        company: 'FinStack Labs',
        title: 'Software Engineer',
        location: 'Bengaluru',
        startDate: '2023-07',
        current: true,
        description: 'Built payment reconciliation microservices and React analytics consoles.',
      },
    ],
    projects: [
      {
        title: 'Realtime TaskFlow',
        description: 'Collaborative kanban board using React, Node.js, and Socket.IO',
        techStack: ['React', 'Node.js', 'Socket.IO', 'MongoDB'],
        repoUrl: 'https://github.com/example/taskflow',
      },
    ],
    socialLinks: {
      linkedin: 'https://linkedin.com/in/aaravsharma',
      github: 'https://github.com/aaravsharma',
    },
    resume: {
      url: '/uploads/resumes/sample-resume.pdf',
      originalName: 'Aarav_Sharma_Resume.pdf',
      fileName: 'sample-resume.pdf',
      mimeType: 'application/pdf',
      size: 145000,
      uploadedAt: new Date(),
    },
  });

  await CandidateProfile.create({
    user: candidate2._id,
    headline: 'Frontend Specialist & UI Engineer',
    location: 'Remote',
    summary: 'Crafting accessible design systems and high-performance React applications.',
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'Next.js', 'GraphQL'],
    totalExperienceYears: 4,
  });

  const novaTech = await Company.create({
    name: 'NovaTech Systems',
    industry: 'Cloud & Enterprise SaaS',
    location: 'San Francisco, CA',
    website: 'https://novatech.example.com',
    size: '201-500',
    description:
      'NovaTech builds developer infrastructure and AI-assisted observability platforms for modern engineering teams.',
    owner: recruiter1._id,
    recruiters: [recruiter1._id],
    verificationStatus: 'approved',
    verifiedBy: admin._id,
    verifiedAt: new Date(),
  });

  const cloudPulse = await Company.create({
    name: 'CloudPulse AI',
    industry: 'Artificial Intelligence',
    location: 'New York, NY',
    website: 'https://cloudpulse.example.com',
    size: '51-200',
    description: 'Real-time ML telemetry and workflow automation.',
    owner: recruiter2._id,
    recruiters: [recruiter2._id],
    verificationStatus: 'pending',
  });

  const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const job1 = await Job.create({
    title: 'Senior Full-Stack Engineer (MERN)',
    description:
      'Lead development of core ATS & analytics workflows using React, Redux Toolkit, Node.js, and MongoDB.',
    responsibilities: [
      'Architect scalable RESTful APIs and aggregation pipelines',
      'Build responsive, accessible React dashboards',
      'Mentor junior engineers and conduct code reviews',
    ],
    qualifications: [
      '3+ years production experience with Node.js and React',
      'Strong MongoDB schema design and indexing knowledge',
    ],
    jobType: 'full-time',
    workMode: 'hybrid',
    location: 'San Francisco, CA',
    experienceLevel: 'senior',
    minExperienceYears: 3,
    maxExperienceYears: 7,
    salaryRange: { min: 130000, max: 165000, currency: 'USD', period: 'yearly' },
    requiredSkills: ['React', 'Node.js', 'MongoDB', 'Express', 'Redux', 'TypeScript', 'AWS'],
    deadline: futureDate,
    vacancyCount: 2,
    status: 'open',
    moderationStatus: 'approved',
    company: novaTech._id,
    postedBy: recruiter1._id,
    applicantCount: 1,
  });

  await Job.create({
    title: 'Frontend React Engineer',
    description:
      'Own our component library, design system, and interactive telemetry visualizations.',
    responsibilities: [
      'Implement reusable UI components and custom hooks',
      'Optimize bundle size and rendering performance',
    ],
    qualifications: ['2+ years with React and TypeScript'],
    jobType: 'remote',
    workMode: 'remote',
    location: 'Remote',
    experienceLevel: 'mid',
    minExperienceYears: 2,
    maxExperienceYears: 5,
    salaryRange: { min: 95000, max: 125000, currency: 'USD', period: 'yearly' },
    requiredSkills: ['React', 'TypeScript', 'Tailwind CSS', 'JavaScript', 'Redux'],
    deadline: futureDate,
    vacancyCount: 3,
    status: 'open',
    moderationStatus: 'approved',
    company: novaTech._id,
    postedBy: recruiter1._id,
  });

  await Job.create({
    title: 'Backend Platform Intern',
    description: 'Join our backend team to build API integrations and automated tests.',
    jobType: 'internship',
    workMode: 'onsite',
    location: 'New York, NY',
    experienceLevel: 'entry',
    minExperienceYears: 0,
    maxExperienceYears: 1,
    salaryRange: { min: 35, max: 45, currency: 'USD', period: 'hourly' },
    requiredSkills: ['Node.js', 'JavaScript', 'MongoDB', 'Git'],
    deadline: futureDate,
    vacancyCount: 2,
    status: 'open',
    moderationStatus: 'approved',
    company: cloudPulse._id,
    postedBy: recruiter2._id,
  });

  const app1 = await Application.create({
    job: job1._id,
    candidate: candidate1._id,
    company: novaTech._id,
    resumeUrl: '/uploads/resumes/sample-resume.pdf',
    resumeName: 'Aarav_Sharma_Resume.pdf',
    coverLetter: 'Excited to bring my MERN architecture experience to NovaTech Systems.',
    status: 'Interview Scheduled',
    statusHistory: [
      { status: 'Applied', changedBy: candidate1._id, note: 'Application submitted' },
      { status: 'Shortlisted', changedBy: recruiter1._id, note: 'Strong MERN match' },
      { status: 'Interview Scheduled', changedBy: recruiter1._id, note: 'Round 1 scheduled' },
    ],
    recruiterNotes: [
      { author: recruiter1._id, text: 'Solid portfolio and strong React/MongoDB background.' },
    ],
  });

  const interviewDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  const iv1 = await Interview.create({
    application: app1._id,
    job: job1._id,
    candidate: candidate1._id,
    recruiter: recruiter1._id,
    company: novaTech._id,
    roundNumber: 1,
    roundTitle: 'Technical Architecture Round',
    scheduledAt: interviewDate,
    durationMinutes: 60,
    interviewType: 'video',
    meetingLinkOrLocation: 'https://meet.jit.si/hiresphere-novatech-r1',
    interviewers: [{ name: 'Elena Vance', email: 'recruiter@novatech.io', role: 'Engineering Lead' }],
    notes: 'Focus on MongoDB indexing, REST API design, and React state patterns.',
    status: 'scheduled',
  });

  await InterviewFeedback.create({
    interview: iv1._id,
    application: app1._id,
    reviewer: recruiter1._id,
    interviewerName: 'Elena Vance',
    scores: {
      technicalKnowledge: 27,
      problemSolving: 22,
      communication: 18,
      practicalSkills: 13,
      confidenceApproach: 9,
    },
    recommendation: 'strong_hire',
    remarks: 'Great system design clarity and clean MongoDB schema instincts.',
    isFinalDecision: false,
  });

  await Notification.create({
    recipient: candidate1._id,
    type: 'interview_scheduled',
    title: 'Interview Scheduled',
    message: `Technical Architecture Round for Senior Full-Stack Engineer (MERN) at NovaTech Systems is scheduled.`,
    link: '/candidate/interviews',
  });

  return true;
};

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase({ reset: true });
      console.log('Seed completed successfully!');
      await disconnectDB();
    } catch (err) {
      console.error('Seed error:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };
