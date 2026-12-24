import React from 'react';

export function Declaration({shop = false}: {shop?: boolean}) {
  const phrase = React.useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  React.useEffect(() => {
    const element = phrase.current!;
    let observer: IntersectionObserver;
    const observe = () => {
      observer?.disconnect();
      observer = new IntersectionObserver(([entry]) => {
        element.classList.toggle('entered', entry.isIntersecting || entry.boundingClientRect.bottom < 0);
      }, {rootMargin: '0px 0px -' + Math.round(window.innerHeight * .2) + 'px 0px'});
      observer.observe(element);
    };
    observe();
    window.addEventListener('resize', observe);
    return () => {
      window.removeEventListener('resize', observe);
      observer.disconnect();
    };
  }, []);
  const words = shop ? ['Loja', 'Umademats'] : ['Aqui', 'Jesus', 'Reina'];
  const Tag = shop ? 'h2' : 'p';
  return <Tag className={shop ? 'declaration shop-title' : 'declaration'} ref={phrase} aria-label={words.join(' ')}>
    <span aria-hidden="true">{words.map((word,index) =>
      <React.Fragment key={word}>{index > 0 && ' '}<span>{word}</span></React.Fragment>
    )}</span>
  </Tag>;
}
