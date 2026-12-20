require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Project = require('../models/Project');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const Settings = require('../models/Settings');
const { runScanForProject } = require('../services/plagiarismService');

const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@itstime.edu';
const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
const adminName = process.env.SEED_ADMIN_NAME || 'Dr. Aarav Sharma';
const studentDefaultPass = process.env.SEED_STUDENT_PASSWORD || 'Student@12345';

const seedStudents = [
  {
    fullName: 'Ananya Verma',
    usn: '1CS22CS014',
    email: 'ananya.verma@itstime.edu',
    department: 'Computer Science & Engineering',
    course: 'B.E.',
    semester: 8,
    academicYear: '2025-26',
    phone: '+91 98450 11223',
    bio: 'Final-year CSE student focusing on distributed systems and applied NLP.',
  },
  {
    fullName: 'Rohan Kulkarni',
    usn: '1CS22AI027',
    email: 'rohan.kulkarni@itstime.edu',
    department: 'Artificial Intelligence & ML',
    course: 'B.E.',
    semester: 8,
    academicYear: '2025-26',
    phone: '+91 98450 22334',
    bio: 'ML enthusiast researching computer vision for smart agriculture.',
  },
  {
    fullName: 'Meera Nair',
    usn: '1CS22EC041',
    email: 'meera.nair@itstime.edu',
    department: 'Electronics & Communication',
    course: 'B.E.',
    semester: 7,
    academicYear: '2024-25',
    phone: '+91 98450 33445',
    bio: 'IoT engineer building low-power environmental sensor meshes.',
  },
  {
    fullName: 'Kabir Deshmukh',
    usn: '1CS22IS009',
    email: 'kabir.deshmukh@itstime.edu',
    department: 'Information Science & Engineering',
    course: 'B.E.',
    semester: 8,
    academicYear: '2025-26',
    phone: '+91 98450 44556',
    bio: 'Full-stack developer passionate about cybersecurity and verifiable credentials.',
  },
  {
    fullName: 'Priya Menon',
    usn: '1CS23DS018',
    email: 'priya.menon@itstime.edu',
    department: 'Data Science',
    course: 'B.Tech.',
    semester: 6,
    academicYear: '2024-25',
    phone: '+91 98450 55667',
    bio: 'Data analytics researcher working on urban transit forecasting.',
  },
  {
    fullName: 'Siddharth Rao',
    usn: '1CS21ME052',
    email: 'siddharth.rao@itstime.edu',
    department: 'Mechanical Engineering',
    course: 'B.E.',
    semester: 8,
    academicYear: '2023-24',
    phone: '+91 98450 66778',
    bio: 'Robotics builder specializing in autonomous campus delivery drones.',
  },
];

