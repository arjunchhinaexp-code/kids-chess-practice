import { useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Board, type BoardArrow } from '../../board/Board';
import { MiniBoard } from '../../board/MiniBoard';
import { getOpening } from '../../content/openings';
import { describeMove, shortMove, type Square } from '../../engine/chessUtil';
import { linesThrough, moveColor, pathTo, type Opening, type TreeNode } from '../../engine/openingTree';
import { mastery } from '../../engine/leitner';
import { lineKey, useReviews, useSettings, useStore } from '../../data/store';
import { TopBar } from '../../ui/TopBar';
import { sound } from '../../ui/sound';
import { KIND_LABEL, MASTERY_LABEL } from './kinds';
import { ChapterList } from './ChapterList';

function moveTag(op: Opening, n: TreeNode): { label: string; cls: string } {
  if (n.mistake) return { label: 'Mistake!', cls: 'tag-red' };
  if (n.key) return { label: 'Key move', cls: 'tag-gold' };
  if (n.color !== op.side) return { label: 'Opponent', cls: 'tag-orange' };
  const kinds = linesThrough(op, n).map((l) => l.kind);
  return kinds.includes('main') ? { label: 'Main line', cls: 'tag-green' } : { label: 'Also good', cls: 'tag-blue' };
}

export function Explorer() {
  const { openingId = '' } = useParams();
  const op = getOpening(openingId);
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const settings = useSettings();
  const updateSettings = useStore((s) => s.updateSettings);
  const reviews = useReviews();
  const [flash, setFlash] = useState<string | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  if (!op) return <div className="page">Opening not found.</div>;
  const node = op.nodesById.get(params.get('n') ?? '') ?? op.root;
  const go = (n: TreeNode | null | undefined) => {
    if (!n) return;
    setFlash(null);
    setParams(n.id ? { n: n.id } : {}, { replace: true });
    if (n.move) (n.move.captured ? sound.capture : sound.move)();
    // On phones the cards sit below the board: bring the board back into view.
    if (window.scrollY > 0 && window.matchMedia('(max-aspect-ratio: 1/1)').matches)
      window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const arrows: BoardArrow[] = node.children.map((c) => ({
    from: c.from!,
    to: c.to!,
    color: moveColor(op, c),
    id: c.id,
    width: node.children.length > 3 ? 14 : 18,
  }));

  function onMove(from: Square, to: Square) {
    const child = node.children.find((c) => c.from === from && c.to === to);
    if (child) go(child);
    else {
      sound.bad();
      setFlash(
        node.children.length
          ? 'That move is not in these lines. Follow one of the arrows!'
          : 'This is the end of the line. Go back to explore another branch.',
      );
    }
  }

  const path = pathTo(node);
  const lines = linesThrough(op, node);
  const orientation = op.side === 'w' ? 'white' : 'black';

  return (
    <div className="page explorer">
      <TopBar
        title={`${op.emoji} ${op.name}`}
        back="/openings"
        right={
          <Link className="btn small" to={`/openings/${op.id}/map`}>
            🗺️ Map
          </Link>
        }
      />
      <div className="split">
        <div className="board-col">
          <Board
            fen={node.fen}
            orientation={orientation}
            movable="both"
            onMove={onMove}
            arrows={arrows}
            onArrowClick={(a) => go(op.nodesById.get(a.id!))}
            lastMove={node.from ? [node.from, node.to!] : null}
            highlights={node.mistake ? [{ square: node.to!, color: 'rgba(229,57,53,0.45)' }] : []}
          />
          <div className="nav-row">
            <button className="btn" onClick={() => go(op.root)} disabled={!node.parent} aria-label="Start">
              ⏮
            </button>
            <button className="btn" onClick={() => go(node.parent)} disabled={!node.parent} aria-label="Back">
              ◀
            </button>
            <button
              className="btn"
              onClick={() => go(node.children[0])}
              disabled={!node.children.length}
              aria-label="Forward"
            >
              ▶
            </button>
          </div>
          <Legend />
        </div>

        <div
          className="panel-col"
          onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
          onTouchEnd={(e) => {
            const t = touch.current;
            if (!t) return;
            const dx = e.changedTouches[0].clientX - t.x;
            const dy = e.changedTouches[0].clientY - t.y;
            if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx > 0 ? node.parent : node.children[0]);
            touch.current = null;
          }}
        >
          {flash && <div className="flash">{flash}</div>}

          <section className="card caption">
            {node.move ? (
              <>
                <div className="caption-move">
                  <span className={`dot ${node.color === 'w' ? 'dot-w' : 'dot-b'}`} />
                  {describeMove(node.move)}
                </div>
                {node.note && <p className="note">{node.note}</p>}
              </>
            ) : (
              <>
                <p className="note">{op.summary}</p>
                <ul className="ideas">
                  {op.ideas.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
                <p className="hint">Tap an arrow on the board (or one of the cards below) to start exploring.</p>
              </>
            )}
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.showNotation}
                onChange={(e) => updateSettings({ showNotation: e.target.checked })}
              />
              Show chess notation
            </label>
            {settings.showNotation && path.length > 0 && (
              <div className="notation">
                {path.map((n, i) => (
                  <button key={n.id} className={`san ${n === node ? 'current' : ''}`} onClick={() => go(n)}>
                    {i % 2 === 0 ? `${i / 2 + 1}. ` : ''}
                    {n.san}
                  </button>
                ))}
              </div>
            )}
          </section>

          {node.children.length > 0 && (
            <section>
              <h2 className="section-title">{node.children.length === 1 ? 'Next move' : 'Choose a branch'}</h2>
              <div className="move-cards">
                {node.children.map((c) => {
                  const tag = moveTag(op, c);
                  const names = linesThrough(op, c).map((l) => l.name);
                  return (
                    <button key={c.id} className="move-card" onClick={() => go(c)}>
                      <MiniBoard
                        fen={node.fen}
                        orientation={orientation}
                        arrow={{ from: c.from!, to: c.to!, color: moveColor(op, c) }}
                      />
                      <div className="move-card-body">
                        <span className={`tag ${tag.cls}`}>{tag.label}</span>
                        <strong>{shortMove(c.move!)}</strong>
                        <small>
                          {names.slice(0, 2).join(' · ')}
                          {names.length > 2 ? ` +${names.length - 2} more` : ''}
                        </small>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {!node.parent && <ChapterList op={op} />}
          {node.parent && (
          <section>
            <h2 className="section-title">Lines from here</h2>
            <ul className="line-list">
              {lines.map((l) => {
                const m = mastery(reviews[lineKey(op.id, l.id)]);
                return (
                  <li key={l.id} className="line-item">
                    <div>
                      <span className={`mastery-dot m-${m}`} title={MASTERY_LABEL[m]} />
                      <strong>{l.name}</strong>
                      <span className={`tag tag-kind-${l.kind}`}>{KIND_LABEL[l.kind]}</span>
                      <p>{l.summary}</p>
                    </div>
                    <div className="line-actions">
                      <button className="btn small" onClick={() => nav(`/openings/${op.id}/line/${l.id}/watch`)}>
                        ▶ Watch
                      </button>
                      <button
                        className="btn small primary"
                        onClick={() => nav(`/openings/${op.id}/line/${l.id}/guided`)}
                      >
                        Practise
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
          )}
        </div>
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="legend">
      <span>
        <i style={{ background: '#43a047' }} /> main
      </span>
      <span>
        <i style={{ background: '#1e88e5' }} /> also good
      </span>
      <span>
        <i style={{ background: '#fb8c00' }} /> opponent
      </span>
      <span>
        <i style={{ background: '#e53935' }} /> mistake
      </span>
      <span>
        <i style={{ background: '#f9a825' }} /> key move
      </span>
    </div>
  );
}
