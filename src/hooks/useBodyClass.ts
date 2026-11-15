import { useEffect } from 'react';

export function useBodyClass(className: string, backgroundStyle?: { [key: string]: string }) {
  useEffect(() => {
    const originalClasses = document.body.className;
    const originalStyles = {
      backgroundColor: document.body.style.backgroundColor,
      backgroundImage: document.body.style.backgroundImage,
      backgroundSize: document.body.style.backgroundSize,
      backgroundAttachment: document.body.style.backgroundAttachment,
      backgroundPosition: document.body.style.backgroundPosition,
    };

    if (className) {
      document.body.className = className;
    } else {
      document.body.className = '';
    }

    if (backgroundStyle) {
      Object.assign(document.body.style, backgroundStyle);
    }

    return () => {
      document.body.className = originalClasses;
      Object.assign(document.body.style, originalStyles);
    };
  }, [className, backgroundStyle]);
}

