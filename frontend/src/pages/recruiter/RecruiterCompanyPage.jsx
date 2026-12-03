import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Building2, Upload } from 'lucide-react';
import apiClient from '../../api/client';
import { setCompanyState } from '../../store/authSlice';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';

export default function RecruiterCompanyPage() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    industry: '',
    location: '',
    website: '',
    size: '11-50',
    description: '',
  });

  useEffect(() => {
    apiClient
      .get('/companies/mine')
      .then(({ data }) => {
        if (data.company) {
          setCompany(data.company);
          dispatch(setCompanyState(data.company));
          setForm({
            name: data.company.name || '',
            industry: data.company.industry || '',
            location: data.company.location || '',
            website: data.company.website || '',
            size: data.company.size || '11-50',
            description: data.company.description || '',
          });
        }
      })
      .finally(() => setLoading(false));
  }, [dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = company
        ? await apiClient.put(`/companies/${company._id}`, form)
        : await apiClient.post('/companies', form);
      setCompany(res.data.company);
      dispatch(setCompanyState(res.data.company));
      showToast(res.data.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !company) return;
    const fd = new FormData();
    fd.append('logo', file);
    try {
      const { data } = await apiClient.post(`/companies/${company._id}/logo`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCompany(data.company);
      showToast('Company logo updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading company profile..." />;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Company Profile</h1>
          <p className="text-sm text-slate-500">
            Manage your employer brand and verification status.
          </p>
        </div>
        {company && <StatusBadge status={company.verificationStatus} />}
      </div>

      {company && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center overflow-hidden text-indigo-600">
            {company.logoUrl ? (
              <img src={company.logoUrl} alt={company.name} className="w-full h-full object-cover" />
            ) : (
              <Building2 className="w-7 h-7" />
            )}
          </div>
          <div>
            <p className="font-bold text-slate-900">{company.name}</p>
            <label className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Upload Company Logo
              <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
            </label>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Industry</label>
            <input
              type="text"
              required
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
              placeholder="e.g. Cloud SaaS, FinTech"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Headquarters</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g. Austin, TX"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Company Size</label>
            <select
              value={form.size}
              onChange={(e) => setForm({ ...form, size: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {['1-10', '11-50', '51-200', '201-500', '500+'].map((sz) => (
                <option key={sz} value={sz}>
                  {sz} employees
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Website</label>
            <input
              type="url"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              placeholder="https://company.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
        >
          {saving ? 'Saving...' : company ? 'Update Company Profile' : 'Register Company'}
        </button>
      </form>
    </div>
  );
}
