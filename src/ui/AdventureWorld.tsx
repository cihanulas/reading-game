import { MAPS, tileKey, type AdventureState } from '../core/adventure';
import { REGIONS, type MarshRoute, type Region } from '../core/adventureQuestions';

type Palette = {
  grass: [string, string, string];
  path: [string, string, string];
  sky: string;
  peak: string;
  ridge: string;
  crystal: string;
};

const palettes: Record<Region, Palette> = {
  forest: {
    grass: ['#7abb71', '#307d62', '#235c51'], path: ['#d3bd82', '#9d805f', '#715a54'],
    sky: '#9de3d5', peak: '#7fc7b0', ridge: '#4e9e89', crystal: '#78fbdc',
  },
  marsh: {
    grass: ['#84a66a', '#526d57', '#374c4a'], path: ['#aeb776', '#7b8058', '#555744'],
    sky: '#89b6bf', peak: '#779ca6', ridge: '#506d80', crystal: '#91d9ff',
  },
  ruins: {
    grass: ['#9985a6', '#655477', '#483953'], path: ['#d6a88c', '#9b6d79', '#69516d'],
    sky: '#f0b096', peak: '#cc8f9c', ridge: '#a27197', crystal: '#ffe391',
  },
};

function Block({ colors, height = 15 }: { colors: Palette['grass']; height?: number }) {
  return <>
    <path d={`M-30 0 0 15 V${15 + height} L-30 ${height}Z`} fill={colors[1]} />
    <path d={`M0 15 30 0 V${height} L0 ${15 + height}Z`} fill={colors[2]} />
    <path d="M0-15 30 0 0 15-30 0Z" fill={colors[0]} />
  </>;
}

function Landmark({ region, variant }: { region: Region; variant: number }) {
  if (region === 'ruins') return <g>
    <path d="M-21 1 4-10 23 0 0 12Z" fill="#58445a" opacity=".4" />
    <path d={`M-11 0v-${variant ? 27 : 42}l11-6 12 6V0L0 6Z`} fill="#715b7d" />
    <path d={`M-11 -${variant ? 27 : 42} 0 -${variant ? 33 : 48} 12 -${variant ? 27 : 42} 0 -${variant ? 21 : 36}Z`} fill="#c1aec2" />
    <path d="M-11-3 0 3V-2l-11-6ZM3-10l9-5v-4l-9 5Z" fill="#aa8da5" />
    <path d="M-23 4l8-5 8 4-8 5Zm34 3 8-4 5 3-8 4Z" fill="#a590a6" />
  </g>;
  if (region === 'marsh') return <g>
    <path d="M-21 1 0-9 22 2 0 12Z" fill="#375748" opacity=".5" />
    <path d="M-15 1v-21m6 22v-33m7 30v-22m13 24v-28m6 26v-18" fill="none" stroke="#394e3d" strokeWidth="3" />
    <path d="M-17-23h4v8h-4Zm6-13h4v9h-4Zm20 5h4v9H9Zm6 12h4v7h-4Z" fill="#c68e58" />
    <path d="M-6 4l-8-10 12 5 5-15 4 15 12-4-9 9Z" fill="#679d69" />
  </g>;
  return <g transform={variant ? 'scale(.82)' : undefined}>
    <ellipse rx="23" ry="9" fill="#275f4f" opacity=".35" />
    <path d="M-5-26v26L0 3l6-3v-26Z" fill="#775747" />
    <path d="M0-55 22-29 12-19 25-12 0 1-24-12-11-20-20-30Z" fill="#2f875b" />
    <path d="M0-55v56l25-13-13-7 10-10Z" fill="#226b54" />
    <path d="M0-55 13-38 0-30-13-38Z" fill="#96d183" />
    <path d="M-16-9l7-3 5 2-7 4Zm6-23 5-7 4 4-4 5Z" fill="#78ba70" />
  </g>;
}

