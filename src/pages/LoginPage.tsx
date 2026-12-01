import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MP_DISTRICTS } from '@shared/constants';
import { useAppContext, type UserSession } from '@/context/AppContext';
import {
  AdvisoryNotice,
  Button,
  Card,
  PageHeader,
  StatusBadge,
} from '@/components/ui/Primitives';
import { CheckCircle2, Eye, ShieldCheck, Sparkles } from '@/components/ui/Icons';

export const LoginPage: React.FC = () => {
  const { language, session, loginSession, logoutSession, setFilters } = useAppContext();
  const navigate = useNavigate();

  const [role, setRole] = useState<UserSession['role']>('officer');
  const [displayName, setDisplayName] = useState('');
  const [district, setDistrict] = useState('Bhopal');
  const [officerIdOrEmail, setOfficerIdOrEmail] = useState('');
  const [officerToken, setOfficerToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = displayName.trim();
    if (cleanName.length < 2) {
      setErrorMsg(
        language === 'hi'
          ? 'कृपया कम से कम 2 अक्षरों का नाम दर्ज करें।'
          : 'Please enter a display name (at least 2 characters).',
      );
      return;
    }

    if (role !== 'citizen' && officerIdOrEmail.trim().length < 3) {
      setErrorMsg(
        language === 'hi'
          ? 'कृपया अधिकारी आईडी या आधिकारिक ईमेल दर्ज करें।'
          : 'Please enter a valid Officer ID or official email.',
      );
      return;
    }

    loginSession(
      {
        role,
        displayName: cleanName,
        district,
        mode: officerToken.trim() ? 'token' : 'demo',
      },
      officerToken,
    );

    if (role === 'citizen') {
      navigate('/complaint');
    } else {
      setFilters((prev) => ({ ...prev, district }));
      navigate('/');
    }
  };

  const quickDemoLogin = (demoRole: UserSession['role']) => {
    loginSession({
      role: demoRole,
      displayName:
        demoRole === 'citizen'
          ? 'Citizen Demo User'
          : demoRole === 'nodal_admin'
            ? 'State Nodal Admin (Demo)'
            : 'District Nodal Officer (Demo)',
      district: demoRole === 'citizen' ? 'Bhopal' : district,
      mode: 'demo',
    });
    navigate(demoRole === 'citizen' ? '/complaint' : '/');
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={language === 'hi' ? 'जनसेतु AI — लॉगिन पोर्टल' : 'JANSETU AI — Portal Sign In'}
        subtitle={
          language === 'hi'
            ? 'नागरिक शिकायत दर्ज करने या विभागीय अधिकारी डैशबोर्ड एक्सेस के लिए साइन इन करें।'
            : 'Sign in as a Citizen to file/track complaints or as a Departmental Officer to review root causes and interventions.'
        }
        badge={session ? `Signed in: ${session.displayName}` : 'Zero-Login Demo Ready'}
      />

      <AdvisoryNotice
        text={
          language === 'hi'
            ? 'प्रमाणीकरण नीति: सिंथेटिक डेमो मोड बिना किसी पासवर्ड के खुला है। लाइव सरकारी उपयोग में Firebase Auth या OFFICER_API_TOKEN आवश्यक होता है।'
            : 'Authentication Policy: Public synthetic demonstration mode requires no credentials. Protected production writes require Firebase Authentication or a valid OFFICER_API_TOKEN.'
        }
        className="mb-5"
      />

      {session && (
        <Card className="mb-5 border-l-4 border-l-[#10B981]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span>
                Active session: <strong>{session.displayName}</strong> ({session.role}
                {session.district ? ` • ${session.district}` : ''})
              </span>
              <StatusBadge
                tone={session.mode === 'token' ? 'success' : 'info'}
                label={session.mode === 'token' ? 'Token Configured' : 'Demo Session'}
              />
            </div>
            <Button variant="secondary" size="sm" onClick={logoutSession}>
              {language === 'hi' ? 'लॉगआउट करें' : 'Sign Out'}
            </Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        <Card className="md:col-span-7">
          <h2 className="text-base font-semibold text-[#10233F] dark:text-slate-100">
            {language === 'hi' ? 'भूमिका चुनें और साइन इन करें' : 'Select Role & Sign In'}
          </h2>

          {/* Role Switcher */}
          <div
            role="group"
            aria-label="Select login role"
            className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] p-1 dark:border-slate-700 dark:bg-slate-900"
          >
            {(
              [
                { id: 'citizen', label: language === 'hi' ? 'नागरिक' : 'Citizen' },
                { id: 'officer', label: language === 'hi' ? 'अधिकारी' : 'Officer' },
                { id: 'nodal_admin', label: language === 'hi' ? 'नोडल एडमिन' : 'Nodal Admin' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={role === item.id}
                onClick={() => setRole(item.id)}
                className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                  role === item.id
                    ? 'bg-[#2563EB] text-white dark:bg-indigo-500'
                    : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <form className="mt-4 space-y-3.5 text-sm" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="login-name" className="mb-1 block text-xs font-semibold">
                {language === 'hi' ? 'पूरा नाम *' : 'Display Name *'}
              </label>
              <input
                id="login-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={role === 'citizen' ? 'e.g., Ananya Sharma' : 'e.g., District Nodal Officer'}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div>
              <label htmlFor="login-district" className="mb-1 block text-xs font-semibold">
                {language === 'hi' ? 'जिला (District)' : 'Assigned / Home District'}
              </label>
              <select
                id="login-district"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {MP_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name} ({d.nameHi})
                  </option>
                ))}
              </select>
            </div>

            {role !== 'citizen' && (
              <>
                <div>
                  <label htmlFor="login-id" className="mb-1 block text-xs font-semibold">
                    {language === 'hi' ? 'अधिकारी आईडी / ईमेल *' : 'Officer ID or Official Email *'}
                  </label>
                  <input
                    id="login-id"
                    type="text"
                    value={officerIdOrEmail}
                    onChange={(e) => setOfficerIdOrEmail(e.target.value)}
                    placeholder="e.g., officer.bhopal@mp.gov.in"
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="login-token" className="mb-1 block text-xs font-semibold">
                    {language === 'hi'
                      ? 'अधिकारी API टोकन (केवल लाइव सर्वर के लिए वैकल्पिक)'
                      : 'Officer API Token (Optional — required only when DEMO_MODE=false)'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="login-token"
                      type={showToken ? 'text' : 'password'}
                      value={officerToken}
                      onChange={(e) => setOfficerToken(e.target.value)}
                      placeholder="Leave blank for synthetic demo session"
                      className="flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowToken((v) => !v)}
                      aria-label={showToken ? 'Hide token' : 'Show token'}
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
              >
                {errorMsg}
              </div>
            )}

            <Button type="submit" className="w-full">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {role === 'citizen'
                ? language === 'hi'
                  ? 'नागरिक पोर्टल में प्रवेश करें'
                  : 'Sign In & Go to Complaint Desk'
                : language === 'hi'
                  ? 'अधिकारी डैशबोर्ड खोलें'
                  : 'Sign In to Intelligence Dashboard'}
            </Button>
          </form>
        </Card>

        {/* One-Click Demo Access */}
        <Card className="flex flex-col justify-between md:col-span-5">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#10233F] dark:text-slate-100">
              <Sparkles className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400" aria-hidden="true" />
              <span>
                {language === 'hi' ? 'त्वरित डेमो एक्सेस' : 'One-Click Synthetic Demo Access'}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#475569] dark:text-slate-400">
              For hackathon evaluation, enter any role immediately without creating an account.
            </p>

            <div className="mt-4 space-y-2.5">
              <Button
                variant="secondary"
                className="w-full justify-start"
                onClick={() => quickDemoLogin('citizen')}
              >
                Continue as Citizen (File &amp; Track Grievance)
              </Button>
              <Button
                variant="secondary"
                className="w-full justify-start"
                onClick={() => quickDemoLogin('officer')}
              >
                Continue as District Officer (Review &amp; Act)
              </Button>
              <Button
                variant="secondary"
                className="w-full justify-start"
                onClick={() => quickDemoLogin('nodal_admin')}
              >
                Continue as State Nodal Admin (Full Governance)
              </Button>
            </div>
          </div>

          <div className="mt-5 space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] p-3 text-xs text-[#475569] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            <div className="font-semibold text-[#10233F] dark:text-slate-100">
              {language === 'hi'
                ? 'सही लॉगिन प्रारूप (उदाहरण)'
                : 'Login Format Instructions & Examples'}
            </div>
            <div>
              <strong>1. Citizen User Example:</strong> Role = <code>Citizen</code>, Display Name ={' '}
              <code>Ananya Sharma</code>, District = <code>Bhopal</code>
              <button
                type="button"
                onClick={() => {
                  setRole('citizen');
                  setDisplayName('Ananya Sharma');
                  setDistrict('Bhopal');
                  setErrorMsg('');
                }}
                className="ml-2 font-semibold text-[#2563EB] underline dark:text-indigo-300"
              >
                Auto-fill Citizen
              </button>
            </div>
            <div>
              <strong>2. Nodal Admin Example:</strong> Role = <code>Nodal Admin</code>, Display
              Name = <code>MP State Nodal Admin</code>, District = <code>Bhopal</code>, Officer
              ID/Email = <code>admin.cm181@mp.gov.in</code>, Token ={' '}
              <code>(leave blank in Demo Mode)</code>
              <button
                type="button"
                onClick={() => {
                  setRole('nodal_admin');
                  setDisplayName('MP State Nodal Admin');
                  setDistrict('Bhopal');
                  setOfficerIdOrEmail('admin.cm181@mp.gov.in');
                  setOfficerToken('');
                  setErrorMsg('');
                }}
                className="ml-2 font-semibold text-[#2563EB] underline dark:text-indigo-300"
              >
                Auto-fill Admin
              </button>
            </div>
            <div>
              <strong>Security Note:</strong> Session tokens are kept in browser{' '}
              <code>sessionStorage</code> only and never committed or exposed in client logs.
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
