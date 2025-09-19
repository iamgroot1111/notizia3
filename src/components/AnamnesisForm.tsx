import { useState } from 'react';
import type { Anamnesis, TherapyItem, Method } from '../shared/domain';

// Vorschlagslisten (kannst du später auslagern / „selbstlernend“ machen)
const PROBLEM_OPTIONS: { value: string; label: string }[] = [
  { value: 'overweight',     label: 'Übergewicht' },
  { value: 'social_anxiety', label: 'Soziale Angst' },
  { value: 'panic',          label: 'Panik' },
  { value: 'depression',     label: 'Depression' },
  { value: 'sleep',          label: 'Schlafproblem' },
  { value: 'pain',           label: 'Schmerzen' },
  { value: 'self_worth',     label: 'Selbstwert' },
  { value: 'relationship',   label: 'Beziehungen' },
  { value: 'other',          label: 'Sonstige' },
];

const METHOD_LABELS: Record<Method, string> = {
  aufloesende_hypnose: 'Auflösende Hypnose',
  klassische_hypnose:  'Klassische Hypnose',
  coaching:            'Coaching',
  other:               'Sonstige',
};
const METHOD_VALUES: Method[] = ['aufloesende_hypnose','klassische_hypnose','coaching','other'];

function cloneA(a: Anamnesis | undefined): Anamnesis {
  return a ? JSON.parse(JSON.stringify(a)) as Anamnesis : {};
}

export default function AnamnesisForm({
  value,
  onChange,
}: {
  value: Anamnesis | undefined;
  onChange: (next: Anamnesis) => void;
}) {
  const a = value ?? {};

  const [local, setLocal] = useState<Anamnesis>(cloneA(a));

  function commit(patch: Partial<Anamnesis>) {
    const next = { ...local, ...patch };
    setLocal(next);
    onChange(next);
  }

  function addTherapy() {
    const list = [...(local.previous_therapies ?? [])];
    const item: TherapyItem = { type: '', duration: '', completed: false };
    list.push(item);
    commit({ previous_therapies: list });
  }

  function changeTherapy(idx: number, patch: Partial<TherapyItem>) {
    const list = [...(local.previous_therapies ?? [])];
    const cur = list[idx] ?? { type: '', duration: '', completed: false };
    list[idx] = { ...cur, ...patch };
    commit({ previous_therapies: list });
  }

  function removeTherapy(idx: number) {
    const list = [...(local.previous_therapies ?? [])];
    list.splice(idx, 1);
    commit({ previous_therapies: list });
  }

  function addMedication() {
    const meds = [...(local.medications ?? [])];
    meds.push('');
    commit({ medications: meds });
  }

  function changeMedication(idx: number, text: string) {
    const meds = [...(local.medications ?? [])];
    meds[idx] = text;
    commit({ medications: meds });
  }

  function removeMedication(idx: number) {
    const meds = [...(local.medications ?? [])];
    meds.splice(idx, 1);
    commit({ medications: meds });
  }

  return (
    <div className="card" style={{ marginTop: 8 }}>
      <h3 style={{ marginTop: 0 }}>Anamnese (beim Ersttermin)</h3>

      <div className="rowGrid">
        <label>
          Anliegen (Kategorie)
          <select
            className="input"
            value={local.initial_problem_category ?? ''}
            onChange={e => commit({ initial_problem_category: e.target.value || undefined })}
          >
            <option value="">Anliegen wählen</option>
            {PROBLEM_OPTIONS.map(p => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </label>

        <label>
          Beschreibung (Freitext)
          <input
            className="input"
            placeholder="Kurzbeschreibung"
            value={local.initial_problem_text ?? ''}
            onChange={e => commit({ initial_problem_text: e.target.value || undefined })}
          />
        </label>

        <label>
          Geplante Methode
          <select
            className="input"
            value={local.planned_method_text ?? ''}
            onChange={e => commit({ planned_method_text: e.target.value || undefined })}
          >
            <option value="">Methode wählen</option>
            {METHOD_VALUES.map(m => <option key={m} value={METHOD_LABELS[m]}>{METHOD_LABELS[m]}</option>)}
          </select>
        </label>
      </div>

      {/* Bisherige Therapien */}
      <div style={{ marginTop: 10 }}>
        <strong>Bisherige Therapien</strong>
        {(local.previous_therapies ?? []).length === 0 && <div className="hint">Noch keine Einträge.</div>}
        {(local.previous_therapies ?? []).map((t, idx) => (
          <div key={idx} className="row" style={{ alignItems: 'center', gap: 8, marginTop: 6 }}>
            <input
              className="input"
              placeholder="Therapie (z. B. Psychotherapie)"
              value={t.type}
              onChange={e => changeTherapy(idx, { type: e.target.value })}
              style={{ flex: 2 }}
            />
            <input
              className="input"
              placeholder="Dauer (z. B. 6 Monate)"
              value={t.duration ?? ''}
              onChange={e => changeTherapy(idx, { duration: e.target.value })}
              style={{ flex: 1 }}
            />
            <label className="row" style={{ gap: 6 }}>
              <input
                type="checkbox"
                checked={!!t.completed}
                onChange={e => changeTherapy(idx, { completed: e.target.checked })}
              />
              abgeschlossen
            </label>
            <button className="btn" onClick={() => removeTherapy(idx)}>Entfernen</button>
          </div>
        ))}
        <div className="actions" style={{ marginTop: 6 }}>
          <button className="btn" onClick={addTherapy}>+ hinzufügen</button>
        </div>
      </div>

      {/* Medikamente */}
      <div style={{ marginTop: 10 }}>
        <strong>Medikamente</strong>
        {(local.medications ?? []).length === 0 && <div className="hint">Keine Medikamente erfasst.</div>}
        {(local.medications ?? []).map((m, idx) => (
          <div key={idx} className="row" style={{ gap: 8, marginTop: 6 }}>
            <input
              className="input"
              placeholder="Name"
              value={m}
              onChange={e => changeMedication(idx, e.target.value)}
              style={{ flex: 1 }}
            />
            <button className="btn" onClick={() => removeMedication(idx)}>Entfernen</button>
          </div>
        ))}
        <div className="actions" style={{ marginTop: 6 }}>
          <button className="btn" onClick={addMedication}>+ hinzufügen</button>
        </div>
      </div>
    </div>
  );
}
