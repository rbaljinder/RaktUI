/* What a theme file imports from mistri, without the server that comes with it. */
export const defineTheme = <T extends object>(theme: T) => ({ kind: 'theme' as const, ...theme });