const seedProjectsData = [
  {
    studentEmail: 'ananya.verma@itstime.edu',
    title: 'Blockchain-Backed Academic Credential Verification Portal',
    abstract:
      'A decentralized credential issuance and verification platform enabling universities to anchor tamper-proof degree certificates and transcripts on Ethereum-compatible smart contracts while allowing employers to verify authenticity instantly via QR codes.',
    keywords: ['blockchain', 'credentials', 'smart contracts', 'verification', 'ethereum'],
    department: 'Computer Science & Engineering',
    academicYear: '2025-26',
    semester: 8,
    category: 'Cybersecurity & Blockchain',
    techStack: ['React', 'Solidity', 'Node.js', 'MongoDB', 'IPFS'],
    supervisorName: 'Prof. Vikram Joshi',
    teamMembers: [
      { name: 'Ananya Verma', usn: '1CS22CS014', role: 'Lead Architect' },
      { name: 'Dev Patel', usn: '1CS22CS031', role: 'Smart Contract Dev' },
    ],
    repoUrl: 'https://github.com/example/credential-chain',
    status: 'approved',
    isFeatured: true,
    viewsCount: 148,
    downloadsCount: 62,
    reviewFeedback: 'Excellent architecture and clear documentation. Approved for featured repository showcase.',
  },
  {
    studentEmail: 'rohan.kulkarni@itstime.edu',
    title: 'Smart Crop Disease Detection Using Convolutional Neural Networks',
    abstract:
      'An edge-deployable deep learning pipeline that detects fungal and viral infections in tomato, rice, and wheat leaves using smartphone photography. Incorporates Grad-CAM heatmaps for explainable diagnostics and offline inference for rural farmers.',
    keywords: ['deep learning', 'cnn', 'crop disease', 'agriculture', 'grad-cam'],
    department: 'Artificial Intelligence & ML',
    academicYear: '2025-26',
    semester: 8,
    category: 'Artificial Intelligence & ML',
    techStack: ['Python', 'TensorFlow', 'Flutter', 'FastAPI'],
    supervisorName: 'Dr. Kavitha Rao',
    teamMembers: [{ name: 'Rohan Kulkarni', usn: '1CS22AI027', role: 'ML Engineer' }],
    repoUrl: 'https://github.com/example/agroscan-cnn',
    status: 'approved',
    isFeatured: true,
    viewsCount: 215,
    downloadsCount: 91,
    reviewFeedback: 'Strong empirical evaluation across 18,000 leaf images. Ready for campus archive.',
  },
  {
    studentEmail: 'meera.nair@itstime.edu',
    title: 'LoRaWAN Smart Campus Air Quality & Noise Telemetry Grid',
    abstract:
      'A solar-powered wireless sensor network distributed across university buildings to monitor PM2.5, CO2, humidity, and ambient decibel levels in real time. Streams telemetry to a centralized cloud dashboard with automated threshold alerts for facility teams.',
    keywords: ['iot', 'lorawan', 'air quality', 'sensors', 'smart campus'],
    department: 'Electronics & Communication',
    academicYear: '2024-25',
    semester: 7,
    category: 'Internet of Things (IoT)',
    techStack: ['ESP32', 'LoRaWAN', 'MQTT', 'React', 'InfluxDB'],
    supervisorName: 'Prof. Sanjay Hegde',
    teamMembers: [
      { name: 'Meera Nair', usn: '1CS22EC041', role: 'Hardware Lead' },
      { name: 'Nikhil Menon', usn: '1CS22EC055', role: 'Cloud Telemetry' },
    ],
    status: 'approved',
    isFeatured: true,
    viewsCount: 112,
    downloadsCount: 44,
    reviewFeedback: 'Well-engineered hardware deployment with sustained campus uptime metrics.',
  },
  {
    studentEmail: 'kabir.deshmukh@itstime.edu',
    title: 'Zero-Trust Campus Microservice API Gateway',
    abstract:
      'A lightweight reverse proxy and policy enforcement gateway implementing mutual TLS, short-lived JWT rotation, adaptive rate limiting, and anomaly scoring to protect university microservices from lateral movement and credential stuffing.',
    keywords: ['zero-trust', 'cybersecurity', 'api gateway', 'jwt', 'rate limiting'],
    department: 'Information Science & Engineering',
    academicYear: '2025-26',
    semester: 8,
    category: 'Cybersecurity & Blockchain',
    techStack: ['Node.js', 'Redis', 'Docker', 'Prometheus'],
    supervisorName: 'Dr. Ramesh Pai',
    status: 'pending',
    viewsCount: 18,
    downloadsCount: 0,
  },
  {
    studentEmail: 'priya.menon@itstime.edu',
    title: 'Urban Metro Ridership Forecasting With Graph Neural Networks',
    abstract:
      'Combines spatio-temporal graph neural networks with weather and holiday calendars to forecast hourly passenger demand across metro stations, improving train headway scheduling and reducing peak congestion.',
    keywords: ['gnn', 'forecasting', 'urban transit', 'data science', 'time series'],
    department: 'Data Science',
    academicYear: '2024-25',
    semester: 6,
    category: 'Data Science & Analytics',
    techStack: ['Python', 'PyTorch Geometric', 'PostgreSQL', 'Streamlit'],
    supervisorName: 'Prof. Sneha Iyer',
    status: 'revision_required',
    reviewFeedback:
      'Promising baseline results. Please add ablation comparisons against ARIMA/LSTM and attach the updated PDF methodology chapter.',
    viewsCount: 34,
    downloadsCount: 5,
  },
  {
    studentEmail: 'siddharth.rao@itstime.edu',
    title: 'Autonomous Solar-Assisted Campus Parcel Rover',
    abstract:
      'A four-wheel differential-drive autonomous rover designed for contactless document and lab-kit delivery between campus departments using LiDAR SLAM navigation and solar trickle charging.',
    keywords: ['robotics', 'ros2', 'lidar', 'slam', 'autonomous rover'],
    department: 'Mechanical Engineering',
    academicYear: '2023-24',
    semester: 8,
    category: 'Robotics & Embedded Systems',
    techStack: ['ROS2', 'C++', 'Python', 'LiDAR', 'Raspberry Pi'],
    supervisorName: 'Dr. Harish Kumar',
    status: 'archived',
    isArchived: true,
    archiveReason: 'Academic year 2023-24 completed cohort archived for permanent preservation.',
    viewsCount: 176,
    downloadsCount: 53,
    reviewFeedback: 'Successfully demonstrated across three campus blocks.',
  },
  {
    studentEmail: 'kabir.deshmukh@itstime.edu',
    title: 'Decentralized Academic Degree Verification & Credential Portal',
    abstract:
      'A blockchain credential issuance and verification platform allowing universities to anchor tamper-proof degree certificates and transcripts using smart contracts so employers can verify degree authenticity instantaneously through QR code scans.',
    keywords: ['blockchain', 'credentials', 'degree verification', 'smart contracts', 'qr'],
    department: 'Information Science & Engineering',
    academicYear: '2025-26',
    semester: 8,
    category: 'Cybersecurity & Blockchain',
    techStack: ['React', 'Solidity', 'Express', 'MongoDB'],
    supervisorName: 'Dr. Ramesh Pai',
    status: 'pending',
    viewsCount: 4,
    downloadsCount: 0,
  },
  {
    studentEmail: 'priya.menon@itstime.edu',
    title: 'AI Resume Matcher Without Bias Controls',
    abstract:
      'Initial prototype for automated candidate ranking based on keyword overlap across PDF resumes without explainability or fairness auditing mechanisms.',
    keywords: ['nlp', 'resume', 'ranking', 'recruitment'],
    department: 'Data Science',
    academicYear: '2024-25',
    semester: 6,
    category: 'Artificial Intelligence & ML',
    techStack: ['Python', 'Flask', 'Scikit-learn'],
    supervisorName: 'Prof. Sneha Iyer',
    status: 'rejected',
    reviewFeedback:
      'Scope is too narrow and lacks ethical/bias evaluation required for capstone approval. Consider redesigning around fairness-aware ranking.',
    viewsCount: 9,
    downloadsCount: 0,
  },
];

