declare module "*?raw" {
  const text: string;
  export default text;
}

declare function mountKMRStudio(
  root: ShadowRoot,
  source: object,
  send: (action: string, png?: string, extra?: string) => void,
): {
  command(name: string, value?: string): void;
  dispose(): void;
  feedback(text: string): void;
};
