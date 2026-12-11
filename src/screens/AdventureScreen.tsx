import { ArrowDownLeft, ArrowDownRight, ArrowLeft, ArrowUpLeft, ArrowUpRight, BookOpen, Check, Compass, Gem, Heart, MapPin, Sparkles } from 'lucide-react';
import { useEffect, useReducer, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { adventureReducer, initialAdventure, type Direction } from '../core/adventure';
import { MARSH_ROUTES, marshRouteOptions, REGIONS } from '../core/adventureQuestions';
import { useApp } from '../store/app';
import { AdventureWorld, ExplorerSprite } from '../ui/AdventureWorld';
import { Celebration } from '../ui/Celebration';
import { playSound } from '../ui/sound';
import { SoundToggle } from '../ui/SoundToggle';

const directions: { direction: Direction; Icon: typeof ArrowUpRight; key: string }[] = [
  { direction: 'up', Icon: ArrowUpRight, key: '↑' },
  { direction: 'left', Icon: ArrowUpLeft, key: '←' },
  { direction: 'down', Icon: ArrowDownLeft, key: '↓' },
  { direction: 'right', Icon: ArrowDownRight, key: '→' },
];

const keys: Record<string, Direction> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right',
};

export function AdventureScreen() {
  const { t } = useTranslation(['common', 'adventureStories']);
  const go = useApp((s) => s.go);
  const dealAdventure = useApp((s) => s.dealAdventure);
  const [game, dispatch] = useReducer(adventureReducer, undefined, initialAdventure);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const upControl = useRef<HTMLButtonElement>(null);
  const notebook = useRef<HTMLDialogElement>(null);
  const region = REGIONS[game.region];
  const regionName = t(`adventure.regions.${region}`);
  const unlocked = game.completed > game.region;
  const encounter = game.encounters[game.region];
  const passage = encounter && `${region}.${encounter.passage}`;
  const question = encounter && `${passage}.questions.${encounter.question}`;
  const marsh = region === 'marsh';
  const marshRoutes = marsh && encounter ? marshRouteOptions(encounter) : null;
  const choosingRoute = marshRoutes && game.notesRead > game.region && !unlocked && game.phase === 'explore';
  const story = (key: string) => t(key, { ns: 'adventureStories' });
  const start = () => dispatch({ type: 'start', encounters: dealAdventure() });

  useEffect(() => {
    if (game.phase === 'explore') upControl.current?.focus();
    else if (game.phase === 'question' || game.phase === 'won' || game.phase === 'lost') panelHeading.current?.focus();
  }, [game.phase, game.region]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const direction = keys[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (direction && game.phase === 'explore' && !notebook.current?.open && !event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        dispatch({ type: 'move', direction });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game.phase]);

  return (
    <section className={`screen adventure-screen adventure-${region}`}>
      <header className="adventure-header">
        <div><span className="eyebrow"><Sparkles size={14} aria-hidden="true" /> {t('adventure.kicker')}</span><h2>{t('adventure.title')}</h2></div>
        <div className="adventure-header-actions">
          <SoundToggle />
          <button className="btn ghost" type="button" onClick={() => go('home')}><ArrowLeft size={18} aria-hidden="true" />{t('adventure.back')}</button>
        </div>
      </header>
      <div className="adventure-stats" aria-live="polite">
        <span><span className="adventure-hearts" aria-hidden="true">{[1, 2, 3].map((life) => <Heart key={life} size={16} fill={game.lives >= life ? 'currentColor' : 'none'} />)}</span>{t('adventure.lives', { count: game.lives })}</span>
        <span><Gem size={18} aria-hidden="true" /> {t('adventure.score', { score: game.score })}</span>
        <span><Compass size={18} aria-hidden="true" /> {t('adventure.missions', { done: game.completed, total: REGIONS.length })}</span>
      </div>
      <div className="adventure-layout">
        <div className="adventure-stage">
          <div className="adventure-map">
            <div className="adventure-region"><MapPin size={16} aria-hidden="true" />{regionName}</div>
            <AdventureWorld game={game} label={t('adventure.mapLabel', { region: regionName, row: game.position.y + 1, column: game.position.x + 1 })} />
          </div>
          {choosingRoute && <div className="adventure-lantern-signs">
            <p><strong>{story(`${question}.prompt`)}</strong></p>
            <ul>
              {MARSH_ROUTES.map((route) => <li key={route}><span className={`adventure-lantern-tag route-${route}`}>{route}</span>{story(`${question}.options.${marshRoutes[route]}`)}</li>)}
            </ul>
            {game.wrong && <p className="adventure-route-hint" role="status">{t('adventure.marsh.wrong')} {story(`${question}.hint`)}</p>}
          </div>}
          <div className="adventure-console">
            <p className="adventure-help">{t('adventure.controlsHelp')}</p>
            <div className="adventure-controls" role="group" aria-label={t('adventure.controls')}>
              {directions.map(({ direction, Icon, key }) => <button key={direction} ref={direction === 'up' ? upControl : undefined} type="button" className={`adventure-control ${direction}`} disabled={game.phase !== 'explore'} aria-label={t(`adventure.${direction}`)} onClick={() => dispatch({ type: 'move', direction })}><Icon size={20} aria-hidden="true" /><kbd aria-hidden="true">{key}</kbd></button>)}
            </div>
            {game.notesRead > 0 && <button className="adventure-notebook-button" type="button" aria-haspopup="dialog" onClick={() => notebook.current?.showModal()}>
              <BookOpen size={18} aria-hidden="true" /> {t('adventure.notebook.title')}
            </button>}
          </div>
        </div>
        <div className={`adventure-panel adventure-${game.phase}`}>
          <ol className="adventure-route" aria-label={t('adventure.route')}>
            {REGIONS.map((id, i) => <li key={id} aria-current={i === game.region ? 'step' : undefined}>
              <span>{i < game.completed ? <Check size={14} aria-hidden="true" /> : i + 1}</span> {t(`adventure.regions.${id}`)}
            </li>)}
          </ol>
          {game.phase === 'intro' && <div>
            <span className="adventure-panel-icon"><Compass aria-hidden="true" /></span>
            <h3>{t('adventure.introTitle')}</h3>
            <p>{t('adventure.intro')}</p>
            <button type="button" className="btn primary" onClick={start}>{t('adventure.start')}</button>
            <p className="adventure-note">{t('adventure.temporary')}</p>
          </div>}
          {game.phase === 'explore' && <div role="status">
            <span className="adventure-panel-icon">{unlocked ? <Sparkles aria-hidden="true" /> : <Compass aria-hidden="true" />}</span>
            <h3>{t(unlocked ? (marsh ? 'adventure.marsh.cleared' : 'adventure.exitTitle') : (choosingRoute ? 'adventure.marsh.chooseTitle' : 'adventure.exploreTitle'))}</h3>
            <p>{t(unlocked ? 'adventure.exitHelp' : (choosingRoute ? 'adventure.marsh.chooseHelp' : 'adventure.exploreHelp'))}</p>
          </div>}
          {game.phase === 'question' && encounter && <div>
            <div className="adventure-dialogue">
              <svg viewBox="-25 -52 50 62" className="adventure-portrait" aria-hidden="true"><ExplorerSprite colors={['#ba6888', '#773f65']} traveler /></svg>
              <div><span className="eyebrow"><BookOpen size={14} aria-hidden="true" /> {t('adventure.mission', { number: game.region + 1 })}</span>
                <h3 ref={panelHeading} tabIndex={-1}>{story(`${passage}.title`)}</h3></div>
            </div>
            <p className="adventure-story">{story(`${passage}.text`)}</p>
            <h4>{story(`${question}.prompt`)}</h4>
            {game.wrong && <p className="adventure-hint" role="status">{t('adventure.tryAgain')} {story(`${question}.hint`)}</p>}
            {marsh ? <>
              <p>{t('adventure.marsh.clueHelp')}</p>
              <button type="button" className="btn primary" onClick={() => dispatch({ type: 'followClue' })}>
                <BookOpen size={18} aria-hidden="true" /> {t('adventure.marsh.follow')}
              </button>
            </> : <div className="adventure-answers">
              {encounter.options.map((answer, i) => <button type="button" className="btn" key={answer} onClick={() => {
                playSound(answer === 0 ? 'correct' : 'wrong');
                dispatch({ type: 'answer', correct: answer === 0 });
              }}><span aria-hidden="true">{i + 1}</span>{story(`${question}.options.${answer}`)}</button>)}
            </div>}
          </div>}
          {(game.phase === 'won' || game.phase === 'lost') && <div role="status">
            {game.phase === 'won' ? <Celebration grand /> : <span className="adventure-panel-icon"><Heart aria-hidden="true" /></span>}
            <h3 ref={panelHeading} tabIndex={-1}>{t(game.phase === 'won' ? 'adventure.wonTitle' : 'adventure.lostTitle')}</h3>
            <p>{t(game.phase === 'won' ? 'adventure.wonMessage' : 'adventure.lostMessage', { score: game.score })}</p>
            <button type="button" className="btn primary" onClick={start}>{t('adventure.restart')}</button>
          </div>}
        </div>
      </div>
      <dialog ref={notebook} className="adventure-notebook" aria-labelledby="adventure-notebook-title">
        <div className="adventure-notebook-head">
          <h3 id="adventure-notebook-title"><BookOpen size={21} aria-hidden="true" /> {t('adventure.notebook.title')}</h3>
          <form method="dialog"><button className="btn" type="submit">{t('adventure.notebook.close')}</button></form>
        </div>
        {game.encounters.slice(0, game.notesRead).map((card, index) => {
          const id = REGIONS[index];
          const note = `${id}.${card.passage}`;
          return <article key={id}>
            <span className="eyebrow">{t(`adventure.regions.${id}`)}</span>
            <h4>{story(`${note}.title`)}</h4>
            <p className="adventure-story">{story(`${note}.text`)}</p>
          </article>;
        })}
      </dialog>
    </section>
  );
}