export function ExplorerSprite({ colors, traveler = false }: { colors: [string, string]; traveler?: boolean }) {
  return <g>
    <ellipse rx="14" ry="6" fill="#202c39" opacity=".32" />
    <g className="adventure-sprite">
      <path d="M-9-11h7V0l-7-2Zm11 0h7v10l-7 2Z" fill="#273447" />
      <path d="m-11-25 12 4 10-5v15L1-6l-12-5Z" fill={colors[0]} />
      <path d="M1-21 11-26v15L1-6Z" fill={colors[1]} />
      <path d="M-14-23l5 2v10l-5-2Zm24 2 5-2v10l-5 2Z" fill="#f3bd8d" />
      <path d="M-10-37 1-41l10 4v11L1-21l-11-5Z" fill="#ffd1a0" />
      <path d="m1-32 10-5v11L1-21Z" fill="#d79168" />
      <path d={traveler ? 'M-15-39 1-46l14 7-14 8Z' : 'M-11-39 1-45l11 6-11 7-12-3Z'} fill={traveler ? '#344a55' : '#f5cb6b'} />
      <path d="M-7-32h2v3h-2Zm4 1h2v3h-2Z" fill="#25313f" />
      <path d="M-11-19 0-14v3l-11-5Z" fill={traveler ? '#f5dd9a' : '#fff1be'} />
    </g>
  </g>;
}

function Portal({ open, castle }: { open: boolean; castle: boolean }) {
  const light = open ? '#a4f6df' : '#80697d';
  return <g>
    <path d="m-27 4 27-14 27 14L0 18Z" fill="#665b75" />
    {castle && <path d="M-24 0v-44h5v5h5v-5h6v18H8v-18h6v5h5v-5h5V0L0 12Z" fill="#aa8da8" />}
    <path d="M-20 1v-27l9-11H11l9 11V1L8 7v-30l-8-5-8 5V7Z" fill="#766783" />
    <path d="M-20-26l9-11H11l9 11-5 4-6-9H-9l-6 9Z" fill="#d8bebd" />
    <path d="M-8 7v-30l8-5 8 5V7L0 11Z" fill={light} opacity={open ? '.9' : '.5'} />
    {open && <path className="adventure-glimmer" d="M0-24 3-13 0-6-3-13Z" fill="#fff9d6" />}
  </g>;
}

function Lantern({ route }: { route: MarshRoute }) {
  const light = route === 'A' ? '#ffe29a' : '#9fe5ff';
  return <g>
    <path d="M-25 0 0-12 25 0 0 12Z" fill={light} opacity=".42" />
    <path d="M-15 2v-32h4V2Z" fill="#584749" />
    <circle className="adventure-glimmer" cx="-13" cy="-32" r="13" fill={light} opacity=".5" />
    <path d="m-20-35 7-5 7 5v9h-14Z" fill={light} stroke="#584749" strokeWidth="2" />
    <rect x="3" y="-25" width="17" height="16" rx="3" fill="#213c46" stroke={light} />
    <text x="11.5" y="-13" textAnchor="middle" fill="#fffdf7" fontSize="11" fontWeight="800">{route}</text>
  </g>;
}

function LanternCabin() {
  return <g>
    <path d="M-21-26 0-35 22-25V1L0 12-21 1Z" fill="#946d55" />
    <path d="M0-15 22-25V1L0 12Z" fill="#654d46" />
    <path d="M-26-26 0-48 24-37 26-23 0-10Z" fill="#49647a" />
    <path d="M0-48 24-37 26-23 0-10Z" fill="#365064" />
    <path d="m-13-15 8 4V8l-8-4Z" fill="#e5b673" />
    <path d="m8-10 8-4v8l-8 4Z" fill="#a5dcf4" />
  </g>;
}

