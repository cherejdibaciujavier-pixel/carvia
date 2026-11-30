import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { SERVICE_INTERVALS, buildMaintenanceSchedule, ruleFor } from '@/lib/maintenance';
import { useGarage } from '@/lib/store';
import { formatDate, formatKm, isoDate } from '@/lib/utils';

interface MaintenanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialService?: string;
}

export function MaintenanceDialog({ open, onOpenChange, initialService }: MaintenanceDialogProps) {
  const { activeVehicle, addMaintenance } = useGarage();
  const { toast } = useToast();
  const [serviceType, setServiceType] = useState(initialService ?? SERVICE_INTERVALS[0].type);
  const [cost, setCost] = useState('');
  const [mileage, setMileage] = useState('');
  const [date, setDate] = useState(isoDate());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setServiceType(initialService ?? SERVICE_INTERVALS[0].type);
    setCost('');
    setMileage(String(activeVehicle?.current_mileage ?? ''));
    setDate(isoDate());
    setNotes('');
    setError(null);
  }, [activeVehicle?.current_mileage, initialService, open]);

  const rule = ruleFor(serviceType);
  const schedule = buildMaintenanceSchedule(rule, Number(mileage) || 0, date);

  const submit = () => {
    if (!activeVehicle) return;
    const numericCost = Number(cost);
    const numericMileage = Number(mileage);
    if (!Number.isFinite(numericCost) || numericCost < 0) {
      setError('Enter the service cost.');
      return;
    }
    if (!Number.isFinite(numericMileage) || numericMileage <= 0) {
      setError('Enter the mileage at service.');
      return;
    }
    const result = addMaintenance(activeVehicle.id, {
      service_type: serviceType,
      cost: numericCost,
      mileage_at_service: numericMileage,
      date,
      notes,
    });
    if (!result.ok) {
      setError(result.error ?? 'Unable to log this service.');
      return;
    }
    toast({
      title: 'Service logged',
      description: `Next ${rule.short.toLowerCase()} target: ${formatKm(schedule.next_due_mileage)} · ${formatDate(schedule.next_due_date)}`,
      tone: 'success',
    });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Log a service"
      description="Intervals are recalculated automatically from the odometer and the calendar."
    >
      <div className="space-y-4">
        <div>
          <Label htmlFor="service-type">Service</Label>
          <Select
            id="service-type"
            value={serviceType}
            onChange={(event) => setServiceType(event.target.value)}
            options={SERVICE_INTERVALS.map((item) => ({ value: item.type, label: item.type }))}
          />
          <p className="mt-2 text-[11.5px] leading-relaxed text-slate-500">
            Every {formatKm(rule.intervalKm)} or {rule.intervalMonths} months · {rule.description}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="service-cost">Cost (€)</Label>
            <Input
              id="service-cost"
              type="number"
              inputMode="decimal"
              placeholder="189"
              value={cost}
              onChange={(event) => setCost(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="service-mileage">Mileage at service</Label>
            <Input
              id="service-mileage"
              type="number"
              inputMode="numeric"
              value={mileage}
              onChange={(event) => setMileage(event.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="service-date">Date</Label>
            <Input
              id="service-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="service-notes">Notes</Label>
          <Textarea
            id="service-notes"
            placeholder="Parts used, garage, invoice number…"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
          <p className="text-[11.5px] uppercase tracking-[0.10em] text-[#68707E]">Next due</p>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-num text-lg text-porcelain">{formatKm(schedule.next_due_mileage)}</span>
            <span className="text-xs text-silver">{formatDate(schedule.next_due_date)}</span>
          </div>
        </div>

        {error ? (
          <p className="rounded-xl border border-telemetry-crimson/25 bg-telemetry-crimson/10 px-3 py-2 text-xs text-telemetry-crimson">
            {error}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!activeVehicle}>
            Save service
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
