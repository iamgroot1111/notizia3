import { useEffect, useMemo, useState } from 'react';
import type { Client, Gender, Anamnesis } from '../shared/domain';
import AnamnesisForm from '../components/AnamnesisForm';
import { storage } from '../shared/storage';

/* ---------- Temporäre Persistenz für Anamnese (bis Storage erweitert ist) ---------- */
const ANA_KEY = 'notizia_anamnesis_by_client_v1';

function anaLoadMap(): Record<string, Anamnesis> {
  try { return JSON.parse(localStorage.getItem(ANA_KEY) || '{}'); } catch { return {}; }
}
function anaSave(id: number, a: Anamnesis) {
  const m = anaLoadMap();
  m[String(id)] = a;
  localStorage.setItem(ANA_KEY, JSON.stringify(m));
}
function anaGet(id: number): Anamnesis | undefined {
  const m = anaLoadMap();
  return m[String(id)];
}

/* ------------------------------------ Page ------------------------------------ */

export default function ClientsPage() {
  // Daten
  const [clients, setClients] = useState<Client[]>([]);

  // Neu anlegen
  const [name, setName] = useState('');
  const [newGender, setNewGender] = useState<Gender>('w');
  const [newAge, setNewAge] = useState<string>('');
  const [anamnesis, setAnamnesis] = useState<Anamnesis>({});

  // Suche
  const [query, setQuery] = useState('');

  // Auswahl / Inline-Kartei
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Edit-Modus für die Kartei
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editGender, setEditGender] = useState<Gender>('w');
  const [editAge, setEditAge] = useState<string>('');
  const [editAnamnesis, setEditAnamnesis] = useState<Anamnesis>({});

  /* ---------------------- Helpers ---------------------- */

  async function refresh() {
    const list = await storage.listClients();
    // neue Referenz erzwingen -> sicheres Re-Rendern
    setClients(Array.isArray(list) ? list.map(c => ({ ...c })) : []);
  }

  useEffect(() => { refresh(); }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(c => (c.name ?? '').toLowerCase().includes(q));
  }, [clients, query]);

  function openCard(c: Client) {
    setSelectedId(c.id);
    setIsEditing(false);
    // Felder für potentielles Edit vorbereiten
    setEditName(c.name);
    setEditGender((c.gender ?? 'w') as Gender);
    setEditAge(c.age != null ? String(c.age) : '');
    setEditAnamnesis(anaGet(c.id) ?? c.anamnesis ?? {});
    // sanft scrollen
    setTimeout(() => {
      document.getElementById(`client-${c.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  }

  async function createClient() {
    const before = await storage.listClients();
    if (!name.trim()) { alert('Bitte Name eingeben.'); return; }

    await storage.addClient(
      name.trim(),
      newGender,
      newAge === '' ? null : Number(newAge)
    );

    const after = await storage.listClients();
    setClients(after.map(c => ({ ...c })));

    // neu erstellten Client heuristisch finden (ID, die es vorher nicht gab)
    const beforeIds = new Set(before.map(c => c.id));
    const created =
      after.find(c => !beforeIds.has(c.id) && c.name === name.trim()) ??
      after[after.length - 1];

    if (created) {
      // Anamnese vorläufig sichern
      anaSave(created.id, anamnesis);
      openCard(created);
    }

    setName(''); setNewGender('w'); setNewAge(''); setAnamnesis({});
  }

  async function deleteSelected(id: number) {
    if (!confirm('Klienten wirklich löschen?')) return;
    await storage.deleteClient(id);
    await refresh();
    setSelectedId(null);
  }

  async function saveEdit(id: number) {
    await storage.updateClient(
      id,
      editName.trim() || '(ohne Namen)',
      editGender,
      editAge === '' ? null : Number(editAge)
    );
    anaSave(id, editAnamnesis);
    await refresh();
    setIsEditing(false);
  }

  /* ------------------------------------ UI ------------------------------------ */

  return (
    <section className="card" style={{ display: 'grid', gap: 12 }}>
      <h1 style={{ marginTop: 0 }}>Klienten</h1>

      {/* Neu anlegen */}
      <div className="card" style={{ background: '#f4faf5' }}>
        <h2 style={{ marginTop: 0 }}>Klient anlegen</h2>

        <div className="formGrid">
          <label>
            Name
            <input className="input" placeholder="Klientenname"
                   value={name} onChange={e => setName(e.target.value)} />
          </label>

          <div className="field">
            <span>Geschlecht</span>
            <div className="row" style={{ alignItems: 'center' }}>
              <label><input type="radio" name="gender" checked={newGender==='w'} onChange={()=>setNewGender('w')} /> weiblich</label>
              <label><input type="radio" name="gender" checked={newGender==='m'} onChange={()=>setNewGender('m')} /> männlich</label>
              <label><input type="radio" name="gender" checked={newGender==='d'} onChange={()=>setNewGender('d')} /> divers</label>
            </div>
          </div>

          <label>
            Alter
            <input className="input" type="number" min={0} placeholder="z. B. 35"
                   value={newAge} onChange={(e)=>setNewAge(e.target.value)} />
          </label>
        </div>

        <AnamnesisForm value={anamnesis} onChange={setAnamnesis} />

        <div className="actions">
          <button className="btn btnPrimary" onClick={createClient}>Anlegen</button>
        </div>
      </div>

      {/* Suche */}
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Klient suchen</h2>
        <div className="row">
          <label style={{ flex: 1 }}>
            Name
            <input className="input" placeholder="Name"
                   value={query} onChange={e => setQuery(e.target.value)} />
          </label>
        </div>
        <div className="hint" style={{ marginTop: 6 }}>
          {visible.length} Klient{visible.length === 1 ? '' : 'en'}
        </div>

        <ul className="list" style={{ marginTop: 8 }}>
          {visible.map(c => (
            <li key={c.id} className="item" id={`client-${c.id}`}>
              <div className="row" style={{ alignItems: 'center' }}>
                <a href={`#clients?id=${c.id}`} onClick={(e)=>{e.preventDefault(); openCard(c);}}>
                  <strong>#{c.id} {c.name}</strong>
                </a>
                <span className="hint">· {c.gender ?? '–'} · {c.age ?? '–'} J.</span>
                <div className="actions" style={{ marginLeft: 'auto' }}>
                  <a className="btn" href={`#sessions?client=${c.id}`}>Zu den Sitzungen</a>
                  <button className="btn" onClick={() => openCard(c)}>Zur Klientenkartei</button>
                  {/* Der alte Löschen-Button in der Liste fällt weg */}
                </div>
              </div>

              {/* --- Inline-Kartei direkt hinter dem Eintrag --- */}
              {selectedId === c.id && (
                <div className="cardSection" style={{ marginTop: 10 }}>
                  <h3 style={{ marginTop: 0 }}>Klient #{c.id} – Klientenkartei</h3>

                  {!isEditing ? (
                    <>
                      <div className="detailsGrid">
                        <div><strong>Name</strong>{c.name}</div>
                        <div><strong>Geschlecht</strong>{c.gender ?? '–'}</div>
                        <div><strong>Alter</strong>{c.age ?? '–'}</div>
                      </div>

                      <div className="cardSection" style={{ marginTop: 10 }}>
                        <strong style={{ display: 'block', marginBottom: 6 }}>Anamnese</strong>
                        {renderAnamnesis(anaGet(c.id) ?? c.anamnesis)}
                      </div>

                      <div className="actions" style={{ marginTop: 10 }}>
                        <a className="btn" href={`#sessions?client=${c.id}`}>Zu den Sitzungen</a>
                        <button className="btn btnPrimary" onClick={() => { // Edit starten
                          setIsEditing(true);
                          setEditName(c.name);
                          setEditGender((c.gender ?? 'w') as Gender);
                          setEditAge(c.age != null ? String(c.age) : '');
                          setEditAnamnesis(anaGet(c.id) ?? c.anamnesis ?? {});
                        }}>Bearbeiten</button>
                        <button className="btn btnDanger" onClick={() => deleteSelected(c.id)}>Löschen</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="rowGrid">
                        <label>
                          Name
                          <input className="input" value={editName} onChange={e=>setEditName(e.target.value)} />
                        </label>

                        <div className="field">
                          <span>Geschlecht</span>
                          <div className="row" style={{ alignItems: 'center' }}>
                            <label><input type="radio" name="editGender" checked={editGender==='w'} onChange={()=>setEditGender('w')} /> weiblich</label>
                            <label><input type="radio" name="editGender" checked={editGender==='m'} onChange={()=>setEditGender('m')} /> männlich</label>
                            <label><input type="radio" name="editGender" checked={editGender==='d'} onChange={()=>setEditGender('d')} /> divers</label>
                          </div>
                        </div>

                        <label>
                          Alter
                          <input className="input" type="number" min={0} value={editAge} onChange={e=>setEditAge(e.target.value)} />
                        </label>
                      </div>

                      <AnamnesisForm value={editAnamnesis} onChange={setEditAnamnesis} />

                      <div className="actions" style={{ marginTop: 10 }}>
                        <button className="btn btnPrimary" onClick={() => saveEdit(c.id)}>Speichern</button>
                        <button className="btn" onClick={() => { setIsEditing(false); }}>Abbrechen</button>
                        <button className="btn btnDanger" onClick={() => deleteSelected(c.id)}>Löschen</button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </li>
          ))}

          {visible.length === 0 && <li className="hint">Keine Ergebnisse.</li>}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Anzeige-Helfer für Anamnese ---------- */

function renderAnamnesis(a?: Anamnesis) {
  const dash = (v?: string | null) => (v && v.trim() ? v : '–');
  const labelOf = (cat?: string) => {
    const m: Record<string,string> = {
      overweight:'Übergewicht', social_anxiety:'Soziale Angst', panic:'Panik',
      depression:'Depression', sleep:'Schlafproblem', pain:'Schmerzen',
      self_worth:'Selbstwert', relationship:'Beziehungen', other:'Sonstige'
    };
    return cat ? (m[cat] ?? cat) : '–';
    };
  const therapies = a?.previous_therapies ?? [];
  const meds = a?.medications ?? [];

  return (
    <div className="detailsGrid">
      <div><strong>Anliegen (Kategorie)</strong>{labelOf(a?.initial_problem_category)}</div>
      <div><strong>Beschreibung</strong>{dash(a?.initial_problem_text)}</div>
      <div><strong>Geplante Methode</strong>{dash(a?.planned_method_text)}</div>
      <div>
        <strong>Bisherige Therapien</strong>
        {therapies.length === 0 ? '–' : (
          <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
            {therapies.map((t, i) => (
              <li key={i}>
                {t.type || 'Therapie'}{t.duration ? ` · ${t.duration}` : ''}{t.completed ? ' · abgeschlossen' : ''}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <strong>Medikamente</strong>
        {meds.length === 0 ? '–' : meds.join(', ')}
      </div>
    </div>
  );
}
