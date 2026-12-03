const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key';
process.env.UPLOAD_DIR = 'uploads_test';

const app = require('../src/app');
const User = require('../src/models/User');

let mongod;
let adminToken;
let recruiterToken;
let candidateToken;
let companyId;
let jobId;
let closedJobId;
let applicationId;
let interviewId;

const minimalPdfBuffer = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF'
);

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  await User.create({
    name: 'Admin User',
    email: 'admin@test.io',
    password: 'Password123!',
    role: 'admin',
  });
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
  const testUploadDir = path.resolve(process.cwd(), 'uploads_test');
  if (fs.existsSync(testUploadDir)) {
    fs.rmSync(testUploadDir, { recursive: true, force: true });
  }
});

describe('HireSphere ATS End-to-End API Tests', () => {
  it('registers recruiter and candidate, logs in admin, and enforces role rules', async () => {
    const recRes = await request(app).post('/api/auth/register').send({
      name: 'Recruiter One',
      email: 'recruiter@test.io',
      password: 'Password123!',
      role: 'recruiter',
    });
    assert.equal(recRes.status, 201);
    recruiterToken = recRes.body.token;

    const candRes = await request(app).post('/api/auth/register').send({
      name: 'Candidate One',
      email: 'candidate@test.io',
      password: 'Password123!',
      role: 'candidate',
    });
    assert.equal(candRes.status, 201);
    candidateToken = candRes.body.token;

    // Public registration cannot create admin
    const adminRegAttempt = await request(app).post('/api/auth/register').send({
      name: 'Bad Admin',
      email: 'badadmin@test.io',
      password: 'Password123!',
      role: 'admin',
    });
    assert.equal(adminRegAttempt.status, 400);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.io',
      password: 'Password123!',
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.token;
  });

  it('supports forgot-password and reset-password flow', async () => {
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'candidate@test.io' });
    assert.equal(forgotRes.status, 200);
    assert.ok(forgotRes.body.resetToken);

    const resetRes = await request(app)
      .post(`/api/auth/reset-password/${forgotRes.body.resetToken}`)
      .send({ password: 'NewPassword123!' });
    assert.equal(resetRes.status, 200);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'candidate@test.io',
      password: 'NewPassword123!',
    });
    assert.equal(loginRes.status, 200);
    candidateToken = loginRes.body.token;
  });

  it('updates candidate profile, uploads PDF resume, and computes completion', async () => {
    const profRes = await request(app)
      .put('/api/candidates/profile')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({
        headline: 'MERN Engineer',
        phone: '555-1234',
        location: 'Austin, TX',
        summary: 'Experienced JavaScript and Node.js developer building REST APIs.',
        skills: ['React', 'Node.js', 'MongoDB'],
        totalExperienceYears: 3,
      });
    assert.equal(profRes.status, 200);
    assert.ok(profRes.body.profile.profileCompletion > 0);

    // Reject non-PDF file
    const badUpload = await request(app)
      .post('/api/candidates/profile/resume')
      .set('Authorization', `Bearer ${candidateToken}`)
      .attach('resume', Buffer.from('not a pdf'), {
        filename: 'resume.txt',
        contentType: 'text/plain',
      });
    assert.equal(badUpload.status, 400);

    const resumeUpload = await request(app)
      .post('/api/candidates/profile/resume')
      .set('Authorization', `Bearer ${candidateToken}`)
      .attach('resume', minimalPdfBuffer, {
        filename: 'candidate-cv.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(resumeUpload.status, 200);
    assert.ok(resumeUpload.body.profile.resume.url);
  });

  it('creates company, verifies it via Admin, and creates/filters jobs', async () => {
    const compRes = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        name: 'Acme Cloud',
        industry: 'Cloud SaaS',
        location: 'Remote',
        description: 'Cloud engineering firm.',
      });
    assert.equal(compRes.status, 201);
    companyId = compRes.body.company._id;

    // Candidate cannot verify company
    const forbiddenVerify = await request(app)
      .patch(`/api/admin/companies/${companyId}/verify`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ verificationStatus: 'approved' });
    assert.equal(forbiddenVerify.status, 403);

    const verifyRes = await request(app)
      .patch(`/api/admin/companies/${companyId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verificationStatus: 'approved' });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.company.verificationStatus, 'approved');

    const deadline = new Date(Date.now() + 14 * 86400000).toISOString();
    const jobRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        title: 'Backend Node.js Engineer',
        description: 'Build scalable Express APIs and MongoDB pipelines.',
        jobType: 'full-time',
        location: 'Remote',
        requiredSkills: ['Node.js', 'MongoDB', 'TypeScript'],
        salaryRange: { min: 100000, max: 130000, currency: 'USD', period: 'yearly' },
        deadline,
        vacancyCount: 2,
      });
    assert.equal(jobRes.status, 201);
    jobId = jobRes.body.job._id;

    const closedJobRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        title: 'Closed Role',
        description: 'Closed role test',
        jobType: 'contract',
        location: 'NY',
        deadline,
        status: 'closed',
      });
    closedJobId = closedJobRes.body.job._id;

    // Search jobs as candidate and verify transparent skill match
    const searchRes = await request(app)
      .get('/api/jobs?q=Backend')
      .set('Authorization', `Bearer ${candidateToken}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.jobs.length, 1);
    assert.equal(searchRes.body.jobs[0].match.matchPercentage, 67);
    assert.deepEqual(searchRes.body.jobs[0].match.missingSkills, ['TypeScript']);
  });

  it('prevents duplicate/closed applications and runs full ATS lifecycle to offer PDF', async () => {
    // Reject closed job application
    const closedAttempt = await request(app)
      .post(`/api/applications/job/${closedJobId}`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ coverLetter: 'Applying to closed job' });
    assert.equal(closedAttempt.status, 400);

    // Apply to open job using saved resume
    const applyRes = await request(app)
      .post(`/api/applications/job/${jobId}`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ coverLetter: 'Excited to contribute!' });
    assert.equal(applyRes.status, 201);
    applicationId = applyRes.body.application._id;

    // Prevent duplicate application
    const dupRes = await request(app)
      .post(`/api/applications/job/${jobId}`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ coverLetter: 'Duplicate' });
    assert.equal(dupRes.status, 409);

    // Recruiter updates status and adds internal note
    const statusRes = await request(app)
      .patch(`/api/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'Shortlisted', note: 'Strong Node.js fit' });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.application.status, 'Shortlisted');

    const noteRes = await request(app)
      .post(`/api/applications/${applicationId}/notes`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ text: 'Internal recruiter note: good portfolio.' });
    assert.equal(noteRes.status, 201);

    // Candidate cannot see internal recruiter notes
    const myAppsRes = await request(app)
      .get('/api/applications/mine')
      .set('Authorization', `Bearer ${candidateToken}`);
    assert.equal(myAppsRes.status, 200);
    assert.equal(myAppsRes.body.applications[0].recruiterNotes, undefined);

    // Schedule interview
    const schedRes = await request(app)
      .post('/api/interviews')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        applicationId,
        roundTitle: 'System Design Round',
        scheduledAt: new Date(Date.now() + 86400000).toISOString(),
        durationMinutes: 60,
        interviewType: 'video',
        meetingLinkOrLocation: 'https://meet.example.com/room1',
      });
    assert.equal(schedRes.status, 201);
    interviewId = schedRes.body.interview._id;

    // Export ICS calendar event
    const icsRes = await request(app)
      .get(`/api/interviews/${interviewId}/ics`)
      .set('Authorization', `Bearer ${candidateToken}`);
    assert.equal(icsRes.status, 200);
    assert.match(icsRes.text, /BEGIN:VCALENDAR/);

    // Submit 100-point scorecard evaluation + final decision Selected
    const evalRes = await request(app)
      .post(`/api/interviews/${interviewId}/feedback`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        scores: {
          technicalKnowledge: 28,
          problemSolving: 23,
          communication: 18,
          practicalSkills: 14,
          confidenceApproach: 9,
        },
        recommendation: 'strong_hire',
        remarks: 'Excellent architecture and communication.',
        isFinalDecision: true,
        finalStatus: 'Selected',
      });
    assert.equal(evalRes.status, 201);
    assert.equal(evalRes.body.feedback.totalScore, 92);

    // Download Offer Letter PDF
    const offerRes = await request(app)
      .get(`/api/applications/${applicationId}/offer-letter`)
      .set('Authorization', `Bearer ${candidateToken}`);
    assert.equal(offerRes.status, 200);
    assert.equal(offerRes.headers['content-type'], 'application/pdf');
  });

  it('computes recruiter and admin analytics and notifications', async () => {
    const recAnalytics = await request(app)
      .get('/api/analytics/recruiter')
      .set('Authorization', `Bearer ${recruiterToken}`);
    assert.equal(recAnalytics.status, 200);
    assert.equal(recAnalytics.body.summary.selectedCount, 1);
    assert.equal(recAnalytics.body.summary.selectionRate, 100);

    const adminAnalytics = await request(app)
      .get('/api/analytics/admin')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminAnalytics.status, 200);
    assert.equal(adminAnalytics.body.summary.approvedCompanies, 1);

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${candidateToken}`);
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.body.notifications.length >= 3);
  });

  it('supports saving jobs, reporting, and admin moderation', async () => {
    const saveRes = await request(app)
      .post(`/api/jobs/${jobId}/save`)
      .set('Authorization', `Bearer ${candidateToken}`);
    assert.equal(saveRes.status, 201);
    assert.equal(saveRes.body.saved, true);

    const savedList = await request(app)
      .get('/api/jobs/saved')
      .set('Authorization', `Bearer ${candidateToken}`);
    assert.equal(savedList.status, 200);
    assert.equal(savedList.body.savedJobs.length, 1);

    const reportRes = await request(app)
      .post('/api/admin/reports')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ targetType: 'job', targetId: jobId, reason: 'Test report' });
    assert.equal(reportRes.status, 201);

    const resolveRes = await request(app)
      .patch(`/api/admin/reports/${reportRes.body.report._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'resolved', adminNotes: 'Reviewed and verified.' });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.report.status, 'resolved');

    const modRes = await request(app)
      .patch(`/api/admin/jobs/${jobId}/moderate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ moderationStatus: 'approved', status: 'open' });
    assert.equal(modRes.status, 200);
  });
});
