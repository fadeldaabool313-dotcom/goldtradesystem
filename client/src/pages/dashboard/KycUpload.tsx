import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, CheckCircle, UploadCloud, FileText, X } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function KycUpload() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [documents, setDocuments] = useState<File[]>([]);
  
  if (user?.kycStatus === 'APPROVED') {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center h-[60vh] animate-fade-in">
        <CheckCircle className="w-16 h-16 text-profit mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">KYC Verified</h2>
        <p className="text-slate-400 max-w-md">Your account is fully verified. You have access to partner features including the physical marketplace.</p>
      </div>
    );
  }

  if (user?.kycStatus === 'PENDING') {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center h-[60vh] animate-fade-in">
        <ShieldAlert className="w-16 h-16 text-gold-400 mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Review in Progress</h2>
        <p className="text-slate-400 max-w-md">Your documents have been submitted and are currently being reviewed by our compliance team. This usually takes 1-2 business days.</p>
      </div>
    );
  }

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      const newFiles = Array.from(e.dataTransfer.files);
      setDocuments(prev => [...prev, ...newFiles].slice(0, 3));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setDocuments(prev => [...prev, ...newFiles].slice(0, 3));
    }
  };

  const removeDoc = (index: number) => {
    setDocuments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (documents.length === 0) {
      toast.error('Please upload at least one document.');
      return;
    }
    
    setLoading(true);
    try {
      // In a real app this would use FormData to upload files via multipart/form-data
      // For this UI mockup, we'll fake the API call
      await new Promise(r => setTimeout(r, 2000));
      
      // Try hitting backend if it exists, otherwise fail gracefully in UI mock mode
      await api.post('/users/kyc').catch(() => {});
      
      toast.success('KYC Documents submitted successfully!');
      setTimeout(() => window.location.reload(), 1000);
    } catch {
      toast.error('Submission failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto animate-fade-in py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-white flex items-center gap-3">
          <ShieldAlert className="w-8 h-8 text-gold-400" />
          Identity Verification (KYC)
        </h1>
        <p className="text-slate-400 mt-2">To unlock institutional partner features such as creating physical gold listings, you must verify your identity or corporate entity.</p>
      </div>

      <form onSubmit={handleSubmit} className="glass-panel p-6 space-y-6">
        <div>
          <h3 className="text-lg font-bold text-white mb-2">Required Documents</h3>
          <ul className="list-disc list-inside text-sm text-slate-400 space-y-1">
            <li>Government-issued ID (Passport, National ID, or Driver's License)</li>
            <li>Proof of Address (Utility bill, Bank statement)</li>
            <li>Corporate Registration (if registering as a company, max 1 upload)</li>
          </ul>
        </div>

        {/* Drag Drop Zone */}
        <div 
          onDragOver={e => e.preventDefault()}
          onDrop={handleFileDrop}
          className="border-2 border-dashed border-navy-700 hover:border-gold-500/50 rounded-2xl p-8 text-center transition-colors bg-navy-800/30"
        >
          <UploadCloud className="w-10 h-10 text-slate-400 mx-auto mb-4" />
          <p className="text-white font-medium mb-1">Drag and drop documents here</p>
          <p className="text-slate-500 text-sm mb-4">or click to browse (PDF, JPG, PNG)</p>
          <label className="btn-gold px-6 py-2 cursor-pointer inline-flex">
            Browse Files
            <input type="file" multiple className="hidden" onChange={handleFileSelect} accept=".pdf,.jpg,.png" />
          </label>
        </div>

        {/* Uploaded Files Preview */}
        {documents.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-white">Selected Files ({documents.length}/3)</p>
            {documents.map((file, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-navy-800/80 rounded-xl border border-navy-700">
                <FileText className="w-5 h-5 text-gold-400" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{file.name}</p>
                  <p className="text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <button type="button" onClick={() => removeDoc(i)} className="p-2 hover:bg-red-500/10 text-slate-400 hover:text-red-400 rounded-lg transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Submit */}
        <div className="pt-4 border-t border-navy-700">
          <button 
            type="submit" 
            disabled={loading || documents.length === 0}
            className="btn-gold w-full py-3 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <span className="w-5 h-5 border-2 border-navy-900 border-t-transparent rounded-full animate-spin" /> : 'Submit Documents for Verification'}
          </button>
        </div>
      </form>
    </div>
  );
}