export function AdventureWorld({ game, label }: { game: AdventureState; label: string }) {
  const region = REGIONS[game.region];
  const palette = palettes[region];
  const open = game.completed > game.region;
  const tiles = MAPS[game.region].flatMap((row, y) => [...row].map((tile, x) => ({ tile, x, y })))
    .sort((a, b) => a.x + a.y - b.x - b.y);
  const point = (x: number, y: number) => [218 + (x - y) * 30, 118 + (x + y) * 15];

  return (
    <svg key={region} className="adventure-world" viewBox="0 0 470 365" role="img" aria-label={label}>
      <path d="M0 0h470v365H0Z" fill={palette.sky} />
      <circle cx="368" cy="72" r="44" fill="#ffefbb" opacity=".75" />
      <path d="M0 92h53v-8h26v-8h28v8h27v8h35v9H0Zm283-42h27v-8h24v8h24v8h-75Z" fill="#fffcef" opacity=".48" />
      <path d="M0 161 61 81l37 53 44-31 70 72 56-46 60 41 45-52 97 55v192H0Z" fill={palette.peak} />
      <path d="M0 222l62-63 63 48 59-36 72 59 59-34 60 26 95-58v201H0Z" fill={palette.ridge} />
      <path d="m23 306 61-30 48 24-60 31Z m288 9 83-42 61 29-83 42Z" fill="#284c62" opacity=".13" />
      <path d="M218 139 458 251 222 347 8 245Z" fill="#293448" opacity=".21" />
      {tiles.map(({ tile, x, y }) => {
        const [px, py] = point(x, y);
        const key = tileKey(x, y);
        const player = game.position.x === x && game.position.y === y;
        const water = tile === '~';
        const wall = tile === '#';
        const variant = (x * 7 + y * 11) % 4;
        const colors: Palette['grass'] = water ? ['#6cc7bf', '#457e83', '#365b70']
          : tile === '=' || tile === 'A' || tile === 'B' ? ['#c39362', '#8e694f', '#684d44'] : wall ? palette.grass : palette.path;
        return <g key={key} transform={`translate(${px} ${py})`}>
          <Block colors={colors} height={water ? 10 : 16} />
          {water ? <path className="adventure-ripple" d="m-17 1 8-4m9 8 12-6m-2-5 5-2" stroke="#c7fcdd" fill="none" opacity=".58" />
            : tile === '=' || tile === 'A' || tile === 'B' ? <path d="M-20-5 10 10M-10-10 20 5" stroke="#75543e" opacity=".65" />
            : <path d="m-17 3 5-2 4 2-5 2Zm21-7 5-2 3 1-5 3Zm2 11 4-2 5 2-4 2Z" fill={colors[2]} opacity=".22" />}
          {region === 'marsh' && x === 7 && y === 1 ? <LanternCabin /> : wall && (variant !== 0 || (x + y) % 3 === 0) && <Landmark region={region} variant={variant % 2} />}
          {tile === '*' && !game.collected.includes(key) && <g className="adventure-glimmer">
            <ellipse cy="-1" rx="14" ry="6" fill={palette.crystal} opacity=".35" />
            <path d="M0-30 10-18 6-8 0-4-7-9-10-18Z" fill={palette.crystal} stroke="#fffde1" strokeWidth="1.25" />
            <path d="M0-30 3-17 0-4 6-8 10-18Z" fill="#45678e" opacity=".35" />
            <path d="M0-30-10-18 3-17Z" fill="#fff" opacity=".55" />
          </g>}
          {tile === 'G' && !player && <g>
            <ExplorerSprite colors={['#ba6888', '#773f65']} traveler />
            <path className="adventure-glimmer" d={open ? 'm-6-54 4 4 8-9 3 3-11 11-7-7Z' : 'M-2-63h5v10h-5Zm0 13h5v4h-5Z'} fill="#ffeb9c" />
          </g>}
          {(tile === 'A' || tile === 'B') && <Lantern route={tile} />}
          {tile === 'E' && <Portal open={open} castle={region === 'ruins'} />}
          {player && <ExplorerSprite colors={['#4ba7ad', '#226574']} />}
        </g>;
      })}
      {region === 'marsh' && <g className={`adventure-mist${open ? ' cleared' : ''}`} aria-hidden="true">
        <path d="M0 114c64-23 111 22 179 8 77-16 132-32 208-4 35 13 61 10 83 3v48c-42 12-73-2-111-6-88-10-139 25-206 16-58-8-97-23-153-6Z" fill="#e1f4ef" opacity=".6" />
        <path d="M0 166c55-19 118 16 180 9 50-6 68-23 126-21 62 2 108 33 164 17v25c-68 15-111-17-176-13-57 3-99 31-162 25-52-5-91-22-132-13Z" fill="#c7e4ea" opacity=".52" />
      </g>}
    </svg>
  );
}
