import type { Dict } from '../types';

export const el: Dict = {
  name: 'Ελληνικά',
  tagline: 'Η ιδιοκτησία, με ηρεμία',
  nav: {
    overview: 'Επισκόπηση',
    maintenance: 'Συντήρηση',
    fuel: 'Καύσιμα και διαδρομές',
    garage: 'Γκαράζ',
    account: 'Λογαριασμός',
  },
  actions: {
    logFuel: 'Καταγραφή ανεφοδιασμού',
    logService: 'Καταγραφή σέρβις',
    addVehicle: 'Προσθήκη οχήματος',
    save: 'Αποθήκευση',
    cancel: 'Άκυρο',
    signOut: 'Αποσύνδεση',
    goPro: 'Μετάβαση σε Pro',
    redeem: 'Ενεργοποίηση',
    startFree: 'Ξεκινήστε δωρεάν',
  },
  plan: {
    free: 'Δωρεάν λογαριασμός',
    pro: 'Μέλος Pro',
    lifetimeActive: "Pro εφ' όρου ζωής ενεργό",
    accessCode: 'Κωδικός πρόσβασης',
    accessCodeHint:
      'Επαληθεύεται στους διακομιστές μας. Ο κωδικός ξεκλειδώνει Pro εφ\' όρου ζωής σε αυτόν τον λογαριασμό.',
    checking: 'Έλεγχος…',
  },
  upgrade: {
    annual: 'Ετήσια',
    monthly: 'Μηνιαία',
    perMonth: 'τον μήνα',
    perYear: 'τον χρόνο',
  },
  service: {
    oil: 'Λάδι και φίλτρο κινητήρα',
    filters: 'Φίλτρα αέρα και καμπίνας',
    brakes: 'Τακάκια και υγρό φρένων',
    timing: 'Ιμάντας / καδένα χρονισμού',
    inspection: 'Τεχνικός έλεγχος (ΚΤΕΟ)',
  },
  units: {
    km: 'χλμ',
    fuelEconomy: 'λ/100 χλμ',
  },
  language: {
    label: 'Γλώσσα',
    search: 'Αναζήτηση γλωσσών',
    noResults: 'Καμία γλώσσα δεν ταιριάζει',
  },
  purchase: {
    price: "Τιμή αγοράς",
    hint: "Χρησιμοποιείται για την εκτίμηση της τρέχουσας αγοραίας αξίας και της απόσβεσης.",
    mileage: "Χιλιόμετρα κατά την αγορά",
    mileageHint: "Άφησέ το κενό αν το αγόρασες με τα τρέχοντα χιλιόμετρα.",
    currentMileage: "Τρέχοντα χιλιόμετρα (km)",
    addPrice: "Προσθήκη τιμής αγοράς",
  },
  vehicles: { one: 'όχημα', other: 'οχήματα' },
};
