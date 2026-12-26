'use client';

import {useEffect, useRef, useState} from 'react';
import {mediaCrossOrigin} from '@/lib/media-assets';
import {Pause, Play} from 'lucide-react';
import type {Locale} from '@/lib/i18n/locale';
import {usePageVisual} from './page-visuals-provider';
import type {PageVisual} from '@/lib/page-visuals';
import {homeHeroVisual} from '@/lib/hero-default';

export function HeroMotion({locale,visual,hero=true,priority=false}: {locale:Locale;visual?:PageVisual;hero?:boolean;priority?:boolean}) {
 const homeVisual=usePageVisual('home.hero',homeHeroVisual);
 const media=visual||homeVisual;
 const poster=hero && media.poster===homeHeroVisual.poster ? undefined : media.poster;
 const videoRef = useRef<HTMLVideoElement>(null);
 const [playing, setPlaying] = useState(false);
 const [needsPlay, setNeedsPlay] = useState(false);
 const [ready, setReady] = useState(false);
 const [failed, setFailed] = useState(false);
 const userPaused = useRef(false);
 const reducedMotion = useRef(false);

 useEffect(() => {
  const video = videoRef.current;
  if (!video) return;
  const connection = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection;
  if (connection?.saveData) userPaused.current = true;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion.current = preference.matches;
  let inView = hero;
  const sync = () => {
   if (reducedMotion.current || userPaused.current || !inView || document.hidden) {
    video.pause();
    if (reducedMotion.current || userPaused.current) setNeedsPlay(true);
    return;
   }
   if (!video.getAttribute('src')) video.src = media.url;
   void video.play().catch(error => {
    if (error.name !== 'AbortError') setNeedsPlay(true);
   });
  };
  const onPreference = () => {reducedMotion.current = preference.matches; sync();};
  const observer = new IntersectionObserver(([entry]) => {inView = entry.isIntersecting; sync();}, {threshold: .08});
  observer.observe(video);
  preference.addEventListener('change', onPreference);
  document.addEventListener('visibilitychange', sync);
  if (inView && !reducedMotion.current && !userPaused.current) sync();
  return () => {
   observer.disconnect();
   preference.removeEventListener('change', onPreference);
   document.removeEventListener('visibilitychange', sync);
   video.pause();
  };
 }, [hero,media.url,media.kind]);

 const toggle = () => {
  const video = videoRef.current;
  if (!video) return;
  if (!video.paused) {
   userPaused.current = true;
   video.pause();
  } else {
   userPaused.current = false;
   if (!video.getAttribute('src')) video.src = media.url;
   void video.play().catch(() => setPlaying(false));
  }
 };
 const label = locale === 'en'
  ? (playing ? 'Pause animation' : 'Play animation')
  : (playing ? 'Mettre l’animation en pause' : 'Lancer l’animation');

 const Wrapper=hero?'div':'span';
 return <Wrapper className={hero?'hero-media':'page-motion'}>
  {(media.kind==='image'||!hero)&&<img src={media.kind==='image'?media.url:poster} width="2228" height="928" fetchPriority={hero||priority?'high':undefined} loading={hero||priority?'eager':'lazy'} alt={media.alt}/>}
  {media.kind==='video'&&hero&&failed&&<img src={poster||'/images/hero.webp'} alt={poster?media.alt:''}/>}
  {media.kind==='video'&&!failed&&<video crossOrigin={mediaCrossOrigin(media.url)} ref={videoRef} className={ready?'is-ready':''} poster={hero?poster:undefined} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} onPlaying={()=>{setReady(true);setPlaying(true)}} onPause={()=>setPlaying(false)} onError={()=>{setFailed(true);setPlaying(false)}}/>}
  {media.kind==='video'&&(ready||needsPlay)&&!failed&&<button type="button" className="motion-toggle" onClick={event=>{event.preventDefault();event.stopPropagation();toggle()}} aria-label={label}>
   {playing?(!hero&&<Pause size={16} aria-hidden="true"/>):<Play size={16} aria-hidden="true"/>}
   {!hero&&<span>{locale==='en'?(playing?'Pause':'Animate'):(playing?'Pause':'Animer')}</span>}
  </button>}
 </Wrapper>;

}

export function HomeMotion() {
 useEffect(() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Set<Animation>();
  const observer = new IntersectionObserver(entries => {
   for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    observer.unobserve(entry.target);
    if (preference.matches) continue;
    const animation = entry.target.animate(
     [{opacity: .15, transform: 'translateY(28px)'}, {opacity: 1, transform: 'translateY(0)'}],
     {duration: 750, easing: 'cubic-bezier(.16,1,.3,1)'}
    );
    animations.add(animation);
    animation.finished.then(() => animations.delete(animation)).catch(() => {});
   }
  }, {threshold: .12});
  document.querySelectorAll('.immersive-home [data-reveal]').forEach(el => observer.observe(el));
  const stop = () => {if (preference.matches) animations.forEach(animation => animation.cancel());};
  preference.addEventListener('change', stop);
  return () => {observer.disconnect(); animations.forEach(animation => animation.cancel()); preference.removeEventListener('change', stop);};
 }, []);
 return null;
}
