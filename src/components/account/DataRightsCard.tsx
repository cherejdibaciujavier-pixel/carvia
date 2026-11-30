import { Download, Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { buildGdprExport, downloadGdprExport } from '@/lib/dataRights';
import { clearAllDemoPhotos } from '@/lib/demoPhotoStore';
import { useAuth, useGarage } from '@/lib/store';

const DEMO_KEYS = [
  'carvia.cloud-documents.v1',
  'carvia.demo.tier.v1',
  'carvia.withdrawals.v1',
];

export function DataRightsCard() {
  const { profile, deleteAccount } = useAuth();
  const { garage, mode } = useGarage();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [phrase, setPhrase] = useState('');
  const [pending, setPending] = useState(false);
  const [exporting, setExporting] = useState(false);

  const exportData = async () => {
    setExporting(true);
    try {
      const archive = await buildGdprExport({ profile, garage, mode });
      const name = downloadGdprExport(archive);
      toast({
        title: 'Data archive downloaded',
        description: `${name} contains your account, vehicles, history and document metadata.`,
        tone: 'success',
      });
    } catch (error) {
      toast({
        title: 'Export not completed',
        description: error instanceof Error ? error.message : 'Could not read the cloud vault.',
        tone: 'warning',
      });
    } finally {
      setExporting(false);
    }
  };

  const erase = async () => {
    if (phrase !== 'DELETE') return;

    if (mode === 'demo') {
      await clearAllDemoPhotos();
      for (const key of DEMO_KEYS) window.localStorage.removeItem(key);
      setPending(false);
      setOpen(false);
      setPhrase('');
      toast({
        title: 'Demo data cleared',
        description: 'Photos, vault metadata and demo preferences were removed from this device.',
        tone: 'info',
      });
      return;
    }

    setPending(true);
    const result = await deleteAccount();
    setPending(false);

    if (result.error) {
      toast({ title: 'Deletion not completed', description: result.error, tone: 'warning' });
      return;
    }

    setOpen(false);
    setPhrase('');
    toast({ title: 'Account deleted', description: 'Your account and data were removed.', tone: 'success' });
    navigate('/');
  };

  return (
    <section className="rounded-2xl border border-white/[0.06] bg-[#0F1116] p-6 md:p-7">
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#68707E]" />
        <div>
          <p className="text-[12.5px] font-medium text-porcelain">Privacy and Data Rights</p>
          <p className="mt-0.5 text-[11.5px] text-[#68707E]">
            GDPR access, portability and erasure, without contacting support.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-6 border-t border-white/[0.06] pt-4 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-white/[0.06]">
        <div className="sm:pr-6">
          <p className="text-[11.5px] text-porcelain">Export my data (JSON)</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#68707E]">
            Profile, vehicles, fuel logs, maintenance history, trips and document metadata in one
            structured file.
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3 w-full"
            onClick={() => void exportData()}
            disabled={exporting}
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {exporting ? 'Building archive...' : 'Export my data (JSON)'}
          </Button>
        </div>

        <div className="sm:pl-6">
          <p className="text-[11.5px] text-porcelain">Delete account and all data</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#68707E]">
            Removes your profile, garage, logs, uploaded photos and vault files. This cannot be
            undone.
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3 w-full border-telemetry-crimson/25 text-telemetry-crimson hover:border-telemetry-crimson/50"
            onClick={() => setOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete account and all data
          </Button>
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-[#68707E]">
        {mode === 'demo'
          ? 'This demo keeps its data on your device. Deleting clears those local records only.'
          : 'Account deletion calls the secure server routine, removes your Storage folder and signs you out.'}
      </p>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!pending) {
            setOpen(next);
            if (!next) setPhrase('');
          }
        }}
        title="Delete account and all data?"
        description="This permanently removes your account, vehicles, logs, photos and documents. It cannot be undone."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              Keep my account
            </Button>
            <Button
              variant="danger"
              onClick={() => void erase()}
              disabled={phrase !== 'DELETE' || pending}
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Delete permanently
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-[11.5px] leading-relaxed text-slate-400">
            Export a JSON archive first if you want to keep a copy of your records.
          </p>
          <div>
            <Label htmlFor="delete-confirmation">
              Type DELETE to confirm
            </Label>
            <Input
              id="delete-confirmation"
              value={phrase}
              onChange={(event) => setPhrase(event.target.value.toUpperCase())}
              placeholder="DELETE"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
        </div>
      </Dialog>
    </section>
  );
}
