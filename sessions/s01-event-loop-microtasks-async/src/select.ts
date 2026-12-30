const choice = process.env.S01_TARGET ?? 'starter'
if (choice !== 'starter' && choice !== 'reference') throw Error('Invalid S01_TARGET')
export const { report } = choice === 'reference'
  ? await import('../reference/lab.ts')
  : await import('./lab.ts')
export { choice }
