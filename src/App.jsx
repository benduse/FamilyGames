import { useEffect, useState } from 'react';

const STORAGE_KEY = 'family-games:v1';

function loadGames() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function totals(game) {
  return game.players.map((_, i) =>
    game.rounds.reduce((sum, round) => sum + (Number(round[i]) || 0), 0)
  );
}

function leaderIndexes(game) {
  if (game.rounds.length === 0) return [];
  const t = totals(game);
  const best = game.lowestWins ? Math.min(...t) : Math.max(...t);
  return t.flatMap((v, i) => (v === best ? [i] : []));
}

export default function App() {
  const [games, setGames] = useState(loadGames);
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
    } catch {
      /* storage unavailable: keep working in memory */
    }
  }, [games]);

  const updateGame = (id, change) =>
    setGames((gs) => gs.map((g) => (g.id === id ? { ...g, ...change(g) } : g)));

  const openGame = games.find((g) => g.id === openId);

  return (
    <div className="app">
      <header>
        <h1 onClick={() => { setOpenId(null); setCreating(false); }}>🎲 Family Games</h1>
      </header>
      <main>
        {creating ? (
          <NewGame
            onCancel={() => setCreating(false)}
            onCreate={(game) => {
              setGames((gs) => [game, ...gs]);
              setCreating(false);
              setOpenId(game.id);
            }}
          />
        ) : openGame ? (
          <Scorecard
            game={openGame}
            onBack={() => setOpenId(null)}
            onChange={(change) => updateGame(openGame.id, change)}
            onDelete={() => {
              if (!confirm(`Delete "${openGame.name}"?`)) return;
              setGames((gs) => gs.filter((g) => g.id !== openGame.id));
              setOpenId(null);
            }}
          />
        ) : (
          <GameList games={games} onOpen={setOpenId} onNew={() => setCreating(true)} />
        )}
      </main>
    </div>
  );
}

function GameList({ games, onOpen, onNew }) {
  return (
    <>
      <button className="primary wide" onClick={onNew}>+ New game</button>
      {games.length === 0 ? (
        <p className="muted">No games yet. Start one to keep score.</p>
      ) : (
        <ul className="list">
          {games.map((g) => {
            const leaders = leaderIndexes(g).map((i) => g.players[i]);
            return (
              <li key={g.id} onClick={() => onOpen(g.id)}>
                <div>
                  <strong>{g.name}</strong>
                  <div className="muted small">
                    {new Date(g.createdAt).toLocaleDateString()} · {g.players.join(', ')}
                  </div>
                </div>
                <div className="small right">
                  {g.finished ? '🏆 ' : ''}
                  {leaders.length ? leaders.join(' & ') : '—'}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function NewGame({ onCreate, onCancel }) {
  const [name, setName] = useState('');
  const [players, setPlayers] = useState(['', '']);
  const [lowestWins, setLowestWins] = useState(false);

  const names = players.map((p) => p.trim()).filter(Boolean);
  const valid = name.trim() && names.length >= 2;

  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    onCreate({
      id: crypto.randomUUID(),
      name: name.trim(),
      players: names,
      lowestWins,
      rounds: [],
      finished: false,
      createdAt: new Date().toISOString(),
    });
  };

  return (
    <form onSubmit={submit} className="card">
      <h2>New game</h2>
      <label>
        Game
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Uno" />
      </label>

      <fieldset>
        <legend>Players</legend>
        {players.map((p, i) => (
          <div className="row" key={i}>
            <input
              value={p}
              placeholder={`Player ${i + 1}`}
              onChange={(e) => setPlayers(players.map((x, j) => (j === i ? e.target.value : x)))}
            />
            {players.length > 2 && (
              <button type="button" onClick={() => setPlayers(players.filter((_, j) => j !== i))}>✕</button>
            )}
          </div>
        ))}
        <button type="button" onClick={() => setPlayers([...players, ''])}>+ Add player</button>
      </fieldset>

      <label className="check">
        <input type="checkbox" checked={lowestWins} onChange={(e) => setLowestWins(e.target.checked)} />
        Lowest score wins
      </label>

      <div className="row">
        <button type="button" onClick={onCancel}>Cancel</button>
        <button className="primary" disabled={!valid}>Start game</button>
      </div>
    </form>
  );
}

function Scorecard({ game, onBack, onChange, onDelete }) {
  const t = totals(game);
  const leaders = leaderIndexes(game);

  const setScore = (r, p, value) =>
    onChange((g) => ({
      rounds: g.rounds.map((round, i) => (i === r ? round.map((v, j) => (j === p ? value : v)) : round)),
    }));

  return (
    <div className="card">
      <button className="link" onClick={onBack}>← All games</button>
      <h2>{game.name}</h2>
      <p className="muted small">
        {game.lowestWins ? 'Lowest' : 'Highest'} score wins · {game.finished ? 'Finished' : 'In progress'}
      </p>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Round</th>
              {game.players.map((p, i) => (
                <th key={i} className={leaders.includes(i) ? 'leader' : ''}>{p}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {game.rounds.map((round, r) => (
              <tr key={r}>
                <td>{r + 1}</td>
                {round.map((v, p) => (
                  <td key={p}>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={v}
                      disabled={game.finished}
                      onChange={(e) => setScore(r, p, e.target.value.replace(/[^0-9-]/g, ''))}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th>Total</th>
              {t.map((v, i) => (
                <th key={i} className={leaders.includes(i) ? 'leader' : ''}>
                  {leaders.includes(i) ? '👑 ' : ''}{v}
                </th>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="row">
        {!game.finished && (
          <button
            className="primary"
            onClick={() => onChange((g) => ({ rounds: [...g.rounds, g.players.map(() => '')] }))}
          >
            + Add round
          </button>
        )}
        <button onClick={() => onChange((g) => ({ finished: !g.finished }))}>
          {game.finished ? 'Reopen' : 'Finish game'}
        </button>
        <button className="danger" onClick={onDelete}>Delete</button>
      </div>
    </div>
  );
}
