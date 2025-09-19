// ---- Grundtypen ------------------------------------------------------------

export type Gender = 'w' | 'm' | 'd';

export type Method =
  | 'aufloesende_hypnose'
  | 'klassische_hypnose'
  | 'coaching'
  | 'other';

// ---- Anamnese --------------------------------------------------------------

export type TherapyItem = {
  type: string;                // z. B. "Psychotherapie", "Physio"
  duration?: string;           // Freitext: "6 Monate", "10 Sitzungen"
  completed?: boolean;         // abgeschlossen?
};

export type Anamnesis = {
  initial_problem_category?: string;  // "panic" | "depression" | ...
  initial_problem_text?: string;      // Freitext-Beschreibung
  planned_method_text?: string;       // geplante Methode (Freitext / Vorschlag)
  previous_therapies?: TherapyItem[]; // Liste bisheriger Therapien
  medications?: string[];             // einfache Medikamentenliste
};

// ---- Domänenobjekte --------------------------------------------------------

export type Client = {
  id: number;
  name: string;
  gender?: Gender | null;
  age?: number | null;
  // Optional – bis Storage erweitert ist, kommt das (vorübergehend) aus localStorage
  anamnesis?: Anamnesis;
};

export type Case = {
  id: number;
  client_id: number;
  problem_category: string;         // z. B. "panic"
  problem_text?: string | null;     // Freitext
  started_at: string;               // ISO
  status?: string | null;           // "open" | "closed" | ...
};

export type Session = {
  id: number;
  case_id: number;
  started_at: string;               // ISO
  method: Method;
  duration_min?: number | null;
  sud_before?: number | null;
  sud_after?: number | null;
};
