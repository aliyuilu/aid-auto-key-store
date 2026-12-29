interface SeoOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  image?: string;
  robots?: string;
  jsonLd?: Record<string, unknown> | null;
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(url: string) {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = url;
}

export function applySeo({ title, description, canonicalPath, image, robots, jsonLd }: SeoOptions) {
  document.title = title;
  setMetaTag('name', 'description', description);
  setMetaTag('name', 'robots', robots || 'index, follow');

  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:type', 'website');

  if (canonicalPath) {
    const fullUrl = `${window.location.origin}${canonicalPath}`;
    setCanonical(fullUrl);
    setMetaTag('property', 'og:url', fullUrl);
  }
  if (image) {
    const absImage = /^https?:\/\//i.test(image) ? image : `${window.location.origin}${image.startsWith('/') ? '' : '/'}${image}`;
    setMetaTag('property', 'og:image', absImage);
  }

  const ldId = 'aid-structured-data';
  const existing = document.getElementById(ldId);
  if (jsonLd) {
    const script = (existing as HTMLScriptElement | null) || document.createElement('script');
    script.id = ldId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    if (!existing) document.head.appendChild(script);
  } else if (existing) {
    existing.remove();
  }
}
