/** Written at build time by the plugin in vite.config.ts. */
declare module 'virtual:game-files' {
  const files: { path: string; bytes: number }[];
  export default files;
}