const runSeed = async () => {
  await connectDB();
  await Settings.getGlobal();

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      fullName: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      designation: 'Chief Repository Administrator',
      department: 'Central Academic Archive',
      phone: '+91 80 2678 9001',
      bio: 'Oversees academic project curation, plagiarism governance, and digital archiving.',
      isActive: true,
    });
    console.log(`[Seed] Created Admin: ${adminEmail}`);
  } else {
    console.log(`[Seed] Admin already exists: ${adminEmail}`);
  }

  const studentMap = new Map();
  for (const s of seedStudents) {
    let existing = await User.findOne({ email: s.email });
    if (!existing) {
      existing = await User.create({
        ...s,
        password: studentDefaultPass,
        role: 'student',
        isActive: true,
        createdBy: admin._id,
      });
      console.log(`[Seed] Created Student: ${s.email} (${s.usn})`);
    }
    studentMap.set(s.email, existing);
  }

  const existingProjectCount = await Project.countDocuments();
  if (existingProjectCount === 0) {
    const createdProjects = [];
    for (const p of seedProjectsData) {
      const owner = studentMap.get(p.studentEmail);
      const doc = await Project.create({
        title: p.title,
        abstract: p.abstract,
        keywords: p.keywords,
        department: p.department,
        course: owner.course,
        academicYear: p.academicYear,
        semester: p.semester,
        category: p.category,
        techStack: p.techStack,
        supervisorName: p.supervisorName,
        teamMembers: p.teamMembers || [],
        repoUrl: p.repoUrl || '',
        submittedBy: owner._id,
        status: p.status,
        previousStatus: p.isArchived ? 'approved' : '',
        isFeatured: Boolean(p.isFeatured),
        isArchived: Boolean(p.isArchived),
        archivedAt: p.isArchived ? new Date() : undefined,
        archivedBy: p.isArchived ? admin._id : undefined,
        archiveReason: p.archiveReason || '',
        viewsCount: p.viewsCount || 0,
        downloadsCount: p.downloadsCount || 0,
        wordCount: p.abstract.split(/\s+/).length + p.title.split(/\s+/).length,
        review: p.reviewFeedback
          ? {
              reviewedBy: admin._id,
              reviewerName: admin.fullName,
              reviewedAt: new Date(),
              feedback: p.reviewFeedback,
              decision: p.status === 'archived' ? 'approved' : p.status,
              rubricScores:
                p.status === 'approved' || p.status === 'archived'
                  ? { originality: 9, technicalDepth: 9, documentation: 8, impact: 9 }
                  : { originality: 6, technicalDepth: 6, documentation: 5, impact: 6 },
            }
          : undefined,
        history: [
          {
            action: 'Project Submitted',
            actor: owner._id,
            actorName: owner.fullName,
            actorRole: 'student',
            note: 'Initial project record submitted to Smart Campus Repository.',
            statusFrom: '',
            statusTo: 'pending',
          },
          ...(p.status !== 'pending'
            ? [
                {
                  action: `Status Updated to ${p.status.replace('_', ' ')}`,
                  actor: admin._id,
                  actorName: admin.fullName,
                  actorRole: 'admin',
                  note: p.reviewFeedback || p.archiveReason || 'Reviewed by admin.',
                  statusFrom: 'pending',
                  statusTo: p.status,
                },
              ]
            : []),
        ],
        submittedAt: new Date(Date.now() - Math.floor(Math.random() * 45) * 86400000),
      });
      createdProjects.push(doc);
    }

    // Run real TF-IDF similarity scans across all seeded projects
    for (const proj of createdProjects) {
      await runScanForProject(proj._id);
    }

    await Notification.create([
      {
        recipient: admin._id,
        type: 'plagiarism_alert',
        title: 'Plagiarism Alert Detected',
        message:
          'TF-IDF screening flagged "Decentralized Academic Degree Verification & Credential Portal" for high textual overlap.',
        relatedProject: createdProjects[6]._id,
      },
      {
        recipient: admin._id,
        type: 'submission',
        title: 'Pending Review Queue',
        message: '2 new student project submissions are awaiting faculty review.',
        relatedProject: createdProjects[3]._id,
      },
      {
        recipient: studentMap.get('ananya.verma@itstime.edu')._id,
        type: 'approval',
        title: 'Project Approved & Featured',
        message: 'Your blockchain credential portal project is now live in the Smart Campus Repository.',
        relatedProject: createdProjects[0]._id,
      },
      {
        recipient: studentMap.get('priya.menon@itstime.edu')._id,
        type: 'revision',
        title: 'Revision Requested',
        message: 'Please attach ablation metrics and updated methodology for your GNN forecasting project.',
        relatedProject: createdProjects[4]._id,
      },
    ]);

    await ActivityLog.create([
      {
        actor: admin._id,
        actorName: admin.fullName,
        actorRole: 'admin',
        action: 'PROJECT_APPROVED',
        entityType: 'project',
        entityId: createdProjects[0]._id,
        summary: 'Approved "Blockchain-Backed Academic Credential Verification Portal".',
      },
      {
        actor: admin._id,
        actorName: admin.fullName,
        actorRole: 'admin',
        action: 'PROJECT_REVISION_REQUIRED',
        entityType: 'project',
        entityId: createdProjects[4]._id,
        summary: 'Requested revisions on "Urban Metro Ridership Forecasting With Graph Neural Networks".',
      },
      {
        actor: admin._id,
        actorName: admin.fullName,
        actorRole: 'admin',
        action: 'PROJECT_ARCHIVED',
        entityType: 'archive',
        entityId: createdProjects[5]._id,
        summary: 'Archived 2023-24 project "Autonomous Solar-Assisted Campus Parcel Rover".',
      },
    ]);

    console.log(`[Seed] Created ${createdProjects.length} projects & computed TF-IDF similarity scores.`);
  } else {
    console.log(`[Seed] Projects already exist (${existingProjectCount}). Skipping project seed.`);
  }

  console.log('\n[Seed Complete]');
  console.log(`Admin Portal Login   -> ${adminEmail} / ${adminPassword}`);
  console.log(`Student Portal Login -> ananya.verma@itstime.edu / ${studentDefaultPass}`);
  await mongoose.disconnect();
};

runSeed().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
