import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Upload, Sparkles, Plus, Trash2, FileText, Camera } from 'lucide-react';
import apiClient from '../../api/client';
import { setProfileState } from '../../store/authSlice';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';

export default function CandidateProfilePage() {
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parsedReview, setParsedReview] = useState(null);
  const [skillInput, setSkillInput] = useState('');
  const [achievementInput, setAchievementInput] = useState('');

  const [form, setForm] = useState({
    name: '',
    headline: '',
    phone: '',
    location: '',
    summary: '',
    totalExperienceYears: 0,
    skills: [],
    education: [],
    experience: [],
    certifications: [],
    projects: [],
    achievements: [],
    socialLinks: { linkedin: '', github: '', portfolio: '' },
    resume: null,
    profilePictureUrl: '',
    profileCompletion: 0,
  });

  const syncFromProfile = (p) => {
    setForm({
      name: p.user?.name || '',
      headline: p.headline || '',
      phone: p.phone || '',
      location: p.location || '',
      summary: p.summary || '',
      totalExperienceYears: p.totalExperienceYears || 0,
      skills: p.skills || [],
      education: p.education || [],
      experience: p.experience || [],
      certifications: p.certifications || [],
      projects: p.projects || [],
      achievements: p.achievements || [],
      socialLinks: p.socialLinks || { linkedin: '', github: '', portfolio: '' },
      resume: p.resume || null,
      profilePictureUrl: p.profilePictureUrl || '',
      profileCompletion: p.profileCompletion || 0,
    });
    dispatch(setProfileState(p));
  };

  useEffect(() => {
    apiClient
      .get('/candidates/profile')
      .then(({ data }) => syncFromProfile(data.profile))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await apiClient.put('/candidates/profile', form);
      syncFromProfile(data.profile);
      showToast('Profile saved!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('resume', file);
    try {
      const { data } = await apiClient.post('/candidates/profile/resume', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      syncFromProfile(data.profile);
      showToast('Resume uploaded successfully.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleParseResume = async () => {
    setParsing(true);
    try {
      const { data } = await apiClient.post('/candidates/profile/parse-resume');
      setParsedReview(data.extracted);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setParsing(false);
    }
  };

  const applyParsedReview = () => {
    if (!parsedReview) return;
    setForm((prev) => ({
      ...prev,
      phone: parsedReview.phone || prev.phone,
      totalExperienceYears: parsedReview.totalExperienceYears || prev.totalExperienceYears,
      skills: [...new Set([...prev.skills, ...(parsedReview.skills || [])])],
      socialLinks: {
        ...prev.socialLinks,
        linkedin: parsedReview.socialLinks?.linkedin || prev.socialLinks.linkedin,
        github: parsedReview.socialLinks?.github || prev.socialLinks.github,
      },
    }));
    setParsedReview(null);
    showToast('Suggestions applied to form. Click Save Profile to persist.', 'info');
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const { data } = await apiClient.post('/candidates/profile/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, profilePictureUrl: data.profilePictureUrl }));
      showToast('Profile picture updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const addSkill = () => {
    const val = skillInput.trim();
    if (!val || form.skills.includes(val)) return;
    setForm((p) => ({ ...p, skills: [...p.skills, val] }));
    setSkillInput('');
  };

  if (loading) return <LoadingSpinner label="Loading profile..." />;

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Candidate Profile & Resume</h1>
          <p className="text-sm text-slate-500">
            Completion: <span className="font-bold text-indigo-600">{form.profileCompletion}%</span>
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold self-start"
        >
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </div>

      {/* Resume & Avatar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h2 className="font-bold text-slate-900 text-sm">Profile Picture</h2>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 overflow-hidden flex items-center justify-center text-indigo-600 font-bold text-xl">
              {form.profilePictureUrl ? (
                <img
                  src={form.profilePictureUrl}
                  alt="Avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                form.name?.charAt(0).toUpperCase() || 'C'
              )}
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold cursor-pointer">
              <Camera className="w-4 h-4" /> Upload Photo
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
            </label>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h2 className="font-bold text-slate-900 text-sm">Resume (PDF)</h2>
          {form.resume?.url ? (
            <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
              <a
                href={form.resume.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 font-semibold text-indigo-600 hover:underline truncate"
              >
                <FileText className="w-4 h-4 shrink-0" />
                {form.resume.originalName || 'Resume.pdf'}
              </a>
            </div>
          ) : (
            <p className="text-xs text-slate-500">No resume uploaded yet.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {form.resume?.url ? 'Replace PDF' : 'Upload PDF'}
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={handleResumeUpload}
              />
            </label>
            {form.resume?.url && (
              <button
                type="button"
                disabled={parsing}
                onClick={handleParseResume}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {parsing ? 'Parsing...' : 'Parse Resume'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Personal Info */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="font-bold text-slate-900">Personal Details & Links</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Professional Headline
            </label>
            <input
              type="text"
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
              placeholder="e.g. Full-Stack MERN Developer"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Location</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="City, Country"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Total Experience (Years)
            </label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={form.totalExperienceYears}
              onChange={(e) => setForm({ ...form, totalExperienceYears: Number(e.target.value) })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">LinkedIn URL</label>
            <input
              type="url"
              value={form.socialLinks.linkedin}
              onChange={(e) =>
                setForm({ ...form, socialLinks: { ...form.socialLinks, linkedin: e.target.value } })
              }
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">GitHub URL</label>
            <input
              type="url"
              value={form.socialLinks.github}
              onChange={(e) =>
                setForm({ ...form, socialLinks: { ...form.socialLinks, github: e.target.value } })
              }
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Portfolio URL</label>
            <input
              type="url"
              value={form.socialLinks.portfolio}
              onChange={(e) =>
                setForm({
                  ...form,
                  socialLinks: { ...form.socialLinks, portfolio: e.target.value },
                })
              }
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Summary</label>
          <textarea
            rows={3}
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      {/* Skills */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
        <h2 className="font-bold text-slate-900">Skills</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addSkill();
              }
            }}
            placeholder="Add a skill (e.g. React, MongoDB)"
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="button"
            onClick={addSkill}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold"
          >
            Add
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {form.skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold"
            >
              {skill}
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({ ...p, skills: p.skills.filter((s) => s !== skill) }))
                }
                className="hover:text-rose-600"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Education */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-900">Education</h2>
          <button
            type="button"
            onClick={() =>
              setForm((p) => ({
                ...p,
                education: [
                  ...p.education,
                  { institution: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '', grade: '' },
                ],
              }))
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600"
          >
            <Plus className="w-4 h-4" /> Add Education
          </button>
        </div>
        {form.education.map((edu, idx) => (
          <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Institution"
                required
                value={edu.institution}
                onChange={(e) => {
                  const next = [...form.education];
                  next[idx] = { ...next[idx], institution: e.target.value };
                  setForm({ ...form, education: next });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
              <input
                type="text"
                placeholder="Degree"
                required
                value={edu.degree}
                onChange={(e) => {
                  const next = [...form.education];
                  next[idx] = { ...next[idx], degree: e.target.value };
                  setForm({ ...form, education: next });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
              <input
                type="text"
                placeholder="Field of Study"
                value={edu.fieldOfStudy}
                onChange={(e) => {
                  const next = [...form.education];
                  next[idx] = { ...next[idx], fieldOfStudy: e.target.value };
                  setForm({ ...form, education: next });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Start (e.g. 2020)"
                value={edu.startDate}
                onChange={(e) => {
                  const next = [...form.education];
                  next[idx] = { ...next[idx], startDate: e.target.value };
                  setForm({ ...form, education: next });
                }}
                className="w-32 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <input
                type="text"
                placeholder="End (e.g. 2024)"
                value={edu.endDate}
                onChange={(e) => {
                  const next = [...form.education];
                  next[idx] = { ...next[idx], endDate: e.target.value };
                  setForm({ ...form, education: next });
                }}
                className="w-32 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({ ...p, education: p.education.filter((_, i) => i !== idx) }))
                }
                className="ml-auto text-rose-600 text-xs flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Work Experience */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-900">Work Experience</h2>
          <button
            type="button"
            onClick={() =>
              setForm((p) => ({
                ...p,
                experience: [
                  ...p.experience,
                  { company: '', title: '', location: '', startDate: '', endDate: '', description: '' },
                ],
              }))
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600"
          >
            <Plus className="w-4 h-4" /> Add Experience
          </button>
        </div>
        {form.experience.map((exp, idx) => (
          <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Company"
                required
                value={exp.company}
                onChange={(e) => {
                  const next = [...form.experience];
                  next[idx] = { ...next[idx], company: e.target.value };
                  setForm({ ...form, experience: next });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
              <input
                type="text"
                placeholder="Job Title"
                required
                value={exp.title}
                onChange={(e) => {
                  const next = [...form.experience];
                  next[idx] = { ...next[idx], title: e.target.value };
                  setForm({ ...form, experience: next });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
              <input
                type="text"
                placeholder="Duration (e.g. 2022–Present)"
                value={exp.startDate}
                onChange={(e) => {
                  const next = [...form.experience];
                  next[idx] = { ...next[idx], startDate: e.target.value };
                  setForm({ ...form, experience: next });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Key responsibilities and impact..."
              value={exp.description}
              onChange={(e) => {
                const next = [...form.experience];
                next[idx] = { ...next[idx], description: e.target.value };
                setForm({ ...form, experience: next });
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            />
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({ ...p, experience: p.experience.filter((_, i) => i !== idx) }))
              }
              className="text-rose-600 text-xs flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          </div>
        ))}
      </div>

      {/* Projects & Certifications */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm">Projects</h2>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  projects: [...p.projects, { title: '', description: '', repoUrl: '' }],
                }))
              }
              className="text-xs font-semibold text-indigo-600"
            >
              + Add
            </button>
          </div>
          {form.projects.map((proj, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <input
                type="text"
                placeholder="Project Title"
                required
                value={proj.title}
                onChange={(e) => {
                  const next = [...form.projects];
                  next[idx] = { ...next[idx], title: e.target.value };
                  setForm({ ...form, projects: next });
                }}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <input
                type="text"
                placeholder="Description"
                value={proj.description}
                onChange={(e) => {
                  const next = [...form.projects];
                  next[idx] = { ...next[idx], description: e.target.value };
                  setForm({ ...form, projects: next });
                }}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({ ...p, projects: p.projects.filter((_, i) => i !== idx) }))
                }
                className="text-rose-600 text-[11px]"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm">Certifications & Achievements</h2>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  certifications: [...p.certifications, { name: '', issuer: '' }],
                }))
              }
              className="text-xs font-semibold text-indigo-600"
            >
              + Add Cert
            </button>
          </div>
          {form.certifications.map((cert, idx) => (
            <div key={idx} className="flex gap-2 items-center">
              <input
                type="text"
                placeholder="Certification Name"
                required
                value={cert.name}
                onChange={(e) => {
                  const next = [...form.certifications];
                  next[idx] = { ...next[idx], name: e.target.value };
                  setForm({ ...form, certifications: next });
                }}
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    certifications: p.certifications.filter((_, i) => i !== idx),
                  }))
                }
                className="text-rose-600 text-xs"
              >
                ×
              </button>
            </div>
          ))}

          <div className="pt-2 border-t border-slate-100">
            <div className="flex gap-2">
              <input
                type="text"
                value={achievementInput}
                onChange={(e) => setAchievementInput(e.target.value)}
                placeholder="Add achievement..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!achievementInput.trim()) return;
                  setForm((p) => ({
                    ...p,
                    achievements: [...p.achievements, achievementInput.trim()],
                  }));
                  setAchievementInput('');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs"
              >
                Add
              </button>
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-600">
              {form.achievements.map((a, i) => (
                <li key={i} className="flex items-center justify-between">
                  <span>• {a}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        achievements: p.achievements.filter((_, idx) => idx !== i),
                      }))
                    }
                    className="text-rose-500"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Review Parsed Resume Modal */}
      <Modal
        isOpen={Boolean(parsedReview)}
        onClose={() => setParsedReview(null)}
        title="Review Parsed Resume Suggestions"
      >
        {parsedReview && (
          <div className="space-y-4 text-sm">
            <p className="text-xs text-slate-500 bg-amber-50 border border-amber-200 p-3 rounded-xl">
              Review these extracted fields carefully before applying them to your profile.
            </p>
            <div>
              <p className="font-semibold text-slate-700 text-xs">Detected Skills:</p>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {parsedReview.skills?.length > 0 ? (
                  parsedReview.skills.map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-medium"
                    >
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">No dictionary skills matched</span>
                )}
              </div>
            </div>
            {parsedReview.phone && (
              <p className="text-xs">
                <span className="font-semibold">Phone:</span> {parsedReview.phone}
              </p>
            )}
            {parsedReview.socialLinks?.linkedin && (
              <p className="text-xs">
                <span className="font-semibold">LinkedIn:</span> {parsedReview.socialLinks.linkedin}
              </p>
            )}
            {parsedReview.socialLinks?.github && (
              <p className="text-xs">
                <span className="font-semibold">GitHub:</span> {parsedReview.socialLinks.github}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setParsedReview(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={applyParsedReview}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                Apply to Profile Form
              </button>
            </div>
          </div>
        )}
      </Modal>
    </form>
  );
}
