import spriteRaw from './pieces.svg?raw';

// The sprite (cburnett pieces, CC BY-SA 3.0, via cm-chessboard) is inlined once
// at the app root so <use href="#wk"> works everywhere, including iOS Safari.
const sprite = spriteRaw.replace(/<\?xml[^>]*>/, '');

export function PieceSprite() {
  return (
    <div
      aria-hidden
      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
      dangerouslySetInnerHTML={{ __html: sprite }}
    />
  );
}
