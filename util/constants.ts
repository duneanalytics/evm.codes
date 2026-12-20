export const GITHUB_REPO_URL = 'https://github.com/duneanalytics/evm.codes'

// Currently active hardfork from the ones available:
// See: https://github.com/ethereumjs/ethereumjs-monorepo/blob/master/packages/common/src/hardforks.ts
export const CURRENT_FORK = 'osaka'

export const FORKS_WITH_TIMESTAMPS: { [name: string]: number | null } = {
  shanghai: 1681338455,
  cancun: 1710338135,
  prague: 1746612311,
  osaka: 1764798551,
  // Glamsterdam (Amsterdam execution layer), scheduled for 2027-01-26
  amsterdam: 1800974423,
}
