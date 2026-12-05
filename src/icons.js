// Stroke icons in the Meshwerk style (24px grid, currentColor).
(function (root) {
  const s = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
  root.ICONS = {
    plus: s('<path d="M12 5v14M5 12h14"/>'),
    close: s('<path d="M6 6l12 12M18 6L6 18"/>'),
    more: s('<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>'),
    pin: s('<path d="M9 4h6l-1 5 3 3v2H7v-2l3-3-1-5z"/><path d="M12 14v6"/>'),
    list: s('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>'),
    trash: s('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'),
    bold: s('<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" stroke-width="2.2"/>'),
    italic: s('<path d="M10 5h8M6 19h8M14 5l-4 14" stroke-width="2"/>'),
    underline: s('<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14" stroke-width="2"/>'),
    strike: s('<path d="M4 12h16M16.5 7.5C16 5.8 14.3 5 12 5c-2.8 0-4.5 1.3-4.5 3.2 0 1.4.9 2.3 2.5 2.9M8 16.5c.5 1.6 2 2.5 4.2 2.5 2.8 0 4.5-1.3 4.5-3.2 0-.6-.1-1-.4-1.4" stroke-width="2"/>'),
    bullets: s('<circle cx="5" cy="7" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="5" cy="17" r="1.2"/><path d="M9.5 7H20M9.5 12H20M9.5 17H20"/>'),
    image: s('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>'),
    gear: s('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    search: s('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
    back: s('<path d="M15 5l-7 7 7 7"/>'),
    open: s('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    check: s('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    folder: s('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    logo: '<svg viewBox="0 0 64 64" style="stroke:none"><path d="M10 8h44a2 2 0 0 1 2 2v30L40 56H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z" fill="#22c55e"/><path d="M8 10a2 2 0 0 1 2-2h44a2 2 0 0 1 2 2v8H8z" fill="#16a34a"/><path d="M56 40H42a2 2 0 0 0-2 2v14z" fill="#0f7a37"/><path d="M17 28h28M17 36h20M17 44h14" stroke="#eafff0" stroke-width="3.2" stroke-linecap="round"/></svg>',
  };
  root.icon = (name) => root.ICONS[name] || '';
})(this);
