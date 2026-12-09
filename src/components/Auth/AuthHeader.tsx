"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  title: string;
  body?: ReactNode;
  // A screen that replaces the form after an action moves the focus to its
  // title. Without this, the focus falls to the page body.
  focusOnMount?: boolean;
};

export function AuthHeader({ title, body, focusOnMount = false }: Props) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusOnMount) titleRef.current?.focus();
  }, [focusOnMount]);

  return (
    <div className="flex flex-col gap-2">
      <h1
        ref={titleRef}
        tabIndex={-1}
        className="font-sans text-title font-bold text-fg focus:outline-none"
      >
        {title}
      </h1>
      {body && (
        <p className="font-sans text-body text-fg-secondary [overflow-wrap:anywhere]">{body}</p>
      )}
    </div>
  );
}
