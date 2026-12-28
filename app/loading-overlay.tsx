'use client';
import { Suspense, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
let requests = 0;
let navigating = false;
let notify = () => {};
export function startLoading() { requests++; notify(); }
export function finishLoading() { requests=Math.max(0,requests-1); notify(); }
export function startNavigation() { navigating=true; notify(); }
function RouteReady() {
  const path=usePathname();const query=useSearchParams();
  useEffect(()=>{ navigating=false;notify(); },[path,query]);
  return null;
}
export function LoadingOverlay() {
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    let timer:ReturnType<typeof setTimeout>;
    let watchdog:ReturnType<typeof setTimeout>;
    let active=true;
    const update=()=>{
      clearTimeout(timer);
      if(requests || navigating) {
        setVisible(true);
        clearTimeout(watchdog);
        watchdog=setTimeout(()=>{navigating=false;requests=0;update();},20000);
      } else {
        timer=setTimeout(()=>{
          requestAnimationFrame(()=>requestAnimationFrame(()=>{if(active&&!requests&&!navigating)setVisible(false);}));
        },100);
      }
    };
    notify=update;update();
    function click(e:MouseEvent) {
      if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      const a=(e.target as Element).closest('a');
      if(!a||a.target==='_blank'||a.hasAttribute('download'))return;
      const url=new URL(a.href,location.href);
      if(url.origin===location.origin && (url.pathname!==location.pathname||url.search!==location.search))startNavigation();
    }
    document.addEventListener('click',click,true);
    return ()=>{active=false;clearTimeout(timer);clearTimeout(watchdog);notify=()=>{};document.removeEventListener('click',click,true);};
  },[]);
  return <>
    <Suspense><RouteReady/></Suspense>
    <div className="tree-loading-overlay" data-visible={visible} aria-hidden={!visible}>
      <div role="status" aria-live="polite"><span className="sr-only">{visible?'Loading, please wait.':''}</span>
      <svg className="tree-loading-mark" viewBox="190 310 1220 960" fill="none" aria-hidden="true">
        {['M854 1215 V752 Q854 517 600 517','M746 1215 V905 C746 746 856 618 1000 618 H1170','M800 584 Q871 517 1000 517','M800 584 Q763 616 733 658 Q673 622 600 618 H430'].map((d,i)=><path key={d} d={d} pathLength="1" className="loader-branch" stroke={i===1?'#11654b':'#1ca976'} />)}
        {[[1000,618,1,-1],[600,517,-1,1],[1170,618,1,1],[1000,517,1,1],[600,618,-1,-1],[430,618,-1,1]].map(([x,y,s,u],i)=><g key={i} transform={'translate('+x+' '+y+') scale('+s+' '+u+')'}><path className="loader-leaf" style={{animationDelay:(i*.09)+'s'}} d="M0 0 Q30 -141 176 -133 Q155 7 0 0Z" stroke={i===0||i===2?'#11654b':'#1ca976'} /></g>)}
      </svg></div>
    </div>
  </>;
}
